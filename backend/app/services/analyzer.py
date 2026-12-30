import os
import json
from groq import Groq, NotFoundError
from dotenv import load_dotenv

load_dotenv(override=True)

CANDIDATE_MODELS = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "openai/gpt-oss-120b",
    "llama-3.1-8b-instant",
    "qwen/qwen3-32b",
]

def analyze_resume_against_jd(resume_text: str, role_title: str, job_description: str) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key or not api_key.startswith("gsk_"):
        raise ValueError("Invalid or missing GROQ_API_KEY in backend/.env")

    client = Groq(api_key=api_key)
    prompt = f"""
You are an expert ATS and technical recruiter. Compare the candidate's resume against the target job description.
Target Role: {role_title}
Job Description: {job_description}
Candidate Resume: {resume_text}

Return ONLY valid JSON with this exact schema:
{{
  "match_score": 75,
  "matched_keywords": ["Python", "SQL"],
  "missing_keywords": ["AWS Bedrock"],
  "rewritten_bullets": ["Bullet 1", "Bullet 2", "Bullet 3"]
}}
"""
    last_err = None
    for model_name in CANDIDATE_MODELS:
        try:
            completion = client.chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "system", "content": "You output strictly valid JSON."},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.2,
            )
            return json.loads(completion.choices[0].message.content)
        except NotFoundError as e:
            last_err = e
            continue

    raise RuntimeError(f"No supported Groq model found: {last_err}")
