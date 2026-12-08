import type {
  AIStatus,
  DashboardAnalytics,
  DifficultyLevel,
  InterviewQuestion,
  InterviewSession,
  JobDescription,
  QuestionCategory,
  Resume,
  User,
} from '../types';

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('aic_token');
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('aic_token', token);
  } else {
    localStorage.removeItem('aic_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || data.message || detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  // System & AI
  getAIStatus: () => request<AIStatus>('/ai/status'),

  // Auth
  register: (payload: {
    email: string;
    password: string;
    full_name: string;
    target_role?: string;
    experience_level?: string;
  }) => request<{ access_token: string; user: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<User>('/auth/me'),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  // Resumes
  uploadResume: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<Resume>('/resumes/upload', { method: 'POST', body: form });
  },
  listResumes: () => request<Resume[]>('/resumes'),
  getResume: (id: number) => request<Resume>(`/resumes/${id}`),
  deleteResume: (id: number) => request<void>(`/resumes/${id}`, { method: 'DELETE' }),

  // Jobs
  analyzeJob: (payload: {
    title: string;
    company?: string;
    raw_text?: string;
    resume_id?: number | null;
    file?: File | null;
  }) => {
    const form = new FormData();
    form.append('title', payload.title);
    if (payload.company) form.append('company', payload.company);
    if (payload.raw_text) form.append('raw_text', payload.raw_text);
    if (payload.resume_id) form.append('resume_id', String(payload.resume_id));
    if (payload.file) form.append('file', payload.file);
    return request<JobDescription>('/jobs/analyze', { method: 'POST', body: form });
  },
  listJobs: () => request<JobDescription[]>('/jobs'),
  deleteJob: (id: number) => request<void>(`/jobs/${id}`, { method: 'DELETE' }),

  // Interview Prep & Mock Interview
  generateQuestions: (payload: {
    role_target: string;
    difficulty: DifficultyLevel;
    categories: QuestionCategory[];
    count: number;
    resume_id?: number | null;
    job_description_id?: number | null;
  }) =>
    request<{
      questions: Array<{
        category: QuestionCategory;
        difficulty: DifficultyLevel;
        question_text: string;
        expected_points: string[];
      }>;
      ai_mode: 'ollama' | 'demo';
    }>('/interviews/generate-questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createSession: (payload: {
    title: string;
    role_target: string;
    difficulty: DifficultyLevel;
    categories: QuestionCategory[];
    question_count: number;
    resume_id?: number | null;
    job_description_id?: number | null;
  }) =>
    request<InterviewSession>('/interviews/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listSessions: () => request<InterviewSession[]>('/interviews/sessions'),
  getSession: (id: number) => request<InterviewSession>(`/interviews/sessions/${id}`),
  deleteSession: (id: number) =>
    request<void>(`/interviews/sessions/${id}`, { method: 'DELETE' }),

  submitAnswer: (
    sessionId: number,
    payload: {
      question_id: number;
      answer_text: string;
      input_mode: 'text' | 'voice';
      duration_seconds: number;
      request_followup?: boolean;
    }
  ) =>
    request<{
      answer: InterviewSession['answers'][number];
      followup_question: InterviewQuestion | null;
      ai_mode: 'ollama' | 'demo';
    }>(`/interviews/sessions/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  completeSession: (sessionId: number) =>
    request<InterviewSession>(`/interviews/sessions/${sessionId}/complete`, {
      method: 'POST',
    }),

  // Analytics
  getDashboardAnalytics: () => request<DashboardAnalytics>('/analytics/dashboard'),
};
