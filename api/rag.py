"""Only the curated corpus is cached. User inputs stay out of the index."""
import asyncio
import csv
import hashlib
import json
import math
import os
from pathlib import Path

import httpx

MODEL = "qwen3-embedding:0.6b"
CORPUS = Path(__file__).resolve().parents[1] / "web/public/examples.tsv"
CACHE = Path(__file__).with_name(".qwen-index.json")


async def embed(client, texts):
    response = await client.post("http://127.0.0.1:11434/api/embed", json={
        "model": MODEL, "input": texts, "truncate": False,
    })
    response.raise_for_status()
    vectors = response.json()["embeddings"]
    if len(vectors) != len(texts) or any(
        len(v) != 1024 or not math.isclose(math.hypot(*v), 1, abs_tol=.01) for v in vectors
    ):
        raise ValueError("Unexpected embedding shape or norm")
    return vectors


async def index(client):
    digest = hashlib.sha256(MODEL.encode() + CORPUS.read_bytes()).hexdigest()
    if CACHE.exists():
        saved = json.loads(CACHE.read_text())
        if saved["digest"] == digest:
            return saved["rows"]
    with CORPUS.open(encoding="utf8") as source:
        rows = list(csv.DictReader(source, delimiter="\t"))
    for start in range(0, len(rows), 4):
        batch = rows[start:start + 4]
        vectors = await embed(client, [r["body"] for r in batch])
        for row, vector in zip(batch, vectors):
            row["embedding"] = vector
    temp = CACHE.with_suffix(f".{os.getpid()}.tmp")
    temp.write_text(json.dumps(dict(digest=digest, rows=rows)))
    temp.replace(CACHE)
    return rows


def rank(rows, query, language, category):
    eligible = [r for r in rows if r["language"] == language and r["category"] == category]
    eligible.sort(key=lambda row: math.dist(row["embedding"], query))
    return [{k: v for k, v in row.items() if k != "embedding"} for row in eligible[:3]]


async def retrieve(script):
    async with httpx.AsyncClient(timeout=45, trust_env=False) as client:
        query, = await embed(client, [script.body])
        if os.getenv("RAG_STORE", "local") == "pgvector":
            key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
            response = await client.post(os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/rpc/match_story_examples",
                headers={"apikey": key, "Authorization": "Bearer " + key},
                json={"query_vector": query, "lang": script.language, "genre": script.category})
            response.raise_for_status()
            return response.json()
        return rank(await index(client), query, script.language, script.category)


async def seed():
    from dotenv import load_dotenv
    load_dotenv()
    async with httpx.AsyncClient(timeout=60, trust_env=False) as client:
        rows = await index(client)
        print(f"Indexed {len(rows)} original examples")
        if os.getenv("RAG_STORE") == "pgvector":
            key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
            response = await client.post(os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/story_examples",
                headers={"apikey": key, "Authorization": "Bearer " + key,
                         "Prefer": "resolution=merge-duplicates"},
                json=[dict(r, authorization_source="ScriptLab original v1") for r in rows])
            response.raise_for_status()


if __name__ == "__main__":
    asyncio.run(seed())
