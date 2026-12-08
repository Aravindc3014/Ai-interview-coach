from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.models import InterviewAnswer, InterviewSession, User
from app.schemas.schemas import DashboardAnalyticsOut

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=DashboardAnalyticsOut)
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardAnalyticsOut:
    sessions = db.scalars(
        select(InterviewSession)
        .options(
            selectinload(InterviewSession.questions),
            selectinload(InterviewSession.answers).selectinload(InterviewAnswer.evaluation),
        )
        .where(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.asc())
    ).all()

    completed = [s for s in sessions if s.status == "completed" and s.overall_score is not None]

    avg_overall = (
        round(sum(s.overall_score or 0 for s in completed) / len(completed), 1)
        if completed
        else 0.0
    )
    avg_tech = (
        round(sum(s.technical_score or 0 for s in completed) / len(completed), 1)
        if completed
        else 0.0
    )
    avg_comm = (
        round(sum(s.communication_score or 0 for s in completed) / len(completed), 1)
        if completed
        else 0.0
    )

    score_history = [
        {
            "date": s.started_at.strftime("%b %d"),
            "overall": round(s.overall_score or 0, 1),
            "technical": round(s.technical_score or 0, 1),
            "communication": round(s.communication_score or 0, 1),
        }
        for s in completed[-12:]
    ]

    topic_scores: dict[str, list[float]] = defaultdict(list)
    all_recs: list[str] = []
    for s in sessions:
        q_map = {q.id: q.category for q in s.questions}
        for ans in s.answers:
            if ans.evaluation:
                cat = q_map.get(ans.question_id, "General")
                topic_scores[cat].append(ans.evaluation.score)
                all_recs.extend(ans.evaluation.improvement_tips)
        all_recs.extend(s.recommendations)

    topic_summary = [
        {
            "topic": topic,
            "average_score": round(sum(vals) / len(vals), 1),
            "count": len(vals),
        }
        for topic, vals in topic_scores.items()
    ]
    topic_summary.sort(key=lambda x: x["average_score"], reverse=True)

    strongest = topic_summary[:3]
    weakest = list(reversed(topic_summary[-3:])) if len(topic_summary) > 1 else []

    unique_recs = list(dict.fromkeys(r for r in all_recs if r))[:5]

    recent_sessions = [
        {
            "id": s.id,
            "title": s.title,
            "role_target": s.role_target,
            "difficulty": s.difficulty,
            "status": s.status,
            "overall_score": s.overall_score,
            "started_at": s.started_at.isoformat(),
        }
        for s in reversed(sessions[-5:])
    ]

    return DashboardAnalyticsOut(
        total_interviews=len(sessions),
        completed_interviews=len(completed),
        average_score=avg_overall,
        technical_score=avg_tech,
        communication_score=avg_comm,
        recent_sessions=recent_sessions,
        score_history=score_history,
        strongest_topics=strongest,
        weakest_topics=weakest,
        recommendations=unique_recs,
    )
