from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.models import JobDescription, Resume, User
from app.schemas.schemas import JobDescriptionOut
from app.services.ollama_service import OllamaService
from app.utils.document_parser import extract_text_from_pdf

router = APIRouter(prefix="/api/jobs", tags=["Job Descriptions"])


@router.post("/analyze", response_model=JobDescriptionOut, status_code=status.HTTP_201_CREATED)
async def analyze_job(
    title: str = Form(...),
    company: str | None = Form(None),
    raw_text: str | None = Form(None),
    resume_id: int | None = Form(None),
    file: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> JobDescriptionOut:
    source_type = "text"
    jd_text = (raw_text or "").strip()

    if file is not None:
        content = await file.read()
        try:
            jd_text = extract_text_from_pdf(content)
            source_type = "pdf"
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not jd_text:
        raise HTTPException(status_code=400, detail="Job description text or PDF is required")

    resume_skills: list[str] | None = None
    linked_resume_id: int | None = None
    if resume_id is not None:
        resume = db.scalar(
            select(Resume)
            .options(joinedload(Resume.analysis))
            .where(Resume.id == resume_id, Resume.user_id == current_user.id)
        )
        if not resume:
            raise HTTPException(status_code=404, detail="Selected resume not found")
        linked_resume_id = resume.id
        resume_skills = resume.analysis.skills if resume.analysis else []

    ai = OllamaService()
    parsed, mode = await ai.analyze_job(title, jd_text, resume_skills)

    job = JobDescription(
        user_id=current_user.id,
        resume_id=linked_resume_id,
        title=title.strip(),
        company=company.strip() if company else None,
        source_type=source_type,
        raw_text=jd_text,
        required_skills=parsed["required_skills"],
        nice_to_have_skills=parsed["nice_to_have_skills"],
        keywords=parsed["keywords"],
        experience_required=parsed["experience_required"],
        compatibility_score=parsed["compatibility_score"],
        matched_skills=parsed["matched_skills"],
        missing_skills=parsed["missing_skills"],
        gap_analysis=parsed["gap_analysis"],
        ai_mode=mode,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return JobDescriptionOut.model_validate(job)


@router.get("", response_model=list[JobDescriptionOut])
def list_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[JobDescriptionOut]:
    jobs = db.scalars(
        select(JobDescription)
        .where(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
    ).all()
    return [JobDescriptionOut.model_validate(j) for j in jobs]


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    job = db.scalar(
        select(JobDescription).where(
            JobDescription.id == job_id, JobDescription.user_id == current_user.id
        )
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    db.delete(job)
    db.commit()
