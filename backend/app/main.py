from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routes import analytics, auth, interviews, jobs, resumes
from app.schemas.schemas import AIStatusOut
from app.services.ollama_service import OllamaService

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Free & Open-Source Local AI Interview Coach API",
)

@app.get("/")
def root():
    return {
        "message": "AI Interview Coach API is running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(resumes.router)
app.include_router(jobs.router)
app.include_router(interviews.router)
app.include_router(analytics.router)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name}


@app.get("/api/ai/status", response_model=AIStatusOut)
async def ai_status() -> AIStatusOut:
    service = OllamaService()
    status = await service.check_status()
    return AIStatusOut(**status)
