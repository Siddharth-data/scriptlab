# ScriptLab

Better scripts. Same voice.

Phase 2 supports email signup, confirmation, sign-in, session restoration, sign-out, a private dashboard and manual draft saves. See [the delivery plan](PLAN.md) for remaining work.

## Local setup

Use Node 22.12+ or newer supported LTS, npm, Python 3.12+ and uv. Run each block from the repository root in a separate terminal. Copy the example files only on first setup. No credentials are needed for the scaffold.

```sh
cd api
cp -n .env.example .env
uv sync --locked
uv run python -m pytest
uv run uvicorn main:app --reload
```

Check http://localhost:8000/health for an OK response. The health endpoint only checks the process.

```sh
cd web
cp -n .env.example .env.local
npm ci
npm test
npm run build
npm run dev
```

Open http://localhost:5173. The database test uses in-memory PostgreSQL via PGlite with pgvector and simulated Supabase roles. It checks sequential reservations. Test concurrent calls and real JWTs on staging before release.

## Database setup

For a fresh Supabase project, run [the migration](supabase/migrations/20261221000100_initial.sql) once in the SQL editor. It assumes pgvector is installed in extensions or has yet to be enabled. No examples or user data are seeded.

## Connect a hosted Supabase project

1. Apply the migration above once. Keep the public schema available via the Data API and keep RLS enabled.
2. Under Authentication, enable email/password signup and email confirmation. Set Site URL and an allowed redirect to http://localhost:5173/ for local development.
3. From Connect or Project Settings, copy the project URL and publishable key. In web/.env.local set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. In api/.env set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to the same values. Leave privileged keys blank for Phase 2. Restart both servers.
4. Register, confirm the email, save a draft, refresh and edit it. Sign in with another account in a private window and verify its dashboard is empty. Check that signing out returns to the login form.

## Request flow

The browser calls FastAPI /me with a bearer token. Supabase Auth verifies it via /auth/v1/user. Draft operations use the browser's Supabase session directly, with PostgreSQL enforcing ownership. Steps 2–5 below describe future AI integration.


1. React on Vercel uses Supabase Auth and the public publishable key. Row-level security limits draft editing and history reads to the signed-in owner.
2. FastAPI on Render verifies the access token and passes its subject and script ID to reserve_analysis using the service role. Never accept an owner ID from the client. Only public settings belong in VITE_ variables.
3. The function locks reservations per account for one transaction and captures the draft. Five unique numbered slots enforce a lifetime cap. Clients cannot delete drafts or reservations. Preserve usage records if adding deletion later.
4. The API will embed the snapshot, filter authorized examples by language and category, rank by vector similarity and request structured coaching from the configured model. Use the same 1536-dimensional embedding model for ingestion and queries. Feedback is qualitative.
5. Save validated feedback against the reservation. Null feedback means pending. On failure release only the pending reservation. Add stale reservation recovery before launch.

Configure environment variables from the two example files in each host. Set WEB_ORIGIN to the exact frontend origin and VITE_API_URL to the API origin. Keep OpenAI and service credentials only on Render. Configure Supabase Auth redirects for local and production origins.

## Phase 3 · Local creative feedback

Run Ollama on the API machine and install the model with `ollama pull qwen3:4b`. Start Ollama if needed with `ollama serve`. From api, run `uv run python smoke_analysis.py` for three local sample critiques. No OpenAI credentials are needed.

Sign in, open a draft and choose **Analyze script**. FastAPI verifies the session, sends the current text, category and language to local Ollama and validates nine structured fields. Coaching is requested in English. The title should follow the original language. Refinement is pacing only. The model chooses a pause between sentences or comma-separated phrases and Python renders the original words with line breaks. Single phrases may remain unchanged. Review the revision carefully before using it. **Use in editor** changes the working draft. **Save script** persists it.

The local preview accepts 2,000 characters per analysis, one generation at a time per API process and a 180-second inference timeout. Draft storage still supports 12,000 characters. Feedback is temporary. Quota reservation, history and retrieval remain future work. Keep the preview local until those controls and a hosted inference service are ready. Render cannot reach Ollama on your laptop via localhost.
