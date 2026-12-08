import React, { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Loader2, Trash2, XCircle } from 'lucide-react';
import { api } from '../services/api';
import type { JobDescription, Resume } from '../types';

export const JobMatchPage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobDescription | null>(null);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [rawText, setRawText] = useState('');
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs()])
      .then(([r, j]) => {
        setResumes(r);
        if (r.length > 0) setResumeId(r[0].id);
        setJobs(j);
        if (j.length > 0) setSelectedJob(j[0]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load data'));
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim() && !file) {
      setError('Please paste a job description or upload a PDF.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await api.analyzeJob({
        title: title || 'Target Position',
        company: company || undefined,
        raw_text: rawText || undefined,
        resume_id: resumeId ? Number(resumeId) : null,
        file,
      });
      setJobs((prev) => [created, ...prev]);
      setSelectedJob(created);
      setTitle('');
      setCompany('');
      setRawText('');
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteJob(id);
    const next = jobs.filter((j) => j.id !== id);
    setJobs(next);
    if (selectedJob?.id === id) setSelectedJob(next[0] || null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Job Description Matching
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Extract required skills and keywords, then compare them against your resume.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleAnalyze} className="glass-panel p-6 space-y-4">
          <h2 className="font-display font-semibold text-lg text-white">Analyze Job Description</h2>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Job Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior Backend Engineer"
                className="input-futuristic text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Company (Optional)</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Acme Tech"
                className="input-futuristic text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">
              Compare Against Resume (Optional)
            </label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value ? Number(e.target.value) : '')}
              className="input-futuristic text-sm"
            >
              <option value="">No resume selected</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.filename}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Paste Job Description</label>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste responsibilities, required skills, and qualifications..."
              className="input-futuristic text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Or Upload JD PDF</label>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-white/10 file:text-white hover:file:bg-white/15"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Analyze & Compute Compatibility
          </button>
        </form>

        {/* Results */}
        <div className="space-y-4">
          {selectedJob ? (
            <div className="glass-panel p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {selectedJob.title}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedJob.company || 'Unspecified Company'} • Mode:{' '}
                    {selectedJob.ai_mode === 'ollama' ? 'Local Ollama AI' : 'Demo Mode'}
                  </p>
                </div>
                {selectedJob.compatibility_score !== null && (
                  <div className="px-4 py-2 rounded-xl bg-violet-electric/20 border border-violet-400/40 text-center">
                    <span className="text-[11px] uppercase text-cyan-bright block">Match</span>
                    <span className="font-display text-2xl font-bold text-white">
                      {selectedJob.compatibility_score}%
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Required Technical Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedJob.required_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-full text-xs bg-cyan-neon/15 border border-cyan-neon/35 text-cyan-100"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                  <h4 className="text-xs font-semibold text-emerald-300 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Matched Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.matched_skills.length > 0 ? (
                      selectedJob.matched_skills.map((m) => (
                        <span key={m} className="text-xs px-2 py-0.5 rounded bg-emerald-500/20">
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">None / No resume linked</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
                  <h4 className="text-xs font-semibold text-rose-300 mb-2 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Missing Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.missing_skills.length > 0 ? (
                      selectedJob.missing_skills.map((m) => (
                        <span key={m} className="text-xs px-2 py-0.5 rounded bg-rose-500/20">
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No gaps detected</span>
                    )}
                  </div>
                </div>
              </div>

              {selectedJob.gap_analysis && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-slate-300">
                  {selectedJob.gap_analysis}
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel p-10 text-center text-slate-400 text-sm">
              Analyze a job description to see extracted skills and compatibility.
            </div>
          )}

          {jobs.length > 0 && (
            <div className="glass-panel p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Saved Job Descriptions
              </h3>
              {jobs.map((j) => (
                <div
                  key={j.id}
                  onClick={() => setSelectedJob(j)}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between ${
                    selectedJob?.id === j.id
                      ? 'bg-violet-electric/20 border-violet-400/50'
                      : 'bg-white/[0.02] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Briefcase className="w-4 h-4 text-cyan-bright shrink-0" />
                    <span className="text-sm text-white truncate">{j.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(j.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
