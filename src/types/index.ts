export type AgentState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'success' | 'error';

export type QuestionCategory =
  | 'HR'
  | 'Technical'
  | 'Project-based'
  | 'Behavioral'
  | 'Scenario-based'
  | 'Problem-solving';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface User {
  id: number;
  email: string;
  full_name: string;
  target_role: string | null;
  experience_level: string | null;
  created_at: string;
}

export interface AIStatus {
  ollama_available: boolean;
  base_url: string;
  configured_model: string;
  model_installed: boolean;
  installed_models: string[];
  mode: 'ollama' | 'demo';
  message: string;
  setup_instructions: string[];
}

export interface ResumeAnalysis {
  id: number;
  resume_id: number;
  skills: string[];
  education: Array<{ degree?: string; institution?: string; year?: string }>;
  projects: Array<{ name?: string; description?: string; tech_stack?: string[] }>;
  experience_summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  ats_score: number;
  ai_mode: 'ollama' | 'demo';
  created_at: string;
}

export interface Resume {
  id: number;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  raw_text: string;
  created_at: string;
  analysis: ResumeAnalysis | null;
}

export interface JobDescription {
  id: number;
  title: string;
  company: string | null;
  source_type: string;
  raw_text: string;
  required_skills: string[];
  nice_to_have_skills: string[];
  keywords: string[];
  experience_required: string | null;
  compatibility_score: number | null;
  matched_skills: string[];
  missing_skills: string[];
  gap_analysis: string | null;
  resume_id: number | null;
  ai_mode: 'ollama' | 'demo';
  created_at: string;
}

export interface InterviewQuestion {
  id: number;
  session_id: number;
  category: QuestionCategory;
  difficulty: DifficultyLevel;
  question_text: string;
  expected_points: string[];
  is_followup: boolean;
  parent_question_id: number | null;
  order_index: number;
  created_at: string;
}

export interface InterviewEvaluation {
  id: number;
  answer_id: number;
  score: number;
  relevance_score: number;
  technical_accuracy_score: number;
  clarity_score: number;
  structure_score: number;
  completeness_score: number;
  communication_score: number;
  strengths: string[];
  weaknesses: string[];
  missing_points: string[];
  suggested_answer: string;
  improvement_tips: string[];
  ai_mode: 'ollama' | 'demo';
  created_at: string;
}

export interface InterviewAnswer {
  id: number;
  question_id: number;
  answer_text: string;
  input_mode: 'text' | 'voice';
  duration_seconds: number;
  created_at: string;
  evaluation: InterviewEvaluation | null;
}

export interface InterviewSession {
  id: number;
  title: string;
  role_target: string;
  difficulty: DifficultyLevel;
  categories: QuestionCategory[];
  status: 'in_progress' | 'completed';
  overall_score: number | null;
  technical_score: number | null;
  communication_score: number | null;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  ai_mode: 'ollama' | 'demo';
  resume_id: number | null;
  job_description_id: number | null;
  started_at: string;
  completed_at: string | null;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
}

export interface DashboardAnalytics {
  total_interviews: number;
  completed_interviews: number;
  average_score: number;
  technical_score: number;
  communication_score: number;
  recent_sessions: Array<{
    id: number;
    title: string;
    role_target: string;
    difficulty: string;
    status: string;
    overall_score: number | null;
    started_at: string;
  }>;
  score_history: Array<{
    date: string;
    overall: number;
    technical: number;
    communication: number;
  }>;
  strongest_topics: Array<{ topic: string; average_score: number; count: number }>;
  weakest_topics: Array<{ topic: string; average_score: number; count: number }>;
  recommendations: string[];
}
