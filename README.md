# AI Interview Coach

A complete, responsive, **100% free and open-source** AI-powered interview preparation platform designed to run locally on Windows without paid APIs, subscriptions, or cloud lock-in.

## Free & Open-Source Technology Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Framer Motion, Three.js, React Three Fiber, Drei, Lucide React, Recharts
- **Backend**: Python, FastAPI, Pydantic, SQLAlchemy 2.x, Alembic
- **Database**: PostgreSQL (local)
- **Local AI**: Ollama with lightweight quantized open-weight models (default: `llama3.2:3b`, suitable for 16 GB RAM without a dedicated GPU)
- **Document Parsing**: PyMuPDF (`fitz`) and `python-docx`
- **Speech**: Browser Web Speech API (`SpeechRecognition`) & Speech Synthesis API (`window.speechSynthesis`)

---

## 1. Local PostgreSQL Database Setup (Windows)

1. Ensure PostgreSQL is installed and running (e.g., PostgreSQL 18 on `localhost:5432`).
2. Open **pgAdmin** or **SQL Shell (psql)** and create the database:
   ```sql
   CREATE DATABASE ai_interview_coach;
   ```
3. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` with your PostgreSQL username/password if different from `postgres:postgres`:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/ai_interview_coach
   SECRET_KEY=replace-with-a-secure-random-string
   ```
4. Run Alembic migrations to create all 8 tables (`users`, `resumes`, `resume_analyses`, `job_descriptions`, `interview_sessions`, `interview_questions`, `interview_answers`, `interview_evaluations`):
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m alembic upgrade head
   ```

---

## 2. Local AI Setup with Ollama (16 GB RAM Friendly)

1. Download and install **Ollama** for Windows: https://ollama.com/download
2. Pull a lightweight quantized model (~2 GB, runs smoothly on CPU with 16 GB RAM):
   ```powershell
   ollama pull llama3.2:3b
   ```
3. Verify Ollama is running on `http://localhost:11434`.
4. You can change `OLLAMA_MODEL` in `backend/.env` to any installed Ollama model (e.g., `qwen2.5:3b`, `phi3:mini`, `mistral:7b`).

> **Demo Mode Note**: If Ollama is not running or the configured model is not installed, AI Interview Coach automatically switches to a clearly labelled **Demo Mode** so you can still test every workflow. Demo Mode never pretends deterministic outputs are live LLM generations.

---

## 3. Running the Application Locally

### Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\python.exe -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

### Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in **Microsoft Edge** or **Google Chrome** for full Web Speech API voice input/output support. (Firefox and Safari have limited `SpeechRecognition` support and automatically fall back to text input.)

---

## 4. Running Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```
