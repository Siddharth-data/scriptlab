-- Isolate this embedding space from the original 1536-dimensional examples.
create table public.story_examples (
  body text primary key,
  language public.script_language not null,
  category text not null,
  hook_type text not null,
  storytelling_pattern text not null,
  authorization_source text not null check (trim(authorization_source) <> ''),
  embedding extensions.vector(1024) not null,
  verified_metrics jsonb,
  metrics_source text,
  check (verified_metrics is null or nullif(trim(metrics_source),'') is not null)
);
alter table public.story_examples enable row level security;
revoke all on public.story_examples from public, anon, authenticated;
grant select, insert, update on public.story_examples to service_role;
create function public.match_story_examples(query_vector extensions.vector(1024), lang public.script_language, genre text)
returns table(body text, language public.script_language, category text, hook_type text, storytelling_pattern text)
language sql stable security invoker set search_path = '' as $$
  select s.body, s.language, s.category, s.hook_type, s.storytelling_pattern
  from public.story_examples s where s.language = lang and s.category = genre
  order by s.embedding operator(extensions.<=>) query_vector limit 3
$$;
revoke execute on function public.match_story_examples from public, anon, authenticated;
grant execute on function public.match_story_examples to service_role;
