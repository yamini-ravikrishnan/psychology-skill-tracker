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
        <p className="text-xs uppercase tracking-[0.18em] text-[#87A88D] font-semibold flex items-center gap-1.5">
          <UserCog className="w-4 h-4" />
          Account &amp; Study Preferences
        </p>
        <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] mt-1">
          Profile Settings
        </h2>
        <p className="text-sm text-[#D5C9B4] mt-1">
          Update your display name and topic confidence notes. Security fields (username, role, and
          account activation) are server-locked.
        </p>
      </div>

      {/* Display Name & Locked Security Fields */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveDisplayName}
          className="lg:col-span-7 p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4"
        >
          <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            Personal Display Name
          </h3>

          {profileErr && (
            <div className="p-3 rounded-xl bg-[#3F1F22] border border-[#D49A9A] text-[#F6C8CA] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileErr}</span>
            </div>
          )}
          {profileMsg && (
            <div className="p-3 rounded-xl bg-[#163826] border border-[#87A88D] text-[#BFE6CB] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="display-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1.5"
            >
              Display Name
            </label>
            <input
              id="display-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-sm text-[#F5EFE4]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-sm font-medium hover:bg-[#274437] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Display Name'}
          </button>
        </form>

        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#241C17]/85 border border-[#42342B] space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#87A88D]">
            <Lock className="w-4 h-4" />
            <span>Protected Security Fields (Read-Only)</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#1E1713] border border-[#42342B] flex justify-between">
              <span className="text-[#D5C9B4]">Login Username</span>
              <span className="font-semibold text-[#F5EFE4]">{getDisplayUsername(profile)}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#1E1713] border border-[#42342B] flex justify-between">
              <span className="text-[#D5C9B4]">Authorised Role</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#87A88D] uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                {profile?.role_code}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#1E1713] border border-[#42342B] flex justify-between">
              <span className="text-[#D5C9B4]">Account Status</span>
              <span className="font-semibold text-[#BFE6CB]">
                {profile?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#D5C9B4] leading-relaxed">
            Enforced by database trigger <code className="font-mono-code">trg_protect_profile_role</code>{' '}
            and strict two-account unique indexing.
          </p>
        </div>
      </section>

      {/* Topic Confidence Notes (Student editable; Professor read-only) */}
      <section className="p-6 rounded-3xl bg-[#1E1713] border border-[#42342B] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#42342B] pb-4">
          <div>
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#87A88D]" />
              Topic Confidence Notes
            </h3>
            <p className="text-xs text-[#D5C9B4] mt-0.5">
              {role === 'student'
                ? 'Record personal confidence notes for any topic across the 24 syllabus sessions.'
                : 'Read-only view of the student’s topic confidence notes.'}
            </p>
          </div>

          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-xs font-medium text-[#F5EFE4] max-w-full sm:max-w-xs"
          >
            {data.sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        {topicMsg && (
          <p className="text-xs text-[#87A88D] font-medium">{topicMsg}</p>
        )}

        <div className="space-y-2.5">
          {sessionTopics.map((topic) => {
            const tp = data.topicProgress.find((p) => p.topic_id === topic.id);
            return (
              <div
                key={topic.id}
                className="p-3.5 rounded-xl bg-[#241C17]/75 border border-[#42342B] flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="sm:w-1/3">
                  <p className="text-sm font-medium text-[#F5EFE4]">{topic.title}</p>
                  <p className="text-[11px] text-[#D5C9B4]">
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
                    className="flex-1 px-3 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs disabled:opacity-80"
                  />
                  {role === 'student' && (
                    <button
                      type="button"
                      disabled={savingTopicId === topic.id}
                      onClick={() => handleSaveTopicNote(topic.id)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#1C3329] border border-[#C9A45C]/50 text-[#F5EFE4] text-xs font-medium hover:bg-[#274437] shrink-0"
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
