import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Lock,
  Save,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getDisplayUsername } from '../lib/authIdentity';
import type { TrackerDataset } from '../hooks/useTrackerData';

export function ProfileSettingsPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { profile, user, role, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    data.sessions[0]?.id ?? ''
  );
  const [topicNotes, setTopicNotes] = useState<Record<string, string>>({});
  const [savingTopicId, setSavingTopicId] = useState<string | null>(null);
  const [topicMsg, setTopicMsg] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.full_name ?? '');
  }, [profile?.full_name]);

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const tp of data.topicProgress) {
      initial[tp.topic_id] = tp.confidence_note;
    }
    setTopicNotes(initial);
  }, [data.topicProgress]);

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    if (fullName.trim().length < 2) {
      setProfileErr('Display name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    setProfileErr(null);
    setProfileMsg(null);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim() })
        .eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      await onRefresh();
      setProfileMsg('Display name updated.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveTopicNote = async (topicId: string) => {
    if (!supabase || !user || role !== 'student') return;
    setSavingTopicId(topicId);
    setTopicMsg(null);
    try {
      const existing = data.topicProgress.find((p) => p.topic_id === topicId);
      const { error } = await supabase.from('student_topic_progress').upsert(
        {
          topic_id: topicId,
          student_id: user.id,
          is_understood: existing?.is_understood ?? false,
          confidence_note: (topicNotes[topicId] ?? '').trim(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'topic_id' }
      );
      if (error) throw error;
      setTopicMsg('Topic confidence note saved.');
      await onRefresh();
    } catch (err) {
      setTopicMsg(err instanceof Error ? err.message : 'Unable to save topic confidence note.');
    } finally {
      setSavingTopicId(null);
    }
  };

  const sessionTopics = data.topics.filter((t) => t.session_id === selectedSessionId);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
          <UserCog className="w-4 h-4" />
          Account &amp; Study Preferences
        </p>
        <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
          Profile Settings
        </h2>
        <p className="text-sm text-muted mt-1">
          Update your display name and topic confidence notes. Security fields (username, role, and
          account activation) are server-locked.
        </p>
      </div>

      {/* Display Name & Locked Security Fields */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveDisplayName}
          className="academic-card lg:col-span-7 p-6 rounded-3xl space-y-4"
        >
          <h3 className="font-serif-academic text-2xl font-bold text-forest">
            Personal Display Name
          </h3>

          {profileErr && (
            <div className="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileErr}</span>
            </div>
          )}
          {profileMsg && (
            <div className="p-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-text)] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="display-name"
              className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
            >
              Display Name
            </label>
            <input
              id="display-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Display Name'}
          </button>
        </form>

        <div className="academic-card lg:col-span-5 p-6 rounded-3xl space-y-3 bg-sage-soft/45">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-forest">
            <Lock className="w-4 h-4 text-moss" />
            <span>Protected Security Fields (Read-Only)</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-card border border-line flex justify-between">
              <span className="text-muted">Login Username</span>
              <span className="font-semibold text-ink">{getDisplayUsername(profile)}</span>
            </div>
            <div className="p-3 rounded-xl bg-card border border-line flex justify-between">
              <span className="text-muted">Authorised Role</span>
              <span className="inline-flex items-center gap-1 font-semibold text-forest uppercase">
                <ShieldCheck className="w-3.5 h-3.5 text-moss" />
                {profile?.role_code}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-card border border-line flex justify-between">
              <span className="text-muted">Account Status</span>
              <span className="font-semibold text-forest">
                {profile?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-muted leading-relaxed">
            Enforced by database trigger <code className="font-mono-code text-ink">trg_protect_profile_role</code>{' '}
            and strict two-account unique indexing.
          </p>
        </div>
      </section>

      {/* Topic Confidence Notes (Student editable; Professor read-only) */}
      <section className="academic-card p-6 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <h3 className="font-serif-academic text-2xl font-bold text-forest flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-moss" />
              Topic Confidence Notes
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {role === 'student'
                ? 'Record personal confidence notes for any topic across the 24 syllabus sessions.'
                : 'Read-only view of the student’s topic confidence notes.'}
            </p>
          </div>

          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="academic-input px-3.5 py-2 rounded-xl text-xs font-medium max-w-full sm:max-w-xs"
          >
            {data.sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        {topicMsg && (
          <p className="text-xs text-forest font-medium">{topicMsg}</p>
        )}

        <div className="space-y-2.5">
          {sessionTopics.map((topic) => {
            const tp = data.topicProgress.find((p) => p.topic_id === topic.id);
            return (
              <div
                key={topic.id}
                className="p-3.5 rounded-xl bg-ivory-muted border border-line flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="sm:w-1/3">
                  <p className="text-sm font-medium text-ink">{topic.title}</p>
                  <p className="text-[11px] text-muted">
                    {tp?.is_understood ? 'Marked understood ✓' : 'In study'}
                  </p>
                </div>
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    disabled={role !== 'student'}
                    value={topicNotes[topic.id] ?? ''}
                    onChange={(e) =>
                      setTopicNotes((prev) => ({ ...prev, [topic.id]: e.target.value }))
                    }
                    placeholder={
                      role === 'student'
                        ? 'Confidence note (e.g., Clear on Pavlov, need examples of extinction)...'
                        : 'No confidence note recorded yet.'
                    }
                    className="academic-input flex-1 px-3 py-2 rounded-xl text-xs disabled:opacity-80"
                  />
                  {role === 'student' && (
                    <button
                      type="button"
                      disabled={savingTopicId === topic.id}
                      onClick={() => handleSaveTopicNote(topic.id)}
                      className="btn-moss inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingTopicId === topic.id ? 'Saving...' : 'Save Note'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
