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
    <div className="min-h-screen bg-[#14100D] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-[#42342B] bg-[#1E1713] shadow-2xl p-6 sm:p-9">
        {/* Branding & Minimal Academic Crest */}
        <div className="text-center space-y-3 mb-7">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-[#14241D] border border-[#C9A45C]/45 flex items-center justify-center shadow-inner">
            <BloomingBrainSVG className="w-16 h-16" />
          </div>
          <div>
            <h1 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] tracking-tight">
              Psychology Skill Tracker
            </h1>
            <p className="text-sm text-[#D5C9B4] mt-1.5">
              Welcome back to your private academic journal.
            </p>
          </div>
        </div>

        <LondonArchDivider />

        {!isSupabaseConfigured && (
          <div className="mb-5 p-4 rounded-2xl bg-[#2D231D] border border-[#C9A45C]/60 text-xs text-[#F5EFE4] space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#C9A45C]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Environment Setup Required</span>
            </div>
            <p className="text-[#D5C9B4] leading-relaxed">
              Add <code className="font-mono-code text-[#F5EFE4]">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono-code text-[#F5EFE4]">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono-code text-[#F5EFE4]">.env.local</code> to connect.
            </p>
          </div>
        )}

        {(formError || authError) && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#3D1F1F] border border-[#D49A9A]/60 text-[#F8DADA] text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D49A9A]" />
            <span>{formError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="block text-xs font-semibold uppercase tracking-wider text-[#C9A45C] mb-1.5"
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
              className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#14100D] border border-[#42342B] text-[#F5EFE4] placeholder-[#8E806D] text-sm focus:border-[#C9A45C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#C9A45C] mb-1.5"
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
              className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#14100D] border border-[#42342B] text-[#F5EFE4] placeholder-[#8E806D] text-sm focus:border-[#C9A45C] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full min-h-[46px] py-3 px-5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/60 text-[#F5EFE4] font-medium text-sm hover:bg-[#274437] disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
          >
            <KeyRound className="w-4 h-4 text-[#C9A45C]" />
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
