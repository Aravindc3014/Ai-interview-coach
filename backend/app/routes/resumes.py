from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.models import Resume, ResumeAnalysis, User
from app.schemas.schemas import ResumeOut
from app.services.ollama_service import OllamaService
from app.utils.document_parser import extract_resume_text

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])


@router.post("/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ResumeOut:
    content = await file.read()
    filename = file.filename or "resume.pdf"
    try:
        raw_text, file_type = extract_resume_text(filename, content)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    resume = Resume(
        user_id=current_user.id,
        filename=filename,
        file_type=file_type,
        raw_text=raw_text,
        file_size_bytes=len(content),
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    ai = OllamaService()
    analysis_data, mode = await ai.analyze_resume(raw_text)
    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=current_user.id,
        skills=analysis_data["skills"],
        education=analysis_data["education"],
        projects=analysis_data["projects"],
        experience_summary=analysis_data["experience_summary"],
        strengths=analysis_data["strengths"],
        weaknesses=analysis_data["weaknesses"],
        suggestions=analysis_data["suggestions"],
        ats_score=analysis_data["ats_score"],
        ai_mode=mode,
    )
    db.add(analysis)
    db.commit()

    loaded = db.scalar(
        select(Resume)
        .options(joinedload(Resume.analysis))
        .where(Resume.id == resume.id)
    )
    return ResumeOut.model_validate(loaded)


@router.get("", response_model=list[ResumeOut])
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ResumeOut]:
    items = db.scalars(
        select(Resume)
        .options(joinedload(Resume.analysis))
        .where(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
    ).all()
    return [ResumeOut.model_validate(r) for r in items]


@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ResumeOut:
    item = db.scalar(
        select(Resume)
        .options(joinedload(Resume.analysis))
        .where(Resume.id == resume_id, Resume.user_id == current_user.id)
    )
    if not item:
        raise HTTPException(status_code=404, detail="Resume not found")
    return ResumeOut.model_validate(item)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    item = db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == current_user.id)
    )
    if not item:
        raise HTTPException(status_code=404, detail="Resume not found")
    db.delete(item)
    db.commit()
