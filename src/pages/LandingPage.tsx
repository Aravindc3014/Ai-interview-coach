import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileSearch,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { AIAgent3D } from '../components/AIAgent3D';
import type { AgentState } from '../types';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'Smart Resume Intelligence',
    desc: 'Upload PDF or DOCX resumes to extract skills, projects, education, strengths, and actionable ATS improvements.',
  },
  {
    icon: Target,
    title: 'JD Compatibility Engine',
    desc: 'Paste or upload any job description to benchmark your resume, uncover missing keywords, and close skill gaps.',
  },
  {
    icon: BrainCircuit,
    title: 'Adaptive Mock Interviews',
    desc: 'Practice HR, Technical, Project-based, Behavioral, Scenario, and Problem-solving rounds with dynamic follow-ups.',
  },
  {
    icon: Mic,
    title: 'Voice & 3D AI Coach',
    desc: 'Speak naturally using free browser Web Speech APIs while ARIA reacts in real-time 3D holographic telemetry.',
  },
  {
    icon: BarChart3,
    title: 'Granular Answer Scoring',
    desc: 'Every response is scored on relevance, technical accuracy, clarity, structure, completeness, and communication.',
  },
  {
    icon: ShieldCheck,
    title: '100% Local & Free',
    desc: 'Powered by Ollama open-weight models and PostgreSQL on your own machine—zero paid APIs or subscriptions.',
  },
];

const STEPS = [
  { num: '01', title: 'Upload Resume & JD', desc: 'Drop your PDF/DOCX resume and target job description.' },
  { num: '02', title: 'Review Skill Match', desc: 'Inspect compatibility score, strengths, and keyword gaps.' },
  { num: '03', title: 'Run Mock Interview', desc: 'Converse with ARIA via text or voice with live follow-ups.' },
  { num: '04', title: 'Track Growth', desc: 'Analyze score trends, weakest topics, and tailored feedback.' },
];

const FAQS = [
  {
    q: 'Does AI Interview Coach require any paid API keys?',
    a: 'No. It runs 100% locally using Ollama open-weight models (such as llama3.2:3b), PostgreSQL, and free browser Web Speech APIs.',
  },
  {
    q: 'What if I have not installed Ollama yet?',
    a: 'The app detects Ollama automatically and provides step-by-step setup instructions. While offline, a clearly labelled Demo Mode lets you explore every workflow.',
  },
  {
    q: 'Will it run on a 16 GB RAM Windows laptop without a dedicated GPU?',
    a: 'Yes. The default model configuration uses lightweight 3B quantized models (~2 GB RAM) and the 3D hologram automatically switches to a lightweight mode on mobile.',
  },
  {
    q: 'Are my resumes and interview recordings sent to external servers?',
    a: 'Never. Everything stays on your local machine in your own PostgreSQL database and local Ollama instance.',
  },
];

export const LandingPage: React.FC = () => {
  const [heroState, setHeroState] = useState<AgentState>('idle');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen text-slate-100 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-electric to-cyan-neon flex items-center justify-center shadow-glow-violet">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-white">
              AI Interview Coach
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a href="#features" className="hover:text-cyan-bright transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-cyan-bright transition-colors">
              How It Works
            </a>
            <a href="#faq" className="hover:text-cyan-bright transition-colors">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-secondary text-sm py-2 px-4">
              Sign In
            </Link>
            <Link to="/register" className="btn-primary text-sm py-2 px-4">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-20 lg:pt-20 lg:pb-28 grid lg:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-electric/15 border border-violet-400/30 text-xs font-mono text-cyan-bright">
            <Cpu className="w-3.5 h-3.5" />
            100% FREE • OPEN-SOURCE • LOCAL OLLAMA AI
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-white">
            Master Every Interview with Your{' '}
            <span className="bg-gradient-to-r from-violet-glow via-cyan-bright to-violet-electric bg-clip-text text-transparent">
              Local AI Coach
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
            Upload your resume and target job description. Practice realistic mock interviews with
            ARIA, our interactive 3D holographic coach, and get structured feedback—completely free on
            your own computer.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-base">
              Open Dashboard
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-bright" /> No API keys required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-bright" /> Voice & Text interviews
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-bright" /> PostgreSQL analytics
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="glass-panel p-5 sm:p-6 relative"
        >
          <AIAgent3D state={heroState} />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(['idle', 'listening', 'thinking', 'speaking', 'success'] as AgentState[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setHeroState(s)}
                className={`px-3 py-1 rounded-lg text-xs font-mono capitalize transition-all ${
                  heroState === s
                    ? 'bg-violet-electric text-white shadow-glow-violet'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Built for Serious Interview Preparation
          </h2>
          <p className="mt-3 text-slate-400">
            Every stage from resume diagnostics to post-interview analytics in one cohesive
            workspace.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-violet-electric/15 border border-violet-400/30 flex items-center justify-center text-cyan-bright">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-semibold text-lg text-white">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel p-8 sm:p-10">
          <h2 className="font-display text-3xl font-bold text-white text-center mb-10">
            How It Works
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step) => (
              <div key={step.num} className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
                <span className="font-mono text-xs text-cyan-bright">{step.num}</span>
                <h3 className="font-display font-semibold text-lg text-white mt-2">{step.title}</h3>
                <p className="text-sm text-slate-400 mt-1.5">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display text-3xl font-bold text-white text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="glass-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-medium text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-cyan-bright transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && <p className="px-5 pb-4 text-sm text-slate-400">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-500">
        AI Interview Coach • 100% Free & Open-Source Local Stack (React, Three.js, FastAPI,
        PostgreSQL, Ollama)
      </footer>
    </div>
  );
};
