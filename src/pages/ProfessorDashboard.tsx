import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  MessageSquareText,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { TrackerDataset } from '../hooks/useTrackerData';
import { getDisplayUsername } from '../lib/authIdentity';
import {
  LondonArchDivider,
  VintageBookStackSVG,
} from '../components/illustrations/AcademicMotifs';
import { PracticalStatusBadge } from '../components/ui/AcademicBadge';

export function ProfessorDashboard({ data }: { data: TrackerDataset }) {
  const summary = useMemo(() => {
    const progressMap = new Map(data.sessionProgress.map((p) => [p.session_id, p]));
    const completedSessions = data.sessions.filter(
      (s) => progressMap.get(s.id)?.status === 'completed'
    ).length;

    const submissionByActivity = new Map(data.submissions.map((s) => [s.activity_id, s]));

    const verificationQueue = data.submissions.filter(
      (s) =>
        s.status === 'awaiting_professor_review' ||
        s.status === 'resubmitted' ||
        s.status === 'submitted'
    );
    const revisionRequests = data.submissions.filter((s) => s.status === 'revision_required');
    const approvedSubmissions = data.submissions.filter((s) => s.status === 'fully_verified');
    const pendingActivitiesCount = data.activities.length - data.submissions.filter((s) => s.status !== 'not_submitted').length;

    const capturedMemories = data.weeklyMemories.filter((m) => m.is_captured);
    const reviewByWeek = new Map(data.weeklyReviews.map((r) => [r.week_id, r]));

    const proposedAwaiting = data.activities.filter(
      (a) => a.approval_status === 'awaiting_professor_approval'
    ).length;

    return {
      progressMap,
      completedSessions,
      submissionByActivity,
      verificationQueue,
      revisionRequests,
      approvedSubmissions,
      pendingActivitiesCount,
      capturedMemories,
      reviewByWeek,
      proposedAwaiting,
    };
  }, [data]);

  const profFeedback = data.feedback.filter(
    (f) => f.author_id === data.professorProfile?.id
  );

  const renderSubmissionRow = (subId: string) => {
    const sub = data.submissions.find((s) => s.id === subId);
    if (!sub) return null;
    const act = data.activities.find((a) => a.id === sub.activity_id);
    const sess = data.sessions.find((s) => s.id === act?.session_id);
    return (
      <Link
        key={sub.id}
        to={`/practicals?activity=${act?.id ?? ''}`}
        className="block p-3.5 rounded-xl bg-[#1E1713] border border-[#42342B] hover:border-[#87A88D] transition"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F5EFE4] truncate">{act?.title}</p>
            <p className="text-xs text-[#D5C9B4] truncate">
              {sess?.title} • Version v{sub.current_version}
            </p>
          </div>
          <PracticalStatusBadge status={sub.status} />
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-8">
      {/* Professor Welcome & Student Overview */}
      <section className="rounded-3xl bg-[#241C17] border border-[#42342B] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E1713] border border-[#42342B] text-xs font-medium text-[#87A88D]">
              <Eye className="w-3.5 h-3.5" />
              <span>Read-Only Student Records • Stage 2 Verification Authority</span>
            </div>
            <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4]">
              Professor Review Console
            </h2>
            <p className="text-sm text-[#D5C9B4] leading-relaxed">
              Reviewing <strong>{data.studentProfile?.full_name ?? 'Student'}</strong> (
              {data.studentProfile ? getDisplayUsername(data.studentProfile) : '@yamini'}). You can inspect evidence,
              approve proposed activities, conduct Stage 2 verification, and acknowledge weekly
              memories without altering original student records.
            </p>
          </div>
          <VintageBookStackSVG className="w-16 h-16 shrink-0" />
        </div>

        {summary.proposedAwaiting > 0 && (
          <div className="mt-5 p-4 rounded-2xl bg-[#332717] border border-[#C9A45C]/60 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#F5EFE4]">
              <strong>{summary.proposedAwaiting} proposed practical activities</strong> across the 24
              sessions are currently awaiting your professor approval.
            </div>
            <Link
              to="/practicals"
              className="px-3.5 py-2 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-xs font-medium hover:bg-[#274437]"
            >
              Review Proposed Activities
            </Link>
          </div>
        )}
      </section>

      {/* Overall Progress */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#1E1713] border border-[#42342B]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-2">
            <span>Student Overview</span>
            <UserCheck className="w-4 h-4 text-[#87A88D]" />
          </div>
          <p className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            {data.studentProfile?.full_name ?? 'Yamini'}
          </p>
          <p className="text-xs text-[#D5C9B4] mt-1">
            {data.dailyLogs.length} daily logs • {summary.completedSessions}/24 sessions self-marked
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#362815]/80 border border-[#C9A45C]/60">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#F0D390] mb-2">
            <span>Verification Queue</span>
            <Clock className="w-4 h-4 text-[#C9A45C]" />
          </div>
          <p className="font-serif-academic text-3xl font-bold text-[#F5EFE4]">
            {summary.verificationQueue.length}
          </p>
          <p className="text-xs text-[#D5C9B4] mt-1">
            {summary.pendingActivitiesCount} activities not yet submitted
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#3F1F22]/80 border border-[#D49A9A]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#F6C8CA] mb-2">
            <span>Revision Requests</span>
            <AlertTriangle className="w-4 h-4 text-[#D49A9A]" />
          </div>
          <p className="font-serif-academic text-3xl font-bold text-[#F6C8CA]">
            {summary.revisionRequests.length}
          </p>
          <p className="text-xs text-[#D5C9B4] mt-1">Awaiting student resubmission</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#163826]/75 border border-[#87A88D]/60">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#BFE6CB] mb-2">
            <span>Approved (Fully Verified)</span>
            <ShieldCheck className="w-4 h-4 text-[#87A88D]" />
          </div>
          <p className="font-serif-academic text-3xl font-bold text-[#BFE6CB]">
            {summary.approvedSubmissions.length}{' '}
            <span className="text-lg font-normal text-[#D5C9B4]">/ {data.activities.length}</span>
          </p>
          <p className="text-xs text-[#D5C9B4] mt-1">Double-verification completed</p>
        </div>
      </section>

      {/* Verification Queue, Revision Requests, Approved Submissions */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#C9A45C]" />
              Practical Verification Queue
            </h3>
            <Link to="/practicals" className="text-xs font-medium text-[#87A88D] hover:underline">
              Open queue →
            </Link>
          </div>
          {summary.verificationQueue.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">No practical submissions awaiting review.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.verificationQueue.map((s) => renderSubmissionRow(s.id))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#D49A9A]" />
            Revision Requests ({summary.revisionRequests.length})
          </h3>
          {summary.revisionRequests.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">No open revision requests.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.revisionRequests.map((s) => renderSubmissionRow(s.id))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#87A88D]" />
            Approved Submissions ({summary.approvedSubmissions.length})
          </h3>
          {summary.approvedSubmissions.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">No fully verified practicals yet.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.approvedSubmissions.slice(0, 6).map((s) => renderSubmissionRow(s.id))}
            </div>
          )}
        </div>
      </section>

      <LondonArchDivider label="Curriculum & Weekly Reviews" />

      {/* Foundation-wise & Week-wise Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#87A88D]" />
            Foundation-Wise Progress
          </h3>
          {data.foundations.map((f) => {
            const fSessions = data.sessions.filter((s) => s.foundation_id === f.id);
            const fSelfDone = fSessions.filter(
              (s) => summary.progressMap.get(s.id)?.status === 'completed'
            ).length;
            const fActs = data.activities.filter((a) =>
              fSessions.some((s) => s.id === a.session_id)
            );
            const fVerified = fActs.filter(
              (a) => summary.submissionByActivity.get(a.id)?.status === 'fully_verified'
            ).length;
            return (
              <div key={f.id} className="p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B]">
                <p className="text-sm font-semibold text-[#F5EFE4]">{f.title}</p>
                <div className="flex flex-wrap gap-4 mt-1.5 text-xs text-[#D5C9B4]">
                  <span>Student-marked sessions: {fSelfDone}/{fSessions.length}</span>
                  <span className="text-[#BFE6CB] font-medium">
                    Professor-verified practicals: {fVerified}/{fActs.length}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            Week-Wise Progress (12 Weeks)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.weeks.map((w) => {
              const wSessions = data.sessions.filter((s) => s.week_id === w.id);
              const wDone = wSessions.filter(
                (s) => summary.progressMap.get(s.id)?.status === 'completed'
              ).length;
              const rev = summary.reviewByWeek.get(w.id);
              return (
                <Link
                  key={w.id}
                  to={`/memories?week=${w.week_number}`}
                  className="p-3 rounded-xl bg-[#241C17]/80 border border-[#42342B] hover:border-[#87A88D]"
                >
                  <p className="text-xs font-semibold text-[#F5EFE4] truncate">{w.title}</p>
                  <p className="text-[11px] text-[#D5C9B4] mt-1">
                    Sessions: {wDone}/{wSessions.length} •{' '}
                    {rev?.status === 'acknowledged' ? 'Weekly Reviewed ✓' : 'Awaiting Review'}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weekly Completion Reviews & Feedback History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#D49A9A]" />
              Weekly Completion Reviews
            </h3>
            <Link to="/memories" className="text-xs font-medium text-[#87A88D] hover:underline">
              Open gallery →
            </Link>
          </div>
          {summary.capturedMemories.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">
              No weekly memory pages captured by the student yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.capturedMemories.map((mem) => {
                const week = data.weeks.find((w) => w.id === mem.week_id);
                const rev = summary.reviewByWeek.get(mem.week_id);
                return (
                  <Link
                    key={mem.id}
                    to={`/memories?week=${week?.week_number ?? 1}`}
                    className="block p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] hover:border-[#D49A9A]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5EFE4]">{week?.title}</span>
                      <span className="text-xs font-medium text-[#87A88D]">
                        {rev?.status === 'acknowledged' ? 'Acknowledged ✓' : 'Pending Review'}
                      </span>
                    </div>
                    <p className="text-xs text-[#D5C9B4] mt-1 line-clamp-2">
                      {mem.proud_moment || mem.something_learned}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <MessageSquareText className="w-5 h-5 text-[#87A88D]" />
              Feedback History
            </h3>
            <Link to="/feedback" className="text-xs font-medium text-[#87A88D] hover:underline">
              Write feedback →
            </Link>
          </div>
          {profFeedback.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">No feedback entries recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {profFeedback.slice(0, 6).map((fb) => (
                <div key={fb.id} className="p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B]">
                  <div className="flex items-center justify-between text-xs text-[#D5C9B4] mb-1">
                    <span className="uppercase tracking-wider font-semibold text-[#87A88D]">
                      {fb.feedback_type.replace(/_/g, ' ')}
                    </span>
                    <span>{new Date(fb.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-[#F5EFE4]">{fb.comment_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
