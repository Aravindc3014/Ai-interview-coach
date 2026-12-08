import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { InterviewSession } from '../types';

export const HistoryPage: React.FC = () => {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [selected, setSelected] = useState<InterviewSession | null>(null);
  const [compareId, setCompareId] = useState<number | ''>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listSessions()
      .then((list) => {
        setSessions(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    await api.deleteSession(id);
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    if (selected?.id === id) setSelected(next[0] || null);
    if (compareId === id) setCompareId('');
  };

  const compareSession = sessions.find((s) => s.id === Number(compareId)) || null;

  if (loading) {
    return <div className="glass-panel p-8 text-sm text-slate-400">Loading interview history...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Interview History
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Review past interviews, inspect answer evaluations, and compare scores.
        </p>
      </div>

      {sessions.length === 0 ? (
        <div className="glass-panel p-10 text-center space-y-3">
          <p className="text-slate-300 text-sm">You have not recorded any mock interviews yet.</p>
          <Link to="/interview" className="btn-primary inline-flex text-sm">
            Start Your First Mock Interview
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Session List */}
          <div className="lg:col-span-4 glass-panel p-4 space-y-2.5 h-fit">
            <h2 className="font-display font-semibold text-base text-white px-1">
              All Sessions ({sessions.length})
            </h2>
            {sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setSelected(s)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selected?.id === s.id
                    ? 'bg-violet-electric/20 border-violet-400/50'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-white">{s.title}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {new Date(s.started_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(s.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400"
                    aria-label="Delete session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs">
                  <span className="capitalize text-slate-400">{s.status}</span>
                  <span className="font-mono text-cyan-bright">
                    {s.overall_score !== null ? `${s.overall_score.toFixed(1)}%` : 'In Progress'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Selected Session Details & Comparison */}
          <div className="lg:col-span-8 space-y-5">
            {selected && (
              <div className="glass-panel p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">{selected.title}</h2>
                    <p className="text-xs text-slate-400 capitalize">
                      {selected.role_target} • {selected.difficulty}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {sessions.length > 1 && (
                      <select
                        value={compareId}
                        onChange={(e) =>
                          setCompareId(e.target.value ? Number(e.target.value) : '')
                        }
                        className="input-futuristic text-xs py-1.5"
                      >
                        <option value="">Compare with...</option>
                        {sessions
                          .filter((s) => s.id !== selected.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title} ({s.overall_score?.toFixed(0) ?? '—'}%)
                            </option>
                          ))}
                      </select>
                    )}
                    {selected.status === 'in_progress' && (
                      <Link to={`/interview?session=${selected.id}`} className="btn-primary text-xs py-1.5">
                        <Eye className="w-3.5 h-3.5" /> Resume
                      </Link>
                    )}
                  </div>
                </div>

                {/* Comparison Strip */}
                {compareSession && (
                  <div className="p-4 rounded-xl bg-cyan-neon/10 border border-cyan-neon/30 grid sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block">Overall Delta</span>
                      <span className="font-mono text-base text-white">
                        {((selected.overall_score ?? 0) - (compareSession.overall_score ?? 0)).toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Technical Delta</span>
                      <span className="font-mono text-base text-cyan-bright">
                        {((selected.technical_score ?? 0) - (compareSession.technical_score ?? 0)).toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Communication Delta</span>
                      <span className="font-mono text-base text-violet-glow">
                        {(
                          (selected.communication_score ?? 0) -
                          (compareSession.communication_score ?? 0)
                        ).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Q&A Transcript */}
                <div className="space-y-4">
                  {selected.questions.map((q) => {
                    const ans = selected.answers.find((a) => a.question_id === q.id);
                    return (
                      <div key={q.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-violet-300">{q.category}</span>
                          {ans?.evaluation && (
                            <span className="text-cyan-bright">
                              Score: {Math.round(ans.evaluation.score)}/100
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-white">{q.question_text}</p>
                        {ans ? (
                          <div className="pt-2 border-t border-white/10 space-y-2 text-xs text-slate-300">
                            <p>
                              <strong className="text-slate-200">Your Answer:</strong> {ans.answer_text}
                            </p>
                            {ans.evaluation && (
                              <p className="text-emerald-300">
                                <strong>Suggested:</strong> {ans.evaluation.suggested_answer}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic">Not answered yet.</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
