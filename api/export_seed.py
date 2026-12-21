"""Print a reviewed seed statement for the Supabase SQL editor, using only original examples."""
import asyncio
import json

import httpx
from rag import index


async def main():
    async with httpx.AsyncClient(timeout=60, trust_env=False) as client:
        rows = await index(client)
    values = json.dumps(rows, ensure_ascii=True).replace("'", "''")
    print(f"""insert into public.story_examples(body,language,category,hook_type,storytelling_pattern,embedding,authorization_source)
select body,language::public.script_language,category,hook_type,storytelling_pattern,
embedding::text::extensions.vector(1024),'ScriptLab original v1'
from jsonb_to_recordset('{values}'::jsonb) as x(body text, language text, category text, hook_type text, storytelling_pattern text, embedding jsonb)
on conflict (body) do nothing;
select language,count(*) from public.story_examples group by language;""")


if __name__ == "__main__":
    asyncio.run(main())
