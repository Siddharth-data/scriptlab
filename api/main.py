import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from auth import current_user
from analysis import router

load_dotenv()
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="ScriptLab")
app.include_router(router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("WEB_ORIGIN", "http://localhost:5173")],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/me")
def me(user_id=Depends(current_user)):
    return {"id": str(user_id)}
