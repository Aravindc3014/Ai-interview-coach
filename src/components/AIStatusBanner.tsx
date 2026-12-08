import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Cpu, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AIStatusBanner: React.FC = () => {
  const { aiStatus, refreshAIStatus } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  if (!aiStatus) return null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshAIStatus();
    setRefreshing(false);
  };

  if (aiStatus.mode === 'ollama') {
    return (
      <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Local AI Active: <strong className="font-mono">{aiStatus.configured_model}</strong> via
            Ollama
          </span>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="text-emerald-300 hover:text-white transition-colors"
          title="Refresh Ollama connection"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-100 text-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Demo Mode Active</strong> — {aiStatus.message}. Responses are deterministic
            demonstration outputs, not live Ollama LLM generations.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            Retry
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 transition-colors"
          >
            <Cpu className="w-3 h-3" />
            Setup Ollama
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-3 pt-1 border-t border-amber-400/20 space-y-1.5 text-slate-300">
          <p className="font-medium text-amber-200">How to enable free local AI with Ollama:</p>
          <ol className="list-decimal list-inside space-y-1 font-mono text-[11px]">
            {aiStatus.setup_instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
