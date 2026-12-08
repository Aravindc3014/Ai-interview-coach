import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Play, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type {
  DifficultyLevel,
  JobDescription,
  QuestionCategory,
  Resume,
} from '../types';

const ALL_CATEGORIES: QuestionCategory[] = [
  'HR',
  'Technical',
  'Project-based',
  'Behavioral',
  'Scenario-based',
  'Problem-solving',
];

export const PrepPage: React.FC = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);

  const [roleTarget, setRoleTarget] = useState('Full-Stack Software Engineer');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [categories, setCategories] = useState<QuestionCategory[]>([
    'Technical',
    'Behavioral',
    'Project-based',
  ]);
  const [count, setCount] = useState(5);
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');

  const [generated, setGenerated] = useState<
    Array<{
      category: QuestionCategory;
      difficulty: DifficultyLevel;
      question_text: string;
      expected_points: string[];
    }>
  >([]);
  const [aiMode, setAiMode] = useState<'ollama' | 'demo' | null>(null);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs()]).then(([r, j]) => {
      setResumes(r);
      setJobs(j);
      if (r.length > 0) setResumeId(r[0].id);
      if (j.length > 0) setJobId(j[0].id);
    });
  }, []);

  const toggleCategory = (cat: QuestionCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateQuestions({
        role_target: roleTarget,
        difficulty,
        categories,
        count,
        resume_id: resumeId ? Number(resumeId) : null,
        job_description_id: jobId ? Number(jobId) : null,
      });
      setGenerated(res.questions);
      setAiMode(res.ai_mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  const handleStartMock = async () => {
    setError(null);
    setStarting(true);
    try {
      const session = await api.createSession({
        title: `${roleTarget} (${difficulty})`,
        role_target: roleTarget,
        difficulty,
        categories,
        question_count: count,
        resume_id: resumeId ? Number(resumeId) : null,
        job_description_id: jobId ? Number(jobId) : null,
      });
      navigate(`/interview?session=${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start mock interview');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            AI Interview Preparation
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Generate tailored practice questions from your resume and job description.
          </p>
        </div>
        <button type="button" onClick={handleStartMock} disabled={starting} className="btn-primary">
          {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          Launch Mock Interview
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="glass-panel p-6 space-y-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Target Role</label>
            <input
              type="text"
              value={roleTarget}
              onChange={(e) => setRoleTarget(e.target.value)}
              className="input-futuristic text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="input-futuristic text-sm"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Resume Context</label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value ? Number(e.target.value) : '')}
              className="input-futuristic text-sm"
            >
              <option value="">None</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.filename}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Job Description Context</label>
            <select
              value={jobId}
              onChange={(e) => setJobId(e.target.value ? Number(e.target.value) : '')}
              className="input-futuristic text-sm"
            >
              <option value="">None</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-2">Question Categories</label>
          <div className="flex flex-wrap gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const active = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                    active
                      ? 'bg-violet-electric/25 border-violet-400 text-white shadow-glow-violet'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-300">Questions:</label>
            <input
              type="number"
              min={3}
              max={10}
              value={count}
              onChange={(e) => setCount(Math.min(10, Math.max(3, Number(e.target.value) || 5)))}
              className="input-futuristic w-20 text-sm py-1.5"
            />
          </div>

          <button type="button" onClick={handleGenerate} disabled={loading} className="btn-secondary">
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-cyan-bright" />
            )}
            Preview Practice Questions
          </button>
        </div>
      </div>

      {generated.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">
              Generated Questions ({generated.length})
            </h2>
            {aiMode && (
              <span className="text-xs font-mono text-cyan-bright">
                {aiMode === 'ollama' ? 'Local Ollama AI' : 'Demo Mode'}
              </span>
            )}
          </div>
          {generated.map((q, idx) => (
            <div key={idx} className="glass-card p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-electric/25 text-violet-200">
                  {q.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-neon/15 text-cyan-bright capitalize">
                  {q.difficulty}
                </span>
              </div>
              <p className="text-base font-medium text-white">{q.question_text}</p>
              {q.expected_points.length > 0 && (
                <div className="pt-1">
                  <p className="text-xs text-slate-400 mb-1">Key points to cover:</p>
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-0.5">
                    {q.expected_points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
