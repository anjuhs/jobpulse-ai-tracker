from datetime import datetime, timedelta, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON
from app.database import Base

class ResumeProfile(Base):
    __tablename__ = "resume_profiles"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    raw_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String(255), nullable=False)
    role_title = Column(String(255), nullable=False)
    job_description = Column(Text, nullable=False)
    match_score = Column(Integer, nullable=False)
    matched_keywords = Column(JSON, default=list)
    missing_keywords = Column(JSON, default=list)
    rewritten_bullets = Column(JSON, default=list)
    status = Column(String(50), default="Applied")
    follow_up_date = Column(DateTime, default=lambda: datetime.now(timezone.utc) + timedelta(days=7))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
