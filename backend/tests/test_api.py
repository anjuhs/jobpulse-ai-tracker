import io
from unittest.mock import patch
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db

SQLALCHEMY_TEST_URL = "sqlite://"
test_engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
Base.metadata.create_all(bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

def test_1_health_check():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

def test_2_analyze_without_resume_returns_400():
    res = client.post("/api/applications/analyze", json={
        "company": "Stripe",
        "role_title": "Backend Engineer",
        "job_description": "Python FastAPI SQL"
    })
    assert res.status_code == 400

def test_3_upload_non_pdf_rejected():
    res = client.post(
        "/api/resumes/upload",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 400

@patch("app.main.PdfReader")
def test_4_upload_pdf_and_fetch_latest(mock_reader):
    mock_page = type("Page", (), {"extract_text": lambda self: "Anjana Java Spring Boot Python SQL"})()
    mock_reader.return_value.pages = [mock_page]

    res = client.post(
        "/api/resumes/upload",
        files={"file": ("Anjana.pdf", io.BytesIO(b"%PDF-1.4 fake"), "application/pdf")},
    )
    assert res.status_code == 200
    assert res.json()["filename"] == "Anjana.pdf"

    latest = client.get("/api/resumes/latest")
    assert latest.status_code == 200
    assert latest.json()["filename"] == "Anjana.pdf"

@patch("app.main.analyze_resume_against_jd")
def test_5_analyze_and_save_application(mock_analyze):
    mock_analyze.return_value = {
        "match_score": 85,
        "matched_keywords": ["Java", "Spring Boot"],
        "missing_keywords": ["AWS"],
        "rewritten_bullets": ["Built scalable Java Spring Boot REST APIs."],
    }
    res = client.post("/api/applications/analyze", json={
        "company": "Delta Technology Hub",
        "role_title": "Associate Software Engineer",
        "job_description": "Java Spring Boot REST APIs AWS",
    })
    assert res.status_code == 200
    data = res.json()
    assert data["match_score"] == 85
    assert data["status"] == "Applied"

def test_6_list_and_update_application_status():
    apps = client.get("/api/applications").json()
    assert len(apps) >= 1
    app_id = apps[0]["id"]

    patch_res = client.patch(f"/api/applications/{app_id}/status", json={"status": "Interview"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "Interview"
