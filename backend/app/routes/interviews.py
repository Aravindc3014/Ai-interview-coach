from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.models import (
    InterviewAnswer,
    InterviewEvaluation,
    InterviewQuestion,
    InterviewSession,
    JobDescription,
    Resume,
    User,
)
from app.schemas.schemas import (
    CreateSessionRequest,
    GenerateQuestionsRequest,
    InterviewAnswerOut,
    InterviewQuestionOut,
    InterviewSessionOut,
    SubmitAnswerRequest,
)
from app.services.ollama_service import OllamaService

router = APIRouter(prefix="/api/interviews", tags=["Interviews"])


def _load_session(db: Session, session_id: int, user_id: int) -> InterviewSession:
    session = db.scalar(
        select(InterviewSession)
        .options(
            selectinload(InterviewSession.questions),
            selectinload(InterviewSession.answers).selectinload(InterviewAnswer.evaluation),
        )
        .where(InterviewSession.id == session_id, InterviewSession.user_id == user_id)
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session


@router.post("/generate-questions")
async def generate_questions(
    payload: GenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    resume_text = ""
    job_text = ""
    if payload.resume_id:
        r = db.scalar(
            select(Resume).where(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
        )
        if r:
            resume_text = r.raw_text
    if payload.job_description_id:
        j = db.scalar(
            select(JobDescription).where(
                JobDescription.id == payload.job_description_id,
                JobDescription.user_id == current_user.id,
            )
        )
        if j:
            job_text = j.raw_text

    ai = OllamaService()
    questions, mode = await ai.generate_questions(
        role_target=payload.role_target,
        difficulty=payload.difficulty,
        categories=payload.categories,
        count=payload.count,
        resume_text=resume_text,
        job_text=job_text,
    )
    return {"questions": questions, "ai_mode": mode}


@router.post("/sessions", response_model=InterviewSessionOut, status_code=status.HTTP_201_CREATED)
async def create_session(
    payload: CreateSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> InterviewSessionOut:
    resume_text = ""
    job_text = ""
    if payload.resume_id:
        r = db.scalar(
            select(Resume).where(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
        )
        if r:
            resume_text = r.raw_text
    if payload.job_description_id:
        j = db.scalar(
            select(JobDescription).where(
                JobDescription.id == payload.job_description_id,
                JobDescription.user_id == current_user.id,
            )
        )
        if j:
            job_text = j.raw_text

    ai = OllamaService()
    generated, mode = await ai.generate_questions(
        role_target=payload.role_target,
        difficulty=payload.difficulty,
        categories=payload.categories,
        count=payload.question_count,
        resume_text=resume_text,
        job_text=job_text,
    )

    session = InterviewSession(
        user_id=current_user.id,
        resume_id=payload.resume_id,
        job_description_id=payload.job_description_id,
        title=payload.title.strip(),
        role_target=payload.role_target.strip(),
        difficulty=payload.difficulty,
        categories=payload.categories,
        status="in_progress",
        ai_mode=mode,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    for idx, q in enumerate(generated):
        db.add(
            InterviewQuestion(
                session_id=session.id,
                category=q["category"],
                difficulty=q["difficulty"],
                question_text=q["question_text"],
                expected_points=q["expected_points"],
                is_followup=False,
                order_index=idx,
            )
        )
    db.commit()

    loaded = _load_session(db, session.id, current_user.id)
    return InterviewSessionOut.model_validate(loaded)


@router.get("/sessions", response_model=list[InterviewSessionOut])
def list_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[InterviewSessionOut]:
    sessions = db.scalars(
        select(InterviewSession)
        .options(
            selectinload(InterviewSession.questions),
            selectinload(InterviewSession.answers).selectinload(InterviewAnswer.evaluation),
        )
        .where(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.desc())
    ).all()
    return [InterviewSessionOut.model_validate(s) for s in sessions]


@router.get("/sessions/{session_id}", response_model=InterviewSessionOut)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> InterviewSessionOut:
    loaded = _load_session(db, session_id, current_user.id)
    return InterviewSessionOut.model_validate(loaded)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    session = db.scalar(
        select(InterviewSession).where(
            InterviewSession.id == session_id, InterviewSession.user_id == current_user.id
        )
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    db.delete(session)
    db.commit()


@router.post("/sessions/{session_id}/answer")
async def submit_answer(
    session_id: int,
    payload: SubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    session = _load_session(db, session_id, current_user.id)
    question = next((q for q in session.questions if q.id == payload.question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this session")

    answer = InterviewAnswer(
        question_id=question.id,
        session_id=session.id,
        answer_text=payload.answer_text.strip(),
        input_mode=payload.input_mode,
        duration_seconds=payload.duration_seconds,
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)

    ai = OllamaService()
    eval_data, followup_text, mode = await ai.evaluate_answer(
        question_text=question.question_text,
        category=question.category,
        expected_points=question.expected_points,
        answer_text=answer.answer_text,
        role_target=session.role_target,
        request_followup=payload.request_followup and len(session.questions) < 12,
    )

    evaluation = InterviewEvaluation(
        answer_id=answer.id,
        session_id=session.id,
        score=eval_data["score"],
        relevance_score=eval_data["relevance_score"],
        technical_accuracy_score=eval_data["technical_accuracy_score"],
        clarity_score=eval_data["clarity_score"],
        structure_score=eval_data["structure_score"],
        completeness_score=eval_data["completeness_score"],
        communication_score=eval_data["communication_score"],
        strengths=eval_data["strengths"],
        weaknesses=eval_data["weaknesses"],
        missing_points=eval_data["missing_points"],
        suggested_answer=eval_data["suggested_answer"],
        improvement_tips=eval_data["improvement_tips"],
        ai_mode=mode,
    )
    db.add(evaluation)

    followup_out = None
    if followup_text:
        next_order = max((q.order_index for q in session.questions), default=0) + 1
        fq = InterviewQuestion(
            session_id=session.id,
            category=question.category,
            difficulty=question.difficulty,
            question_text=followup_text,
            expected_points=["Specific reasoning", "Edge cases or measurable outcomes"],
            is_followup=True,
            parent_question_id=question.id,
            order_index=next_order,
        )
        db.add(fq)
        db.commit()
        db.refresh(fq)
        followup_out = InterviewQuestionOut.model_validate(fq)
    else:
        db.commit()

    db.refresh(answer)
    ans_loaded = db.scalar(
        select(InterviewAnswer)
        .options(selectinload(InterviewAnswer.evaluation))
        .where(InterviewAnswer.id == answer.id)
    )
    return {
        "answer": InterviewAnswerOut.model_validate(ans_loaded),
        "followup_question": followup_out,
        "ai_mode": mode,
    }


@router.post("/sessions/{session_id}/complete", response_model=InterviewSessionOut)
def complete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> InterviewSessionOut:
    session = _load_session(db, session_id, current_user.id)
    evals = [a.evaluation for a in session.answers if a.evaluation is not None]

    if evals:
        overall = sum(e.score for e in evals) / len(evals)
        tech = sum(e.technical_accuracy_score for e in evals) / len(evals)
        comm = sum(e.communication_score for e in evals) / len(evals)
        strengths = list({s for e in evals for s in e.strengths})[:5]
        weaknesses = list({w for e in evals for w in e.weaknesses})[:5]
        recs = list({t for e in evals for t in e.improvement_tips})[:5]
    else:
        overall = 0.0
        tech = 0.0
        comm = 0.0
        strengths = []
        weaknesses = ["No answers submitted in this session."]
        recs = ["Answer at least one question before completing to receive detailed feedback."]

    session.status = "completed"
    session.overall_score = round(overall, 1)
    session.technical_score = round(tech, 1)
    session.communication_score = round(comm, 1)
    session.strengths = strengths
    session.weaknesses = weaknesses
    session.recommendations = recs
    session.completed_at = datetime.now(timezone.utc)
    db.commit()

    loaded = _load_session(db, session.id, current_user.id)
    return InterviewSessionOut.model_validate(loaded)
