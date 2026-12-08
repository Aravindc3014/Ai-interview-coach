from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(min_length=2, max_length=150)
    target_role: str | None = None
    experience_level: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    target_role: str | None
    experience_level: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class AIStatusOut(BaseModel):
    ollama_available: bool
    base_url: str
    configured_model: str
    model_installed: bool
    installed_models: list[str]
    mode: Literal["ollama", "demo"]
    message: str
    setup_instructions: list[str]


class ResumeAnalysisOut(BaseModel):
    id: int
    resume_id: int
    skills: list[str]
    education: list[dict]
    projects: list[dict]
    experience_summary: str
    strengths: list[str]
    weaknesses: list[str]
    suggestions: list[str]
    ats_score: int
    ai_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ResumeOut(BaseModel):
    id: int
    filename: str
    file_type: str
    file_size_bytes: int
    raw_text: str
    created_at: datetime
    analysis: ResumeAnalysisOut | None = None

    model_config = {"from_attributes": True}


class JobDescriptionOut(BaseModel):
    id: int
    title: str
    company: str | None
    source_type: str
    raw_text: str
    required_skills: list[str]
    nice_to_have_skills: list[str]
    keywords: list[str]
    experience_required: str | None
    compatibility_score: int | None
    matched_skills: list[str]
    missing_skills: list[str]
    gap_analysis: str | None
    resume_id: int | None
    ai_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}


class GenerateQuestionsRequest(BaseModel):
    role_target: str = Field(min_length=2, max_length=200)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    categories: list[str] = Field(min_length=1)
    count: int = Field(default=5, ge=1, le=12)
    resume_id: int | None = None
    job_description_id: int | None = None


class CreateSessionRequest(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    role_target: str = Field(min_length=2, max_length=200)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    categories: list[str] = Field(min_length=1)
    question_count: int = Field(default=5, ge=1, le=10)
    resume_id: int | None = None
    job_description_id: int | None = None


class SubmitAnswerRequest(BaseModel):
    question_id: int
    answer_text: str = Field(min_length=1)
    input_mode: Literal["text", "voice"] = "text"
    duration_seconds: int = Field(default=0, ge=0)
    request_followup: bool = False


class InterviewEvaluationOut(BaseModel):
    id: int
    answer_id: int
    score: float
    relevance_score: float
    technical_accuracy_score: float
    clarity_score: float
    structure_score: float
    completeness_score: float
    communication_score: float
    strengths: list[str]
    weaknesses: list[str]
    missing_points: list[str]
    suggested_answer: str
    improvement_tips: list[str]
    ai_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}


class InterviewAnswerOut(BaseModel):
    id: int
    question_id: int
    answer_text: str
    input_mode: str
    duration_seconds: int
    created_at: datetime
    evaluation: InterviewEvaluationOut | None = None

    model_config = {"from_attributes": True}


class InterviewQuestionOut(BaseModel):
    id: int
    session_id: int
    category: str
    difficulty: str
    question_text: str
    expected_points: list[str]
    is_followup: bool
    parent_question_id: int | None
    order_index: int
    created_at: datetime

    model_config = {"from_attributes": True}


class InterviewSessionOut(BaseModel):
    id: int
    title: str
    role_target: str
    difficulty: str
    categories: list[str]
    status: str
    overall_score: float | None
    technical_score: float | None
    communication_score: float | None
    strengths: list[str]
    weaknesses: list[str]
    recommendations: list[str]
    ai_mode: str
    resume_id: int | None
    job_description_id: int | None
    started_at: datetime
    completed_at: datetime | None
    questions: list[InterviewQuestionOut] = []
    answers: list[InterviewAnswerOut] = []

    model_config = {"from_attributes": True}


class DashboardAnalyticsOut(BaseModel):
    total_interviews: int
    completed_interviews: int
    average_score: float
    technical_score: float
    communication_score: float
    recent_sessions: list[dict]
    score_history: list[dict]
    strongest_topics: list[dict]
    weakest_topics: list[dict]
    recommendations: list[str]
