import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Flag,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AIAgent3D } from '../components/AIAgent3D';
import { useSpeech } from '../hooks/useSpeech';
import { api } from '../services/api';
import type {
  AgentState,
  DifficultyLevel,
  InterviewEvaluation,
  InterviewSession,
  JobDescription,
  QuestionCategory,
  Resume,
} from '../types';

export const MockInterviewPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [agentState, setAgentState] = useState<AgentState>('idle');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [latestEval, setLatestEval] = useState<InterviewEvaluation | null>(null);

  // Setup state when no active session
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [roleTarget, setRoleTarget] = useState('Software Engineer');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    speechError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useSpeech();

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs()]).then(([r, j]) => {
      setResumes(r);
      setJobs(j);
      if (r.length > 0) setResumeId(r[0].id);
      if (j.length > 0) setJobId(j[0].id);
    });

    const sid = searchParams.get('session');
    if (sid) {
      api
        .getSession(Number(sid))
        .then((s) => {
          setSession(s);
          const answeredIds = new Set(s.answers.map((a) => a.question_id));
          const firstUnanswered = s.questions.findIndex((q) => !answeredIds.has(q.id));
          setCurrentIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load session'));
    }
  }, [searchParams]);

  useEffect(() => {
    if (isListening) setAgentState('listening');
    else if (isSpeaking) setAgentState('speaking');
    else if (submitting || starting || completing) setAgentState('thinking');
  }, [isListening, isSpeaking, submitting, starting, completing]);

  const currentQuestion = session?.questions[currentIdx] ?? null;

  const speakText = (text: string) => {
    if (!voiceEnabled || !ttsSupported) return;
    setAgentState('speaking');
    speak(text, () => setAgentState('idle'));
  };

  const handleStartSession = async () => {
    setError(null);
    setStarting(true);
    setAgentState('thinking');
    try {
      const categories: QuestionCategory[] = [
        'HR',
        'Technical',
        'Project-based',
        'Behavioral',
      ];
      const created = await api.createSession({
        title: `${roleTarget} Mock Interview`,
        role_target: roleTarget,
        difficulty,
        categories,
        question_count: 5,
        resume_id: resumeId ? Number(resumeId) : null,
        job_description_id: jobId ? Number(jobId) : null,
      });
      setSession(created);
      setCurrentIdx(0);
      setLatestEval(null);
      setSearchParams({ session: String(created.id) });
      questionStartRef.current = Date.now();
      const firstQ = created.questions[0]?.question_text;
      if (firstQ) {
        speakText(
          `Hello! I am ARIA, your AI Interview Coach. Let us begin your ${roleTarget} interview. ${firstQ}`
        );
      } else {
        setAgentState('idle');
      }
    } catch (err) {
      setAgentState('error');
      setError(err instanceof Error ? err.message : 'Could not start session');
    } finally {
      setStarting(false);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
      setAgentState('idle');
    } else {
      setInputMode('voice');
      startListening((text) => setAnswerText(text));
    }
  };

  const handleSubmitAnswer = async () => {
    if (!session || !currentQuestion || !answerText.trim()) return;
    if (isListening) stopListening();
    stopSpeaking();

    setError(null);
    setSubmitting(true);
    setAgentState('thinking');
    const durationSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));

    try {
      const res = await api.submitAnswer(session.id, {
        question_id: currentQuestion.id,
        answer_text: answerText.trim(),
        input_mode: inputMode,
        duration_seconds: durationSec,
        request_followup: !currentQuestion.is_followup,
      });

      setLatestEval(res.answer.evaluation);
      setAgentState('success');

      // Refresh session to include new answer & any follow-up question
      const updated = await api.getSession(session.id);
      setSession(updated);
      setAnswerText('');
      setInputMode('text');

      if (res.answer.evaluation) {
        const evalMsg = `You scored ${Math.round(res.answer.evaluation.score)} out of 100. ${
          res.answer.evaluation.improvement_tips[0] || ''
        }`;
        speakText(evalMsg);
      }
    } catch (err) {
      setAgentState('error');
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (!session) return;
    if (currentIdx + 1 < session.questions.length) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setLatestEval(null);
      setAnswerText('');
      questionStartRef.current = Date.now();
      speakText(session.questions[nextIdx].question_text);
    }
  };

  const handleCompleteSession = async () => {
    if (!session) return;
    setCompleting(true);
    setAgentState('thinking');
    try {
      const completed = await api.completeSession(session.id);
      setSession(completed);
      setAgentState('success');
      speakText(
        `Interview complete! Your overall score is ${Math.round(
          completed.overall_score || 0
        )} percent.`
      );
    } catch (err) {
      setAgentState('error');
      setError(err instanceof Error ? err.message : 'Failed to complete interview');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Interactive Mock Interview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Converse with ARIA via text or browser voice recognition.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (voiceEnabled) stopSpeaking();
            setVoiceEnabled((v) => !v);
          }}
          className="btn-secondary text-xs"
        >
          {voiceEnabled ? <Volume2 className="w-4 h-4 text-cyan-bright" /> : <VolumeX className="w-4 h-4" />}
          {voiceEnabled ? 'Voice On' : 'Voice Muted'}
        </button>
      </div>

      {(error || speechError) && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200">
          {error || speechError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: 3D AI Agent */}
        <div className="lg:col-span-5 glass-panel p-5 flex flex-col justify-between">
          <AIAgent3D state={agentState} />

          {session && (
            <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Session</span>
                <span className="font-medium text-white">{session.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Progress</span>
                <span className="font-mono text-cyan-bright">
                  Question {Math.min(currentIdx + 1, session.questions.length)} of{' '}
                  {session.questions.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">AI Engine</span>
                <span className="font-mono">
                  {session.ai_mode === 'ollama' ? 'Local Ollama' : 'Demo Mode'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Setup / Interview / Final Report */}
        <div className="lg:col-span-7 space-y-5">
          {!session ? (
            <div className="glass-panel p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">Configure Your Interview</h2>
              <div className="grid sm:grid-cols-2 gap-4">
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
                  <label className="block text-xs text-slate-300 mb-1">Resume</label>
                  <select
                    value={resumeId}
                    onChange={(e) => setResumeId(e.target.value ? Number(e.target.value) : '')}
                    className="input-futuristic text-sm"
                  >
                    <option value="">No resume</option>
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.filename}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Job Description</label>
                  <select
                    value={jobId}
                    onChange={(e) => setJobId(e.target.value ? Number(e.target.value) : '')}
                    className="input-futuristic text-sm"
                  >
                    <option value="">No job description</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartSession}
                disabled={starting}
                className="btn-primary w-full py-3"
              >
                {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Start Interview Session
              </button>
            </div>
          ) : session.status === 'completed' ? (
            <div className="glass-panel p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Final Interview Report</h2>
                  <p className="text-xs text-slate-400">{session.title}</p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-center">
                  <span className="text-[11px] uppercase text-emerald-300 block">Overall</span>
                  <span className="font-display text-2xl font-bold text-white">
                    {session.overall_score?.toFixed(1) ?? 0}%
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="text-xs text-slate-400">Technical Score</span>
                  <p className="font-display text-2xl font-bold text-cyan-bright mt-1">
                    {session.technical_score?.toFixed(1) ?? 0}%
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="text-xs text-slate-400">Communication Score</span>
                  <p className="font-display text-2xl font-bold text-violet-glow mt-1">
                    {session.communication_score?.toFixed(1) ?? 0}%
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-2">Key Recommendations</h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  {session.recommendations.map((rec, i) => (
                    <li key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setSearchParams({});
                  setLatestEval(null);
                  setAgentState('idle');
                }}
                className="btn-primary"
              >
                Start Another Interview
              </button>
            </div>
          ) : (
            <>
              {/* Active Question Card */}
              {currentQuestion && (
                <div className="glass-panel p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="px-2.5 py-0.5 rounded-full bg-violet-electric/25 text-violet-200">
                        {currentQuestion.category}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-neon/15 text-cyan-bright capitalize">
                        {currentQuestion.difficulty}
                      </span>
                      {currentQuestion.is_followup && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
                          Follow-up
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(currentQuestion.question_text)}
                      className="text-xs text-cyan-bright hover:underline"
                    >
                      Read Aloud
                    </button>
                  </div>

                  <p className="text-lg font-medium text-white leading-relaxed">
                    {currentQuestion.question_text}
                  </p>

                  <textarea
                    rows={5}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your answer here or use the microphone button..."
                    className="input-futuristic text-sm"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {sttSupported && (
                        <button
                          type="button"
                          onClick={handleToggleMic}
                          className={`btn-secondary text-xs ${
                            isListening ? 'border-cyan-bright text-cyan-bright bg-cyan-neon/15' : ''
                          }`}
                        >
                          {isListening ? (
                            <MicOff className="w-4 h-4" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                          {isListening ? 'Stop Mic' : 'Voice Answer'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCompleteSession}
                        disabled={completing}
                        className="btn-secondary text-xs text-amber-200 border-amber-400/30"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        End & Finalize
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmitAnswer}
                      disabled={submitting || !answerText.trim()}
                      className="btn-primary text-sm"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Submit Answer
                    </button>
                  </div>
                </div>
              )}

              {/* Live Evaluation Card */}
              {latestEval && (
                <div className="glass-panel p-6 space-y-4 border-emerald-500/30">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-semibold text-lg text-white flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      Answer Evaluation
                    </h3>
                    <span className="font-display text-2xl font-bold text-cyan-bright">
                      {Math.round(latestEval.score)}/100
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      ['Relevance', latestEval.relevance_score],
                      ['Technical', latestEval.technical_accuracy_score],
                      ['Clarity', latestEval.clarity_score],
                      ['Structure', latestEval.structure_score],
                      ['Completeness', latestEval.completeness_score],
                      ['Communication', latestEval.communication_score],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                        <span className="text-slate-400 block">{label}</span>
                        <span className="font-mono text-sm font-semibold text-white">
                          {Math.round(Number(val))}%
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                      <p className="font-semibold text-emerald-300 mb-1">Strengths</p>
                      <ul className="space-y-1 text-slate-200">
                        {latestEval.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <p className="font-semibold text-amber-300 mb-1">Missing Points & Tips</p>
                      <ul className="space-y-1 text-slate-200">
                        {latestEval.missing_points.map((m, i) => (
                          <li key={i}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300">
                    <span className="font-semibold text-cyan-bright block mb-1">
                      Suggested Answer:
                    </span>
                    {latestEval.suggested_answer}
                  </div>

                  <div className="flex justify-end gap-3">
                    {currentIdx + 1 < session.questions.length ? (
                      <button type="button" onClick={handleNextQuestion} className="btn-primary text-sm">
                        Next Question →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCompleteSession}
                        disabled={completing}
                        className="btn-primary text-sm"
                      >
                        Finish & View Final Report
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
