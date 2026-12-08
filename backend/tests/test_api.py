from fastapi.testclient import TestClient

from app.main import app
from app.utils.document_parser import extract_resume_text

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["app"] == "AI Interview Coach"


def test_ai_status_endpoint() -> None:
    resp = client.get("/api/ai/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["mode"] in ("ollama", "demo")
    assert "setup_instructions" in data
    assert len(data["setup_instructions"]) >= 3


def test_auth_requires_token_on_protected_routes() -> None:
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401


def test_unsupported_resume_extension_rejected() -> None:
    try:
        extract_resume_text("resume.txt", b"hello")
        assert False, "Expected ValueError for unsupported extension"
    except ValueError as exc:
        assert "Unsupported file format" in str(exc)
