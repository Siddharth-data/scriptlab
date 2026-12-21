# Two-day implementation plan

| Day | Phase | Hours | Exit check |
| --- | --- | ---: | --- |
| 1 | 1 · Scaffold web and API, configure environment, design Supabase migration | 2 | Production build, health test and database smoke checks |
| 1 | 2 · Supabase signup/login, JWT verification, dashboard and editor | 3 | Two accounts cannot read or edit each other's scripts |
| 1 | 3 · Ollama Qwen3 4B critique and refinement | 2 | Validate structured feedback, timeout and failure cases with mocks |
| 2 | 4 · Ingest authorized examples and retrieve before analysis | 2 | Check similarity, metadata filters and empty results |
| 2 | 5 · Connect snapshots, history and quota to UI and API | 2 | Concurrent requests stop at five, failed requests release slots |
| 2 | 6 · Polish landing and workspace, test responsive and multilingual flows | 1.5 | Complete signup through saved feedback |
| 2 | 7 · GitHub, Supabase migration, Render API and Vercel web | 1.5 | Verify production redirects, CORS, auth and end-to-end analysis |

Deployment depends on project access and secrets configured outside source control. Keep the knowledge base small if time is tight.
