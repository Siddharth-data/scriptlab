# ScriptLab

**Better scripts. Same voice.** ScriptLab helps short-form creators work on hooks, emotional beats and delivery in Tanglish, Tamil and English.

[Open the browser workshop](https://siddharth-data.github.io/scriptlab-live/) · [Implementation plan](PLAN.md)

## What runs where

| Feature | GitHub Pages preview | Local app |
| --- | --- | --- |
| Email sign-in and private drafts | Supabase | Supabase |
| Guest scratchpad | Yes, in memory | No |
| Story references | Language, category and keyword overlap | Semantic retrieval with Qwen3 Embedding 0.6B |
| AI critique and delivery suggestions | Unavailable | Qwen3 4B via Ollama |

The public preview is a static build. It has no access to the developer's Mac. AI feedback is qualitative and temporary. Analysis history, quota enforcement in the request path and hosted inference remain open. The first migration provides the five-slot reservation function for future integration.

## Architecture

React, TypeScript and Tailwind provide the editor. Supabase Auth issues sessions. PostgreSQL row-level security restricts drafts to their owners. The preview validates sessions with Supabase directly. In local mode FastAPI checks bearer tokens with Supabase Auth before accepting analysis requests.

1. The API embeds the draft locally using Ollama. The local index caches only original example vectors. Input drafts are never added to it.
2. The retriever filters by language and category, then ranks matching examples by proximity. With normalized vectors, local Euclidean distance and pgvector cosine distance give equivalent rankings. Up to three references are supplied to Qwen. Empty results allow an unassisted critique.
3. FastAPI validates structured feedback. The UI shows the references alongside the critique. Pacing suggestions insert breaks while preserving the original words. **Use in editor** changes the draft, and **Save script** persists it.

The [public corpus](web/public/examples.tsv) contains 21 Tanglish, six Tamil and three English examples written for ScriptLab. They have no verified performance metrics. Only add original or authorized material suitable for public distribution. Never add private drafts. Some language/category pairs have no examples.

## Local setup

Use Node 22.12 or later, npm, Python 3.12+, uv and Ollama. Start Ollama and install the two models.

```sh
ollama pull qwen3:4b
ollama pull qwen3-embedding:0.6b
cp -n api/.env.example api/.env
cp -n web/.env.example web/.env.local
```

For a new Supabase project, run the SQL files in [migrations](supabase/migrations) once in timestamp order. Existing ScriptLab already has both. Enable email signups and allow the exact confirmation redirects for http://localhost:5173/ and the preview URL above. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in api/.env and their VITE_ equivalents in web/.env.local. No OpenAI key is required. Never expose service-role credentials in frontend variables or Git.

Start the API from the repository root.

```sh
cd api
uv sync --locked
uv run python rag.py
uv run uvicorn main:app --reload
```

In another terminal start the web app.

```sh
cd web
npm ci
npm run dev
```

Open http://localhost:5173/, sign in and try a Tanglish Comedy draft. Analysis accepts 2,000 characters per request, with one active generation per API process. Saved drafts support 12,000 characters.

## Retrieval storage

RAG_STORE=local is the default. The first run builds an ignored cache, refreshed when the corpus or model identifier changes. For hosted vector search set RAG_STORE=pgvector and the backend-only SUPABASE_SERVICE_ROLE_KEY in api/.env. Restart the API. The project already contains the 30 examples. For a fresh database run `uv run python rag.py` in api with that configuration to upsert them. Alternatively, `uv run python export_seed.py` prints insert-only SQL for the dashboard. Review it before execution. The 1024-dimensional story_examples table is separate from the initial 1536-dimensional examples table.

## Verification

- In api, run `uv run python -m pytest -q` and `uv run python smoke_analysis.py`. The second command runs real inference on three original scripts and checks word preservation.
- In web, run `npm test` and `npm run build`. The SQL tests run on isolated PGlite with pgvector and simulated Supabase roles.
- Check that a second user cannot see the first user's drafts when testing a new deployment.

## Publishing the browser workshop

The private source branch is codex/phase-4-rag. The separate [deployment repository](https://github.com/Siddharth-data/scriptlab-live) contains the compiled web assets, public examples and the Pages workflow. Build in web with the following placeholders.

```sh
VITE_PREVIEW=true VITE_SUPABASE_URL=https://placeholder.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=REPLACE_PUBLIC_CONFIG npm run build -- --base=/scriptlab-live/
```

Sync the resulting dist directory and [workflow](deploy/pages.yml) to dist and .github/workflows/pages.yml in the deployment repository. Its main branch publishes through Actions using the SUPABASE_URL variable and SUPABASE_PUBLISHABLE_KEY secret. The publishable key is visible to web clients by design. Access control depends on RLS. For a full hosted version deploy FastAPI with a private inference runtime, configure WEB_ORIGIN and VITE_API_URL, disable VITE_PREVIEW and enable usage controls before opening inference to visitors.
