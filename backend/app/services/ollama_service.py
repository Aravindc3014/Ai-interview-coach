import json
import re
from typing import Any

import httpx

from app.core.config import get_settings

COMMON_SKILLS = [
    "Python",
    "TypeScript",
    "JavaScript",
    "React",
    "Next.js",
    "Node.js",
    "FastAPI",
    "Django",
    "Flask",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "Docker",
    "Kubernetes",
    "Git",
    "Linux",
    "AWS",
    "GCP",
    "Tailwind CSS",
    "HTML",
    "CSS",
    "Java",
    "C++",
    "SQL",
    "GraphQL",
    "REST API",
    "Machine Learning",
    "PyTorch",
    "TensorFlow",
    "Pandas",
    "NumPy",
    "Three.js",
]

SETUP_INSTRUCTIONS = [
    "1. Download and install Ollama for Windows from https://ollama.com/download (100% free).",
    "2. Open a terminal and pull a lightweight 16GB-RAM-friendly model: ollama pull llama3.2:3b",
    "3. Ensure Ollama is running (it listens on http://localhost:11434 by default).",
    "4. Click 'Retry' in the top banner to switch from Demo Mode to live local AI.",
]


class OllamaService:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def check_status(self) -> dict[str, Any]:
        base = self.settings.ollama_base_url.rstrip("/")
        model = self.settings.ollama_model
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.get(f"{base}/api/tags")
                resp.raise_for_status()
                data = resp.json()
                installed = [m.get("name", "") for m in data.get("models", []) if m.get("name")]
                model_installed = any(
                    m == model or m.startswith(f"{model}:") or model.split(":")[0] == m.split(":")[0]
                    for m in installed
                )
                if model_installed:
                    return {
                        "ollama_available": True,
                        "base_url": base,
                        "configured_model": model,
                        "model_installed": True,
                        "installed_models": installed,
                        "mode": "ollama",
                        "message": f"Connected to Ollama with {model}",
                        "setup_instructions": SETUP_INSTRUCTIONS,
                    }
                return {
                    "ollama_available": True,
                    "base_url": base,
                    "configured_model": model,
                    "model_installed": False,
                    "installed_models": installed,
                    "mode": "demo",
                    "message": f"Ollama is running, but model '{model}' is not installed (run: ollama pull {model})",
                    "setup_instructions": SETUP_INSTRUCTIONS,
                }
        except Exception:
            return {
                "ollama_available": False,
                "base_url": base,
                "configured_model": model,
                "model_installed": False,
                "installed_models": [],
                "mode": "demo",
                "message": "Local Ollama service not reachable on localhost:11434",
                "setup_instructions": SETUP_INSTRUCTIONS,
            }

    async def _generate_json(self, prompt: str, system_prompt: str) -> tuple[dict[str, Any] | None, str]:
        status = await self.check_status()
        if status["mode"] != "ollama":
            return None, "demo"

        base = self.settings.ollama_base_url.rstrip("/")
        payload = {
            "model": self.settings.ollama_model,
            "system": system_prompt,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.35},
        }
        try:
            async with httpx.AsyncClient(timeout=float(self.settings.ollama_timeout_seconds)) as client:
                resp = await client.post(f"{base}/api/generate", json=payload)
                resp.raise_for_status()
                raw = resp.json().get("response", "").strip()
                parsed = self._safe_parse_json(raw)
                if parsed is not None:
                    return parsed, "ollama"
        except Exception:
            pass
        return None, "demo"

    @staticmethod
    def _safe_parse_json(raw: str) -> dict[str, Any] | None:
        try:
            return json.loads(raw)
        except Exception:
            match = re.search(r"\{.*\}", raw, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group(0))
                except Exception:
                    return None
        return None

    @staticmethod
    def _extract_known_skills(text: str) -> list[str]:
        lower = text.lower()
        found = [s for s in COMMON_SKILLS if re.search(rf"\b{re.escape(s.lower())}\b", lower)]
        return found or ["Communication", "Problem Solving", "Software Engineering"]

    async def analyze_resume(self, raw_text: str) -> tuple[dict[str, Any], str]:
        system = (
            "You are an expert technical recruiter and career coach. "
            "Return valid JSON only with keys: skills (list of strings), "
            "education (list of {degree, institution, year}), "
            "projects (list of {name, description, tech_stack}), "
            "experience_summary (string), strengths (list of strings), "
            "weaknesses (list of strings), suggestions (list of strings), ats_score (int 0-100)."
        )
        prompt = f"Analyze this resume text carefully:\n\n{raw_text[:6000]}"
        data, mode = await self._generate_json(prompt, system)
        if data and isinstance(data.get("skills"), list):
            return {
                "skills": [str(s) for s in data.get("skills", [])][:25],
                "education": data.get("education", []) if isinstance(data.get("education"), list) else [],
                "projects": data.get("projects", []) if isinstance(data.get("projects"), list) else [],
                "experience_summary": str(data.get("experience_summary", "")),
                "strengths": [str(s) for s in data.get("strengths", [])][:6],
                "weaknesses": [str(s) for s in data.get("weaknesses", [])][:6],
                "suggestions": [str(s) for s in data.get("suggestions", [])][:6],
                "ats_score": max(0, min(100, int(data.get("ats_score", 72)))),
            }, mode

        # Clearly labelled deterministic Demo Mode fallback
        skills = self._extract_known_skills(raw_text)
        word_count = len(raw_text.split())
        ats = min(88, max(58, 52 + len(skills) * 3 + (8 if word_count > 200 else 0)))
        return {
            "skills": skills,
            "education": [{"degree": "Extracted from resume text", "institution": "See raw text", "year": ""}],
            "projects": [
                {
                    "name": "Resume Project Highlights (Demo Mode)",
                    "description": "Connect local Ollama to extract detailed per-project breakdowns.",
                    "tech_stack": skills[:4],
                }
            ],
            "experience_summary": (
                f"[Demo Mode] Detected {len(skills)} technical/core skills across {word_count} words. "
                "Start local Ollama for deep semantic summarization."
            ),
            "strengths": [
                f"Demonstrates familiarity with {', '.join(skills[:4])}",
                "Structured text content suitable for ATS parsing",
            ],
            "weaknesses": [
                "Quantifiable impact metrics (%, latency, users) could be emphasized more clearly",
            ],
            "suggestions": [
                "Add measurable outcomes to each project bullet (e.g., 'Reduced API latency by 35%').",
                "Tailor top skills section to match the exact keywords in your target job description.",
                "Enable local Ollama for personalized line-by-line resume rewriting.",
            ],
            "ats_score": ats,
        }, "demo"

    async def analyze_job(
        self, title: str, raw_text: str, resume_skills: list[str] | None = None
    ) -> tuple[dict[str, Any], str]:
        system = (
            "You are an expert ATS & hiring analyst. Return valid JSON only with keys: "
            "required_skills (list of strings), nice_to_have_skills (list of strings), "
            "keywords (list of strings), experience_required (string), gap_analysis (string)."
        )
        prompt = f"Job Title: {title}\n\nJob Description:\n{raw_text[:6000]}"
        data, mode = await self._generate_json(prompt, system)
        if data and isinstance(data.get("required_skills"), list):
            req = [str(s) for s in data.get("required_skills", [])][:20]
            nice = [str(s) for s in data.get("nice_to_have_skills", [])][:12]
            keywords = [str(s) for s in data.get("keywords", [])][:20]
            exp_req = str(data.get("experience_required", "Not specified"))
            gap_note = str(data.get("gap_analysis", ""))
        else:
            mode = "demo"
            req = self._extract_known_skills(raw_text)
            nice = []
            keywords = req[:10]
            exp_req = "Entry to Mid-level"
            gap_note = "[Demo Mode] Skill matching computed via keyword overlap. Connect Ollama for deeper semantic gap analysis."

        matched: list[str] = []
        missing: list[str] = []
        compat: int | None = None
        if resume_skills is not None:
            r_lower = {s.lower() for s in resume_skills}
            for skill in req:
                if skill.lower() in r_lower or any(skill.lower() in rs for rs in r_lower):
                    matched.append(skill)
                else:
                    missing.append(skill)
            compat = round((len(matched) / max(1, len(req))) * 100)

        return {
            "required_skills": req,
            "nice_to_have_skills": nice,
            "keywords": keywords,
            "experience_required": exp_req,
            "compatibility_score": compat,
            "matched_skills": matched,
            "missing_skills": missing,
            "gap_analysis": gap_note,
        }, mode

    async def generate_questions(
        self,
        role_target: str,
        difficulty: str,
        categories: list[str],
        count: int,
        resume_text: str = "",
        job_text: str = "",
    ) -> tuple[list[dict[str, Any]], str]:
        system = (
            "You are a senior technical interviewer. Return valid JSON only with key 'questions', "
            "which is a list of objects with keys: category, difficulty, question_text, expected_points (list of strings)."
        )
        prompt = (
            f"Generate {count} personalized interview questions for role '{role_target}' "
            f"at '{difficulty}' difficulty across categories: {', '.join(categories)}.\n"
            f"Resume excerpt: {resume_text[:2000]}\n"
            f"Job description excerpt: {job_text[:2000]}"
        )
        data, mode = await self._generate_json(prompt, system)
        if data and isinstance(data.get("questions"), list) and len(data["questions"]) > 0:
            questions = []
            for q in data["questions"][:count]:
                questions.append(
                    {
                        "category": str(q.get("category", categories[0])),
                        "difficulty": str(q.get("difficulty", difficulty)),
                        "question_text": str(q.get("question_text", "")),
                        "expected_points": [str(p) for p in q.get("expected_points", [])][:5],
                    }
                )
            return questions, mode

        # Clearly labelled Demo Mode questions
        templates = {
            "HR": (
                f"[Demo Mode] Tell me about your background and why you are interested in this {role_target} role.",
                ["Clear career motivation", "Alignment with role", "Concise 60-90s structure"],
            ),
            "Technical": (
                f"[Demo Mode] For a {role_target} position, how would you design a scalable REST API and handle database bottlenecks?",
                ["Stateless API design", "Indexing & query optimization", "Caching & error handling"],
            ),
            "Project-based": (
                "[Demo Mode] Walk me through your most challenging technical project, your architecture choices, and one bug you resolved.",
                ["Problem context", "Trade-offs made", "Measurable outcome"],
            ),
            "Behavioral": (
                "[Demo Mode] Describe a time you disagreed with a teammate or faced a tight deadline. How did you handle it?",
                ["Situation & Task", "Action taken", "Result & reflection (STAR method)"],
            ),
            "Scenario-based": (
                "[Demo Mode] Imagine a production endpoint suddenly slows down by 5x after a deployment. How do you investigate?",
                ["Check logs & metrics", "Isolate recent changes/queries", "Mitigate & prevent recurrence"],
            ),
            "Problem-solving": (
                "[Demo Mode] How would you detect and eliminate duplicate records in a dataset of 10 million rows with limited memory?",
                ["Hashing / external sort", "Time-space complexity trade-offs", "Edge case handling"],
            ),
        }
        questions = []
        for i in range(count):
            cat = categories[i % len(categories)]
            q_text, pts = templates.get(cat, templates["Technical"])
            questions.append(
                {
                    "category": cat,
                    "difficulty": difficulty,
                    "question_text": q_text,
                    "expected_points": pts,
                }
            )
        return questions, "demo"

    async def evaluate_answer(
        self,
        question_text: str,
        category: str,
        expected_points: list[str],
        answer_text: str,
        role_target: str,
        request_followup: bool = False,
    ) -> tuple[dict[str, Any], str | None, str]:
        system = (
            "You are an objective interview evaluator. Never claim to measure confidence or emotion from text alone. "
            "Evaluate strictly on relevance, technical_accuracy, clarity, structure, completeness, and communication_quality. "
            "Return valid JSON only with keys: score (0-100), relevance_score (0-100), technical_accuracy_score (0-100), "
            "clarity_score (0-100), structure_score (0-100), completeness_score (0-100), communication_score (0-100), "
            "strengths (list), weaknesses (list), missing_points (list), suggested_answer (string), "
            "improvement_tips (list), followup_question (string or null)."
        )
        prompt = (
            f"Role: {role_target}\nCategory: {category}\nQuestion: {question_text}\n"
            f"Expected points: {', '.join(expected_points)}\nCandidate Answer: {answer_text}\n"
            f"Generate followup_question: {request_followup}"
        )
        data, mode = await self._generate_json(prompt, system)
        if data and "score" in data:
            eval_dict = {
                "score": float(max(0, min(100, data.get("score", 70)))),
                "relevance_score": float(max(0, min(100, data.get("relevance_score", 70)))),
                "technical_accuracy_score": float(max(0, min(100, data.get("technical_accuracy_score", 70)))),
                "clarity_score": float(max(0, min(100, data.get("clarity_score", 70)))),
                "structure_score": float(max(0, min(100, data.get("structure_score", 70)))),
                "completeness_score": float(max(0, min(100, data.get("completeness_score", 70)))),
                "communication_score": float(max(0, min(100, data.get("communication_score", 70)))),
                "strengths": [str(s) for s in data.get("strengths", [])][:4],
                "weaknesses": [str(s) for s in data.get("weaknesses", [])][:4],
                "missing_points": [str(s) for s in data.get("missing_points", [])][:4],
                "suggested_answer": str(data.get("suggested_answer", "")),
                "improvement_tips": [str(s) for s in data.get("improvement_tips", [])][:4],
            }
            followup = str(data["followup_question"]).strip() if request_followup and data.get("followup_question") else None
            return eval_dict, followup, mode

        # Clearly labelled deterministic Demo Mode evaluation
        words = len(answer_text.split())
        base = min(88.0, max(45.0, 42.0 + min(words, 90) * 0.45))
        eval_dict = {
            "score": round(base, 1),
            "relevance_score": round(min(92.0, base + 3), 1),
            "technical_accuracy_score": round(base - 2, 1),
            "clarity_score": round(base + 1, 1),
            "structure_score": round(base - 4 if words < 25 else base + 2, 1),
            "completeness_score": round(base - 3, 1),
            "communication_score": round(base, 1),
            "strengths": [
                "[Demo Mode] Addressed the prompt directly" if words >= 15 else "[Demo Mode] Concise response",
            ],
            "weaknesses": [
                "[Demo Mode] Could include more concrete technical examples and measurable results"
                if words < 50
                else "[Demo Mode] Consider structuring with explicit Situation-Action-Result signposts",
            ],
            "missing_points": expected_points[:2] or ["Explicit trade-offs and edge cases"],
            "suggested_answer": (
                f"[Demo Mode] A strong {category} answer should clearly state the core approach, "
                f"explain trade-offs, and cover: {', '.join(expected_points[:3]) or 'concrete examples'}."
            ),
            "improvement_tips": [
                "Use the STAR or Problem-Approach-Impact structure for clarity.",
                "Connect local Ollama to receive semantic, answer-specific coaching.",
            ],
        }
        followup = (
            f"[Demo Mode] Follow-up: What trade-offs or edge cases would you consider for your approach in {category}?"
            if request_followup
            else None
        )
        return eval_dict, followup, "demo"
