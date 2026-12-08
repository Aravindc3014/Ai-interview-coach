import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardAnalytics } from '../types';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardAnalytics()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="glass-panel p-8 text-sm text-slate-400">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Performance Analytics
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time metrics computed from your PostgreSQL interview history.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="glass-card p-5">
          <span className="text-xs text-slate-400">Overall Average</span>
          <p className="font-display text-3xl font-bold text-white mt-1">
            {data?.average_score ? `${data.average_score.toFixed(1)}%` : '—'}
          </p>
        </div>
        <div className="glass-card p-5">
          <span className="text-xs text-slate-400">Technical Average</span>
          <p className="font-display text-3xl font-bold text-cyan-bright mt-1">
            {data?.technical_score ? `${data.technical_score.toFixed(1)}%` : '—'}
          </p>
        </div>
        <div className="glass-card p-5">
          <span className="text-xs text-slate-400">Communication Average</span>
          <p className="font-display text-3xl font-bold text-violet-glow mt-1">
            {data?.communication_score ? `${data.communication_score.toFixed(1)}%` : '—'}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6">
          <h2 className="font-display font-semibold text-lg text-white mb-4">
            Historical Progress
          </h2>
          {data && data.score_history.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.score_history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D0B1E',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: '12px',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="overall" name="Overall" stroke="#22D3EE" strokeWidth={2} />
                  <Line type="monotone" dataKey="technical" name="Technical" stroke="#8B5CF6" strokeWidth={2} />
                  <Line
                    type="monotone"
                    dataKey="communication"
                    name="Communication"
                    stroke="#10B981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Complete interviews to populate historical trends.</p>
          )}
        </div>

        <div className="glass-panel p-6">
          <h2 className="font-display font-semibold text-lg text-white mb-4">
            Topic Breakdown
          </h2>
          {data && (data.strongest_topics.length > 0 || data.weakest_topics.length > 0) ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...data.strongest_topics, ...data.weakest_topics]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="topic" stroke="#94A3B8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D0B1E',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="average_score" name="Avg Score" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No topic scores recorded yet.</p>
          )}
        </div>
      </div>

      <div className="glass-panel p-6">
        <h2 className="font-display font-semibold text-lg text-white mb-3">
          AI Improvement Recommendations
        </h2>
        {data && data.recommendations.length > 0 ? (
          <ul className="grid sm:grid-cols-2 gap-3 text-sm text-slate-300">
            {data.recommendations.map((rec, i) => (
              <li key={i} className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                {rec}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">No recommendations generated yet.</p>
        )}
      </div>
    </div>
  );
};
