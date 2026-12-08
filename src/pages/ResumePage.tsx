import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { api } from '../services/api';
import type { Resume } from '../types';

export const ResumePage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selected, setSelected] = useState<Resume | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadResumes = async () => {
    try {
      const list = await api.listResumes();
      setResumes(list);
      if (list.length > 0 && !selected) {
        setSelected(list[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resumes');
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const created = await api.uploadResume(file);
      setResumes((prev) => [created, ...prev]);
      setSelected(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteResume(id);
      const next = resumes.filter((r) => r.id !== id);
      setResumes(next);
      if (selected?.id === id) {
        setSelected(next[0] || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Resume Analysis</h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload your PDF or DOCX resume to extract skills, projects, education, and tailored
          improvements.
        </p>
      </div>

      {/* Upload Zone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`glass-panel p-8 flex flex-col items-center justify-center text-center cursor-pointer border-2 border-dashed transition-all ${
          dragActive ? 'border-cyan-bright bg-cyan-neon/10' : 'border-violet-500/35 hover:border-cyan-neon/60'
        }`}
      >
        <input
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        {uploading ? (
          <>
            <Loader2 className="w-10 h-10 text-cyan-bright animate-spin mb-3" />
            <p className="text-sm font-medium text-white">
              Extracting text & analyzing resume with AI...
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="w-10 h-10 text-violet-glow mb-3" />
            <p className="text-sm font-medium text-white">
              Drag & drop your resume here, or click to browse
            </p>
            <p className="text-xs text-slate-400 mt-1">Supports PDF and DOCX (max 10 MB)</p>
          </>
        )}
      </label>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Saved Resumes List */}
        <div className="glass-panel p-5 space-y-3 h-fit">
          <h2 className="font-display font-semibold text-base text-white">Uploaded Resumes</h2>
          {resumes.length === 0 ? (
            <p className="text-xs text-slate-400">No resumes uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {resumes.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 transition-all ${
                    selected?.id === r.id
                      ? 'bg-violet-electric/20 border-violet-400/50'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-cyan-bright shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{r.filename}</p>
                      <p className="text-[11px] text-slate-400 uppercase">{r.file_type}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(r.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                    aria-label="Delete resume"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Resume Analysis */}
        <div className="lg:col-span-2 space-y-6">
          {selected?.analysis ? (
            <div className="glass-panel p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">{selected.filename}</h2>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">
                    Mode: {selected.analysis.ai_mode === 'ollama' ? 'Local Ollama AI' : 'Demo Mode'}
                  </p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-cyan-neon/15 border border-cyan-neon/35 text-center">
                  <span className="text-[11px] uppercase text-cyan-bright block">ATS Readiness</span>
                  <span className="font-display text-2xl font-bold text-white">
                    {selected.analysis.ats_score}/100
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-2">Experience Summary</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {selected.analysis.experience_summary}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-2">Identified Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {selected.analysis.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 rounded-full text-xs bg-violet-electric/20 border border-violet-400/35 text-violet-100"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                  <h4 className="text-sm font-semibold text-emerald-300 mb-2">Strengths</h4>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {selected.analysis.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <h4 className="text-sm font-semibold text-amber-300 mb-2">Areas to Improve</h4>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {selected.analysis.weaknesses.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {selected.analysis.projects.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white mb-2">Projects Extracted</h3>
                  <div className="space-y-2">
                    {selected.analysis.projects.map((p, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                        <p className="text-sm font-medium text-cyan-bright">{p.name || 'Project'}</p>
                        {p.description && (
                          <p className="text-xs text-slate-300 mt-1">{p.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-bright" /> Improvement Suggestions
                </h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  {selected.analysis.suggestions.map((tip, i) => (
                    <li key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-10 text-center text-slate-400 text-sm">
              Select or upload a resume to view its structured analysis.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
