import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  Briefcase,
  FileText,
  MessageSquareCode,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardAnalytics } from '../types';
import { useAuth } from '../context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardAnalytics()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="glass-card h-28 bg-white/5" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {user?.full_name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Target Role: <span className="text-cyan-bright">{user?.target_role || 'Not set'}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/resume" className="btn-secondary text-sm">
            <FileText className="w-4 h-4" /> Analyze Resume
          </Link>
          <Link to="/interview" className="btn-primary text-sm">
            <MessageSquareCode className="w-4 h-4" /> Start Mock Interview
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Interviews</span>
            <Activity className="w-4 h-4 text-cyan-bright" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {data?.total_interviews ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {data?.completed_interviews ?? 0} completed
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Average Overall Score</span>
            <Award className="w-4 h-4 text-violet-glow" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {data?.average_score ? `${data.average_score.toFixed(1)}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across completed sessions</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Technical Skills</span>
            <TrendingUp className="w-4 h-4 text-cyan-bright" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {data?.technical_score ? `${data.technical_score.toFixed(1)}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Accuracy & depth</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Communication</span>
            <Briefcase className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {data?.communication_score ? `${data.communication_score.toFixed(1)}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Clarity & structure</p>
        </div>
      </div>

      {/* Chart + Recommendations */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6">
          <h2 className="font-display font-semibold text-lg text-white mb-4">
            Score Progression
          </h2>
          {data && data.score_history.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.score_history}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                  <Area
                    type="monotone"
                    dataKey="overall"
                    name="Overall"
                    stroke="#22D3EE"
                    fill="url(#scoreGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 border border-dashed border-white/10 rounded-xl p-6">
              <p className="text-sm">No completed interview sessions yet.</p>
              <Link to="/interview" className="mt-3 text-xs text-cyan-bright hover:underline">
                Complete your first mock interview to unlock real-time trends →
              </Link>
            </div>
          )}
        </div>

        <div className="glass-panel p-6 space-y-4">
          <h2 className="font-display font-semibold text-lg text-white">
            Improvement Recommendations
          </h2>
          {data && data.recommendations.length > 0 ? (
            <ul className="space-y-2.5 text-sm text-slate-300">
              {data.recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 leading-relaxed"
                >
                  {rec}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">
              Upload your resume and complete a mock interview to generate personalized coaching
              recommendations.
            </p>
          )}
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="glass-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-lg text-white">Recent Sessions</h2>
          <Link
            to="/history"
            className="text-xs text-cyan-bright hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data && data.recent_sessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2.5 pr-4">Session</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.recent_sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-medium text-white">{s.title}</td>
                    <td className="py-3 pr-4 text-slate-300">{s.role_target}</td>
                    <td className="py-3 pr-4 capitalize text-slate-400">{s.difficulty}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs ${
                          s.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-cyan-bright">
                      {s.overall_score !== null ? `${s.overall_score.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">No sessions recorded yet.</p>
        )}
      </div>
    </div>
  );
};
