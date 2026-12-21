from fastapi.testclient import TestClient
from main import app


def test_health():
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_missing_token():
    assert TestClient(app).get("/me").status_code == 401


def test_verification(monkeypatch):
    import httpx
    monkeypatch.setenv("SUPABASE_URL", "https://example.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public")
    uid = "00000000-0000-4000-8000-000000000001"

    async def verify(self, url, headers):
        assert url == "https://example.test/auth/v1/user"
        assert headers["apikey"] == "public"
        token = headers["Authorization"]
        if token == "Bearer timeout":
            raise httpx.ReadTimeout("timeout")
        return httpx.Response(
            200 if token == "Bearer good" else 401,
            request=httpx.Request("GET", url),
            json={"role": "authenticated", "id": uid},
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", verify)
    with TestClient(app) as client:
        for token, status in [("good", 200), ("expired", 401), ("timeout", 503)]:
            response = client.get("/me", headers={"Authorization": f"Bearer {token}"})
            assert response.status_code == status
            if status == 200:
                assert response.json() == {"id": uid}
