import httpx
import pytest
from fastapi.testclient import TestClient
from main import app
from auth import current_user
from analysis import Advice, ModelReview

draft = dict(language="tamil", category="Storytelling", body="வணக்கம்")


def test_private():
    assert TestClient(app).post("/analyze", json=draft).status_code == 401


@pytest.fixture
def client():
    app.dependency_overrides[current_user] = lambda: "test"
    try:
        with TestClient(app) as test:
            yield test
    finally:
        app.dependency_overrides.clear()


def test_limits(client):
    for body in [" ", "x" * 2001]:
        assert client.post("/analyze", json={**draft, "body": body}).status_code == 422


@pytest.mark.parametrize("status", [200, 502, 504])
def test_review(client, monkeypatch, status):
    async def examples(script):
        return [{"hook_type": "Reversal"}]
    monkeypatch.setattr("analysis.retrieve", examples)

    async def mock(self, url, json):
        assert "Reversal" in json["messages"][1]["content"]
        assert json["model"] == "qwen3:4b"
        assert "வணக்கம்" in json["messages"][1]["content"]
        if status == 504:
            raise httpx.ReadTimeout("timeout")
        fields = dict.fromkeys(Advice.model_fields, "example")
        fields["title"] = "Tamil"
        content = ModelReview(pause_after=1, **fields).model_dump_json()
        return httpx.Response(200, request=httpx.Request("POST", url),
                              json={"message": {"content": content if status == 200 else "{}"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock)
    response = client.post("/analyze", json=draft)
    assert response.status_code == status
    if status == 200:
        assert response.json()["title"] == draft["body"]
