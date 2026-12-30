import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv(override=True)

DATABASE_URL = os.getenv("DATABASE_URL")
SQLITE_FALLBACK = "sqlite:///./jobpulse_local.db"

def build_engine():
    if DATABASE_URL and DATABASE_URL.startswith("postgres"):
        try:
            pg = create_engine(
                DATABASE_URL,
                pool_pre_ping=True,
                pool_recycle=240,
                connect_args={"connect_timeout": 5},
            )
            with pg.connect() as conn:
                conn.execute(text("SELECT 1"))
            print("Connected to Neon PostgreSQL.")
            return pg
        except Exception as err:
            print(f"Neon unreachable ({err}); using local SQLite fallback.")
    return create_engine(SQLITE_FALLBACK, connect_args={"check_same_thread": False})

engine = build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
