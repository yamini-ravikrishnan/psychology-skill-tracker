import React, { useState } from 'react';
import { AlertCircle, KeyRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { BloomingBrainSVG, LondonArchDivider } from '../components/illustrations/AcademicMotifs';

export function LoginPage() {
  const { signIn, authError } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setFormError('Please enter your username and password.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    const res = await signIn(username, password);
    if (res.error) setFormError(res.error);
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4 sm:p-6">
      <div className="academic-card w-full max-w-md rounded-3xl p-6 sm:p-9 shadow-lg">
        {/* Branding & Minimal Botanical Crest */}
        <div className="text-center space-y-3 mb-7">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-sage-soft border border-sand flex items-center justify-center">
            <BloomingBrainSVG className="w-16 h-16" />
          </div>
          <div>
            <h1 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest tracking-tight">
              Psychology Skill Tracker
            </h1>
            <p className="text-sm text-muted mt-1.5">
              Welcome back to your private academic journal.
            </p>
          </div>
        </div>

        <LondonArchDivider />

        {!isSupabaseConfigured && (
          <div className="mb-5 p-4 rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-xs text-ink space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-forest">
              <AlertCircle className="w-4 h-4 shrink-0 text-moss" />
              <span>Environment Setup Required</span>
            </div>
            <p className="text-muted leading-relaxed">
              Add <code className="font-mono-code text-ink">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono-code text-ink">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono-code text-ink">.env.local</code> to connect.
            </p>
          </div>
        )}

        {(formError || authError) && (
          <div className="mb-5 p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="block text-xs font-semibold uppercase tracking-wider text-forest mb-1.5"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="yamini or g2r2"
              className="academic-input w-full min-h-[44px] px-4 py-3 rounded-xl text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-forest mb-1.5"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="academic-input w-full min-h-[44px] px-4 py-3 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="btn-moss w-full min-h-[46px] py-3 px-5 rounded-xl font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
          >
            <KeyRound className="w-4 h-4" />
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
