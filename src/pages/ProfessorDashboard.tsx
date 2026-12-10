import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileWarning,
  MessageSquareText,
  ShieldCheck,
} from 'lucide-react';
import type { TrackerDataset } from '../hooks/useTrackerData';
import { getDisplayUsername } from '../lib/authIdentity';
import { PracticalStatusBadge } from '../components/ui/AcademicBadge';

export function ProfessorDashboard({ data }: { data: TrackerDataset }) {
  const student = data.studentProfile;

  const activityById = useMemo(
    () => new Map(data.activities.map((a) => [a.id, a])),
    [data.activities]
  );
  const sessionById = useMemo(
    () => new Map(data.sessions.map((s) => [s.id, s])),
    [data.sessions]
  );
  const weekById = useMemo(
    () => new Map(data.weeks.map((w) => [w.id, w])),
    [data.weeks]
  );
  const progressBySession = useMemo(
    () => new Map(data.sessionProgress.map((sp) => [sp.session_id, sp])),
    [data.sessionProgress]
  );

  const completedSessions = data.sessionProgress.filter((s) => s.status === 'completed').length;
  const totalSessions = data.sessions.length || 24;
  const understoodTopics = data.topicProgress.filter((t) => t.is_understood).length;
  const totalTopics = data.topics.length || 180;
  const totalLogHours =
    Math.round((data.dailyLogs.reduce((acc, l) => acc + l.practice_duration_minutes, 0) / 60) * 10) /
    10;

  const queueSubmissions = useMemo(
    () =>
      data.submissions.filter(
        (s) =>
          s.status === 'awaiting_professor_review' ||
          s.status === 'resubmitted' ||
          s.status === 'submitted'
      ),
    [data.submissions]
  );
  const revisionSubmissions = useMemo(
    () => data.submissions.filter((s) => s.status === 'revision_required'),
    [data.submissions]
  );
  const verifiedSubmissions = useMemo(
    () => data.submissions.filter((s) => s.status === 'fully_verified'),
    [data.submissions]
  );

  const actionableSubmissions = useMemo(
    () => [...queueSubmissions, ...revisionSubmissions].slice(0, 6),
    [queueSubmissions, revisionSubmissions]
  );

  const pendingProposals = useMemo(
    () => data.activities.filter((a) => a.approval_status === 'awaiting_professor_approval'),
    [data.activities]
  );

  const reviewByMemoryId = useMemo(
    () => new Map(data.weeklyReviews.map((r) => [r.weekly_memory_id, r])),
    [data.weeklyReviews]
  );
  const capturedMemories = useMemo(
    () => data.weeklyMemories.filter((m) => m.is_captured),
    [data.weeklyMemories]
  );
  const pendingWeeklyMemories = useMemo(
    () =>
      capturedMemories
        .filter((m) => {
          const rev = reviewByMemoryId.get(m.id);
          return !rev || rev.status !== 'acknowledged';
        })
        .slice(0, 3),
    [capturedMemories, reviewByMemoryId]
  );
  const acknowledgedWeeksCount = useMemo(
    () => data.weeklyReviews.filter((r) => r.status === 'acknowledged').length,
    [data.weeklyReviews]
  );

  const recentFeedback = useMemo(() => data.feedback.slice(0, 3), [data.feedback]);

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <section className="academic-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-moss font-semibold">
            Read-Only Supervision &amp; Stage 2 Verification
          </p>
          <h1 className="font-serif-academic text-2xl sm:text-3xl font-bold text-forest mt-0.5">
            Professor Review Console
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Reviewing <strong className="text-ink">{student?.full_name ?? 'Student'}</strong>{' '}
            ({getDisplayUsername(student)}) · Original student records remain read-only.
          </p>
        </div>

        <Link
          to="/practicals?status=queue"
          className="btn-moss inline-flex items-center justify-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl text-sm font-semibold transition shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
          Open Review Queue ({queueSubmissions.length})
        </Link>
      </section>

      {pendingProposals.length > 0 && (
        <div className="rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--status-warning-text)]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              <strong>{pendingProposals.length}</strong> proposed practical activities await professor approval.
            </span>
          </div>
          <Link
            to="/practicals?status=all"
            className="font-semibold text-forest hover:text-moss shrink-0"
          >
            Inspect Activities →
          </Link>
        </div>
      )}

      {/* 4 Clickable Action KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          to="/practicals?status=queue"
          className="academic-card rounded-2xl hover:border-moss p-4 transition"
        >
          <div className="flex items-center justify-between text-xs text-[var(--status-warning-text)] mb-1">
            <span className="font-semibold">Awaiting Review</span>
            <Clock className="w-4 h-4 text-moss" />
          </div>
          <p className="font-serif-academic text-2xl font-bold text-ink">
            {queueSubmissions.length}
          </p>
          <p className="text-[11px] text-muted mt-0.5">Filter verification queue →</p>
        </Link>

        <Link
          to="/practicals?status=revision_required"
          className="academic-card rounded-2xl hover:border-[var(--status-danger-border)] p-4 transition"
        >
          <div className="flex items-center justify-between text-xs text-[var(--status-danger-text)] mb-1">
            <span className="font-semibold">Revision Required</span>
            <FileWarning className="w-4 h-4 text-[var(--status-danger-text)]" />
          </div>
          <p className="font-serif-academic text-2xl font-bold text-ink">
            {revisionSubmissions.length}
          </p>
          <p className="text-[11px] text-muted mt-0.5">Pending student update →</p>
        </Link>

        <Link
          to="/practicals?status=fully_verified"
          className="academic-card rounded-2xl hover:border-moss p-4 transition"
        >
          <div className="flex items-center justify-between text-xs text-forest mb-1">
            <span className="font-semibold">Fully Verified</span>
            <CheckCircle2 className="w-4 h-4 text-moss" />
          </div>
          <p className="font-serif-academic text-2xl font-bold text-ink">
            {verifiedSubmissions.length}/{data.activities.length}
          </p>
          <p className="text-[11px] text-muted mt-0.5">View approved records →</p>
        </Link>

        <Link
          to="/memories"
          className="academic-card rounded-2xl hover:border-moss p-4 transition"
        >
          <div className="flex items-center justify-between text-xs text-forest mb-1">
            <span className="font-semibold">Weekly Reviews</span>
            <Camera className="w-4 h-4 text-moss" />
          </div>
          <p className="font-serif-academic text-2xl font-bold text-ink">
            {acknowledgedWeeksCount}/{capturedMemories.length}
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            {pendingWeeklyMemories.length} captured pending ack →
          </p>
        </Link>
      </section>

      {/* Main 2-Column Action Area */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Practical Verification & Revision Queue */}
        <div className="academic-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-academic text-xl font-bold text-forest flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-moss" />
              Practical Verification Queue
            </h2>
            <Link
              to="/practicals?status=all"
              className="text-xs font-semibold text-forest hover:text-moss"
            >
              All Practicals →
            </Link>
          </div>

          {actionableSubmissions.length > 0 ? (
            <div className="space-y-2.5">
              {actionableSubmissions.map((sub) => {
                const activity = activityById.get(sub.activity_id);
                const session = activity ? sessionById.get(activity.session_id) : undefined;
                return (
                  <Link
                    key={sub.id}
                    to={`/practicals?activity=${sub.activity_id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl bg-ivory-muted border border-line hover:border-moss transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {activity?.title ?? 'Practical Activity'}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {session ? `Session ${session.session_number}` : 'Practical'} · v{sub.current_version}
                        {sub.latest_submitted_at
                          ? ` · Submitted ${new Date(sub.latest_submitted_at).toLocaleDateString()}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PracticalStatusBadge status={sub.status} />
                      <ArrowRight className="w-4 h-4 text-moss" />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-sm text-[var(--status-success-text)] flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                No practical submissions are currently awaiting review or revision.
              </span>
            </div>
          )}
        </div>

        {/* Right: Weekly Memory Reviews & Recent Feedback */}
        <div className="academic-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-academic text-xl font-bold text-forest flex items-center gap-2">
              <Camera className="w-5 h-5 text-moss" />
              Weekly Captures &amp; Feedback
            </h2>
            <Link
              to="/memories"
              className="text-xs font-semibold text-forest hover:text-moss"
            >
              Weekly Gallery →
            </Link>
          </div>

          {pendingWeeklyMemories.length > 0 ? (
            <div className="space-y-2">
              {pendingWeeklyMemories.map((mem) => {
                const wk = weekById.get(mem.week_id);
                return (
                  <Link
                    key={mem.id}
                    to={`/memories?week=${wk?.week_number ?? 1}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-ivory-muted border border-line hover:border-moss transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        Week {wk?.week_number ?? '—'}: {wk?.title ?? 'Weekly Memory'}
                      </p>
                      <p className="text-xs text-muted truncate mt-0.5">
                        {mem.something_learned || mem.achievement_description || 'Captured weekly reflection awaiting acknowledgement'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-forest shrink-0">
                      Review →
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-ivory-muted border border-line text-xs text-muted">
              {capturedMemories.length > 0
                ? 'All captured weekly memories have been acknowledged.'
                : 'No weekly captures have been submitted by the student yet.'}
            </div>
          )}

          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-moss" />
                Recent Feedback Thread
              </span>
              <Link to="/feedback" className="text-xs font-semibold text-forest hover:text-moss">
                Write Feedback →
              </Link>
            </div>
            {recentFeedback.length > 0 ? (
              recentFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="p-2.5 rounded-xl bg-ivory-muted border border-line text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-forest">
                    <span className="capitalize font-semibold">
                      {fb.feedback_type.replace('_', ' ')}
                    </span>
                    <span className="text-muted">
                      {new Date(fb.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-ink line-clamp-2">{fb.comment_text}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted">
                No feedback entries posted yet.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Compact Student Progress Snapshot across 6 Foundations */}
      <section className="academic-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-academic text-xl font-bold text-forest">
              Student Progress Snapshot
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Self-marked sessions: <strong className="text-ink">{completedSessions}/{totalSessions}</strong> · Topics understood:{' '}
              <strong className="text-ink">{understoodTopics}/{totalTopics}</strong> · Logs:{' '}
              <strong className="text-ink">{data.dailyLogs.length}</strong> ({totalLogHours} hrs)
            </p>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-moss shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Full Analytics &amp; Audit →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {data.foundations.map((f) => {
            const fSessions = data.sessions.filter((s) => s.foundation_id === f.id);
            const fDone = fSessions.filter(
              (s) => progressBySession.get(s.id)?.status === 'completed'
            ).length;
            const pct = fSessions.length > 0 ? Math.round((fDone / fSessions.length) * 100) : 0;

            return (
              <Link
                key={f.id}
                to={`/syllabus?foundation=${f.foundation_number}`}
                className="p-3.5 rounded-xl bg-ivory-muted border border-line hover:border-moss transition space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-forest">
                    Foundation {f.foundation_number}
                  </span>
                  <span className="text-muted">
                    {fDone}/{fSessions.length} sessions
                  </span>
                </div>
                <p className="font-serif-academic text-base font-bold text-ink line-clamp-1">
                  {f.title}
                </p>
                <div className="h-2 w-full rounded-full bg-sage-soft overflow-hidden">
                  <div
                    className="h-full bg-moss rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
