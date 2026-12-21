create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create type public.script_language as enum ('tamil','tanglish','english');

create table public.scripts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (length(trim(title)) between 1 and 160),
  body text not null check (length(trim(body)) between 1 and 12000),
  language public.script_language not null,
  category text not null check (length(trim(category)) between 1 and 64),
  created_at timestamptz not null default now(),
  unique(owner_id,id)
);

-- Keep the submitted draft alongside its critique even after later edits.
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  script_id uuid not null,
  slot smallint not null check (slot between 1 and 5),
  snapshot jsonb not null check (jsonb_typeof(snapshot)='object'),
  feedback jsonb check (jsonb_typeof(feedback)='object'),
  created_at timestamptz not null default now(),
  unique(owner_id,slot),
  foreign key(owner_id,script_id) references public.scripts(owner_id,id) on delete cascade
);

create table public.examples (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  authorization_source text not null check (trim(authorization_source)<>''),
  language public.script_language not null,
  category text not null,
  hook_type text not null,
  storytelling_pattern text not null,
  embedding extensions.vector(1536) not null,
  verified_metrics jsonb,
  metrics_source text,
  check (verified_metrics is null or nullif(trim(metrics_source),'') is not null)
);

alter table public.scripts enable row level security;
alter table public.analyses enable row level security;
alter table public.examples enable row level security;
revoke all on public.scripts, public.analyses, public.examples from public, anon, authenticated;
grant select, insert, update(title,body,language,category) on public.scripts to authenticated;
grant select on public.analyses to authenticated;
grant all on public.scripts, public.analyses, public.examples to service_role;
create policy own_scripts on public.scripts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_feedback on public.analyses for select to authenticated
  using (owner_id = (select auth.uid()));

-- Service only. Pass the verified subject. Null means quota exhausted.
create function public.reserve_analysis(subject uuid, target uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  draft jsonb;
  reservation uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(subject::text,0));
  select to_jsonb(s) into strict draft from public.scripts s
    where s.owner_id=subject and s.id=target;
  insert into public.analyses(owner_id,script_id,slot,snapshot)
    select subject,target,n,draft from generate_series(1,5) n
    where not exists (select from public.analyses a where a.owner_id=subject and a.slot=n)
    order by n limit 1 returning id into reservation;
  return reservation;
end $$;
revoke execute on function public.reserve_analysis(uuid,uuid) from public, anon, authenticated;
grant execute on function public.reserve_analysis(uuid,uuid) to service_role;
