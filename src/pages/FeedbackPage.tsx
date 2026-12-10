import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Filter,
  MessageSquarePlus,
  MessageSquareText,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getDisplayUsername } from '../lib/authIdentity';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { FeedbackEntry } from '../types/database';

const FEEDBACK_TYPE_LABELS: Record<FeedbackEntry['feedback_type'], { label: string; tone: string }> = {
  approval: {
    label: 'Stage 2 Approval',
    tone: 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]',
  },
  revision_request: {
    label: 'Revision Request',
    tone: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
  },
  general_guidance: {
    label: 'Guidance / Clarification',
    tone: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  },
  weekly_note: {
    label: 'Weekly Note',
    tone: 'bg-sage-soft text-forest border-sage-mist',
  },
};

export function FeedbackPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { user, role } = useAuth();
  const [feedbackType, setFeedbackType] = useState<'general_guidance' | 'weekly_note'>('general_guidance');
  const [sessionId, setSessionId] = useState('');
  const [submissionId, setSubmissionId] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'professor' | 'student' | 'practicals'>('all');

  const profileById = useMemo(
    () => new Map(data.profiles.map((p) => [p.id, p])),
    [data.profiles]
  );

  const filteredFeedback = data.feedback.filter((fb) => {
    const author = profileById.get(fb.author_id);
    if (filterMode === 'professor') return author?.role_code === 'professor';
    if (filterMode === 'student') return author?.role_code === 'student';
    if (filterMode === 'practicals') return Boolean(fb.submission_id);
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !role) return;
    if (commentText.trim().length < 2) {
      setErrorMsg('Please write a message before posting.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      // RLS strictly enforces student can only insert feedback_type = 'general_guidance'
      const safeType: FeedbackEntry['feedback_type'] =
        role === 'professor' ? feedbackType : 'general_guidance';

      const { error } = await supabase.from('feedback').insert({
        author_id: user.id,
        feedback_type: safeType,
        session_id: sessionId || null,
        submission_id: submissionId || null,
        comment_text: commentText.trim(),
      });
      if (error) throw error;

      setCommentText('');
      setSessionId('');
      setSubmissionId('');
      setSuccessMsg(
        role === 'professor'
          ? 'Professor feedback recorded permanently in history.'
          : 'Clarification note sent to your professor.'
      );
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
            <MessageSquareText className="w-4 h-4" />
            Academic Dialogue &amp; Authorship Trail
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
            Professor Feedback &amp; Clarifications
          </h2>
          <p className="text-sm text-muted mt-1">
            Dedicated communication history between Professor (@g2r2) and Student (@yamini).
            All feedback and clarification entries are immutable to preserve authorship.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted" />
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
            className="academic-input px-3.5 py-2 rounded-xl text-xs font-medium"
          >
            <option value="all">All Messages ({data.feedback.length})</option>
            <option value="professor">Professor Feedback</option>
            <option value="student">Student Clarifications</option>
            <option value="practicals">Linked to Practicals</option>
          </select>
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="academic-card p-5 sm:p-6 rounded-3xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif-academic text-2xl font-bold text-forest flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-moss" />
            {role === 'professor'
              ? 'Write Feedback for Student'
              : 'Respond with a Clarification Note'}
          </h3>
          <span className="text-xs text-muted font-medium">
            Posting as {role === 'professor' ? '@g2r2 (Professor)' : '@yamini (Student)'}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-text)] text-xs">
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {role === 'professor' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Feedback Type
              </label>
              <select
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value as 'general_guidance' | 'weekly_note')}
                className="academic-input w-full px-3 py-2 rounded-xl text-xs"
              >
                <option value="general_guidance">General Academic Guidance</option>
                <option value="weekly_note">Weekly Progress Note</option>
              </select>
            </div>
          )}

          <div className={role === 'professor' ? '' : 'sm:col-span-2'}>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Related Session (Optional)
            </label>
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="academic-input w-full px-3 py-2 rounded-xl text-xs"
            >
              <option value="">General Programme / All Sessions</option>
              {data.sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Related Practical (Optional)
            </label>
            <select
              value={submissionId}
              onChange={(e) => setSubmissionId(e.target.value)}
              className="academic-input w-full px-3 py-2 rounded-xl text-xs"
            >
              <option value="">None / General</option>
              {data.submissions.map((sub) => {
                const act = data.activities.find((a) => a.id === sub.activity_id);
                return (
                  <option key={sub.id} value={sub.id}>
                    {act?.title ?? 'Practical'} (v{sub.current_version})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
            {role === 'professor' ? 'Feedback Message' : 'Clarification / Question for Professor'}
          </label>
          <textarea
            rows={3}
            required
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              role === 'professor'
                ? 'Provide constructive guidance, reading pointers, or encouragement...'
                : 'Ask a clarifying question or respond to professor feedback...'
            }
            className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {submitting
            ? 'Posting...'
            : role === 'professor'
              ? 'Post Professor Feedback'
              : 'Send Clarification Note'}
        </button>
      </form>

      {/* Preserved Feedback History */}
      <section className="space-y-3">
        <h3 className="font-serif-academic text-2xl font-bold text-forest">
          Feedback &amp; Clarification History ({filteredFeedback.length})
        </h3>

        {filteredFeedback.length === 0 ? (
          <div className="academic-card p-8 rounded-2xl text-center text-sm text-muted">
            No feedback or clarification messages match this filter yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFeedback.map((fb) => {
              const author = profileById.get(fb.author_id);
              const isProfAuthor = author?.role_code === 'professor';
              const linkedSession = data.sessions.find((s) => s.id === fb.session_id);
              const linkedSub = data.submissions.find((s) => s.id === fb.submission_id);
              const linkedAct = linkedSub
                ? data.activities.find((a) => a.id === linkedSub.activity_id)
                : null;
              const badge = FEEDBACK_TYPE_LABELS[fb.feedback_type];

              return (
                <article
                  key={fb.id}
                  className={`p-4 sm:p-5 rounded-2xl border shadow-2xs space-y-2 ${
                    isProfAuthor
                      ? 'bg-card border-sand'
                      : 'bg-sage-soft/50 border-sage-mist'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold border ${
                          isProfAuthor
                            ? 'bg-sand-soft text-forest border-sand'
                            : 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]'
                        }`}
                      >
                        {isProfAuthor ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : (
                          <UserCheck className="w-3 h-3" />
                        )}
                        {author?.full_name ?? (isProfAuthor ? 'Professor' : 'Student')} (
                        {getDisplayUsername(author)})
                      </span>
                      <span className={`px-2 py-0.5 rounded-full border font-medium ${badge.tone}`}>
                        {badge.label}
                      </span>
                    </div>
                    <span className="text-muted font-mono-code text-[11px]">
                      {new Date(fb.created_at).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                    {fb.comment_text}
                  </p>

                  {(linkedSession || linkedAct) && (
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-forest font-medium">
                      {linkedSession && <span>Session: {linkedSession.title}</span>}
                      {linkedAct && <span>• Practical: {linkedAct.title}</span>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
