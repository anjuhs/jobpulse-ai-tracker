import io
import os
from datetime import datetime, timezone
from typing import List
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import ResumeProfile, JobApplication
from app.services.analyzer import analyze_resume_against_jd

Base.metadata.create_all(bind=engine)

app = FastAPI(title="JobPulse AI Resume & Application Tracker")

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    company: str
    role_title: str
    job_description: str

class StatusUpdate(BaseModel):
    status: str

@app.get("/")
def health_check():
    return {"status": "ok", "service": "JobPulse API"}

@app.post("/api/resumes/upload")
async def upload_resume(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    contents = await file.read()
    reader = PdfReader(io.BytesIO(contents))
    extracted_text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    if not extracted_text:
        raise HTTPException(status_code=400, detail="Could not extract text from PDF.")

    resume = ResumeProfile(filename=file.filename, raw_text=extracted_text)
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return {"id": resume.id, "filename": resume.filename, "preview": extracted_text[:300]}

@app.get("/api/resumes/latest")
def get_latest_resume(db: Session = Depends(get_db)):
    resume = db.query(ResumeProfile).order_by(ResumeProfile.id.desc()).first()
    if not resume:
        return {"resume": None}
    return {"id": resume.id, "filename": resume.filename, "created_at": resume.created_at}

@app.post("/api/applications/analyze")
def analyze_and_save(payload: AnalyzeRequest, db: Session = Depends(get_db)):
    resume = db.query(ResumeProfile).order_by(ResumeProfile.id.desc()).first()
    if not resume:
        raise HTTPException(status_code=400, detail="Please upload a PDF resume first.")

    analysis = analyze_resume_against_jd(
        resume_text=resume.raw_text,
        role_title=payload.role_title,
        job_description=payload.job_description,
    )

    app_record = JobApplication(
        company=payload.company,
        role_title=payload.role_title,
        job_description=payload.job_description,
        match_score=analysis.get("match_score", 0),
        matched_keywords=analysis.get("matched_keywords", []),
        missing_keywords=analysis.get("missing_keywords", []),
        rewritten_bullets=analysis.get("rewritten_bullets", []),
        status="Applied",
    )
    db.add(app_record)
    db.commit()
    db.refresh(app_record)
    return app_record

@app.get("/api/applications")
def list_applications(db: Session = Depends(get_db)):
    return db.query(JobApplication).order_by(JobApplication.created_at.desc()).all()

@app.patch("/api/applications/{app_id}/status")
def update_status(app_id: int, payload: StatusUpdate, db: Session = Depends(get_db)):
    record = db.query(JobApplication).filter(JobApplication.id == app_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Application not found.")
    record.status = payload.status
    db.commit()
    db.refresh(record)
    return record
