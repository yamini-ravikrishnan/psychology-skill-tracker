import { useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import type { TrackerDataset } from '../hooks/useTrackerData';
import {
  PracticalStatusBadge,
  SessionStatusBadge,
} from '../components/ui/AcademicBadge';
import { LondonArchDivider } from '../components/illustrations/AcademicMotifs';

export function AnalyticsPage({ data }: { data: TrackerDataset }) {
  const analytics = useMemo(() => {
    const progMap = new Map(data.sessionProgress.map((p) => [p.session_id, p]));
    const subMap = new Map(data.submissions.map((s) => [s.activity_id, s]));

    const completedSessions = data.sessions.filter(
      (s) => progMap.get(s.id)?.status === 'completed'
    ).length;
    const inProgressSessions = data.sessions.filter(
      (s) => progMap.get(s.id)?.status === 'in_progress'
    ).length;

    const totalPracticals = data.activities.length;
    const submittedPracticals = data.submissions.filter((s) => s.status !== 'not_submitted').length;
    const fullyVerifiedPracticals = data.submissions.filter((s) => s.status === 'fully_verified').length;
    const pendingReviews = data.submissions.filter(
      (s) =>
        s.status === 'awaiting_professor_review' ||
        s.status === 'resubmitted' ||
        s.status === 'submitted'
    ).length;
    const revisionRequests = data.submissions.filter(
      (s) => s.status === 'revision_required'
    ).length;

    const totalLogMinutes = data.dailyLogs.reduce(
      (acc, l) => acc + l.practice_duration_minutes,
      0
    );
    const activeLogWeeks = new Set(
      data.dailyLogs.map((l) => {
        const d = new Date(l.log_date);
        const startOfYear = new Date(d.getFullYear(), 0, 1);
        const days = Math.floor((d.getTime() - startOfYear.getTime()) / 86400000);
        return `${d.getFullYear()}-W${Math.ceil((days + startOfYear.getDay() + 1) / 7)}`;
      })
    ).size;

    const capturedMemories = data.weeklyMemories.filter((m) => m.is_captured).length;

    return {
      progMap,
      subMap,
      completedSessions,
      inProgressSessions,
      totalPracticals,
      submittedPracticals,
      fullyVerifiedPracticals,
      pendingReviews,
      revisionRequests,
      totalLogMinutes,
      activeLogWeeks,
      capturedMemories,
    };
  }, [data]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4" />
          Academic Reports &amp; Accountability
        </p>
        <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
          Analytics, Progress &amp; Audit Trail
        </h2>
        <p className="text-sm text-muted mt-1">
          Clear distinction between student-marked learning progress, student-submitted practical
          work, and professor-verified practical work.
        </p>
      </div>

      {/* Academic Policy Notice: No Invented Grades */}
      <div className="p-4 rounded-2xl bg-sand-soft border border-sand flex items-start gap-3 text-xs text-ink">
        <AlertCircle className="w-4 h-4 text-forest shrink-0 mt-0.5" />
        <div>
          <strong className="text-forest">Academic Integrity Note:</strong> No numeric academic grades or GPA scores are
          calculated because the authoritative syllabus does not specify an official grading rubric.
          Progress is measured transparently across self-study, Stage 1 submissions, and Stage 2
          professor verification.
        </div>
      </div>

      {/* Three-Tier Comparison Cards with Coordinated Muted Green & Sand Progress Bars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="academic-card p-5 rounded-2xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-moss" />
            1. Student-Marked Learning
          </p>
          <p className="font-serif-academic text-3xl font-bold text-ink">
            {Math.round((analytics.completedSessions / 24) * 100)}%
          </p>
          <div className="h-2 w-full rounded-full bg-sage-soft overflow-hidden">
            <div
              className="h-full bg-moss rounded-full"
              style={{ width: `${Math.round((analytics.completedSessions / 24) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted">
            {analytics.completedSessions} completed • {analytics.inProgressSessions} in progress (of 24 sessions)
          </p>
        </div>

        <div className="academic-card p-5 rounded-2xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-warning-text)] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-moss" />
            2. Student-Submitted Practicals
          </p>
          <p className="font-serif-academic text-3xl font-bold text-ink">
            {analytics.submittedPracticals} / {analytics.totalPracticals}
          </p>
          <div className="h-2 w-full rounded-full bg-sand-soft overflow-hidden">
            <div
              className="h-full bg-sand rounded-full"
              style={{
                width: `${
                  analytics.totalPracticals
                    ? Math.round((analytics.submittedPracticals / analytics.totalPracticals) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="text-xs text-muted">
            {analytics.pendingReviews} awaiting review • {analytics.revisionRequests} revision requested
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-moss" />
            3. Professor-Verified Practicals
          </p>
          <p className="font-serif-academic text-3xl font-bold text-forest">
            {analytics.fullyVerifiedPracticals} / {analytics.totalPracticals}
          </p>
          <div className="h-2 w-full rounded-full bg-card overflow-hidden">
            <div
              className="h-full bg-forest rounded-full"
              style={{
                width: `${
                  analytics.totalPracticals
                    ? Math.round((analytics.fullyVerifiedPracticals / analytics.totalPracticals) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="text-xs text-forest">
            {analytics.totalPracticals
              ? Math.round((analytics.fullyVerifiedPracticals / analytics.totalPracticals) * 100)
              : 0}
            % officially double-verified
          </p>
        </div>
      </section>

      {/* Log Activity & Weekly Consistency */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="academic-card p-5 rounded-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Learning-Log Activity
          </p>
          <p className="font-serif-academic text-2xl font-bold text-forest mt-1">
            {data.dailyLogs.length} entries
          </p>
          <p className="text-xs text-muted mt-0.5">
            {Math.round((analytics.totalLogMinutes / 60) * 10) / 10} total study hours logged
          </p>
        </div>

        <div className="academic-card p-5 rounded-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Weekly Consistency
          </p>
          <p className="font-serif-academic text-2xl font-bold text-forest mt-1">
            {analytics.activeLogWeeks} active study weeks
          </p>
          <p className="text-xs text-muted mt-0.5">
            {analytics.capturedMemories}/12 weekly memory pages captured
          </p>
        </div>

        <div className="academic-card p-5 rounded-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Achievement History
          </p>
          <p className="font-serif-academic text-2xl font-bold text-forest mt-1">
            {data.achievements.length} badges earned
          </p>
          <p className="text-xs text-muted mt-0.5">
            Unlocked from verified milestones
          </p>
        </div>
      </section>

      {/* Foundation-Wise & Week-Wise Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="academic-card p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-academic text-2xl font-bold text-forest">
              Foundation-Wise Progress
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-moss inline-block" /> Self-marked
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-sand inline-block" /> Verified
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {data.foundations.map((f) => {
              const fSessions = data.sessions.filter((s) => s.foundation_id === f.id);
              const fDone = fSessions.filter(
                (s) => analytics.progMap.get(s.id)?.status === 'completed'
              ).length;
              const fActs = data.activities.filter((a) =>
                fSessions.some((s) => s.id === a.session_id)
              );
              const fSub = fActs.filter((a) => {
                const st = analytics.subMap.get(a.id)?.status;
                return st && st !== 'not_submitted';
              }).length;
              const fVer = fActs.filter(
                (a) => analytics.subMap.get(a.id)?.status === 'fully_verified'
              ).length;
              const selfPct = fSessions.length ? Math.round((fDone / fSessions.length) * 100) : 0;
              const verPct = fActs.length ? Math.round((fVer / fActs.length) * 100) : 0;

              return (
                <div key={f.id} className="p-4 rounded-xl bg-ivory-muted border border-line space-y-2">
                  <p className="text-sm font-semibold text-forest">{f.title}</p>
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-sage-soft overflow-hidden">
                      <div className="h-full bg-moss rounded-full" style={{ width: `${selfPct}%` }} />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-sand-soft overflow-hidden">
                      <div className="h-full bg-sand rounded-full" style={{ width: `${verPct}%` }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted">
                    <span>Self-marked: {fDone}/{fSessions.length}</span>
                    <span>Submitted: {fSub}/{fActs.length}</span>
                    <span className="text-forest font-semibold">Verified: {fVer}/{fActs.length}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="academic-card p-6 rounded-2xl space-y-4">
          <h3 className="font-serif-academic text-2xl font-bold text-forest flex items-center gap-2">
            <Calendar className="w-5 h-5 text-moss" />
            Week-Wise Progress (Weeks 1–12)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-2">Week</th>
                  <th className="py-2 px-2">Sessions</th>
                  <th className="py-2 px-2">Verified</th>
                  <th className="py-2 pl-2">Memory</th>
                </tr>
              </thead>
              <tbody>
                {data.weeks.map((w) => {
                  const wSessions = data.sessions.filter((s) => s.week_id === w.id);
                  const wDone = wSessions.filter(
                    (s) => analytics.progMap.get(s.id)?.status === 'completed'
                  ).length;
                  const wActs = data.activities.filter((a) =>
                    wSessions.some((s) => s.id === a.session_id)
                  );
                  const wVer = wActs.filter(
                    (a) => analytics.subMap.get(a.id)?.status === 'fully_verified'
                  ).length;
                  const mem = data.weeklyMemories.find((m) => m.week_id === w.id);
                  return (
                    <tr key={w.id} className="border-b border-line">
                      <td className="py-2 pr-2 font-medium text-ink">{w.title}</td>
                      <td className="py-2 px-2 text-muted">{wDone}/{wSessions.length}</td>
                      <td className="py-2 px-2 text-forest font-semibold">{wVer}/{wActs.length}</td>
                      <td className="py-2 pl-2 text-muted">{mem?.is_captured ? 'Captured ✓' : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Session-Wise Completion Table */}
      <section className="academic-card p-6 rounded-2xl space-y-4">
        <h3 className="font-serif-academic text-2xl font-bold text-forest">
          Session-Wise Completion (24 Sessions)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2.5 pr-3">Session</th>
                <th className="py-2.5 px-3">Student Progress</th>
                <th className="py-2.5 pl-3">Practical Verification Status</th>
              </tr>
            </thead>
            <tbody>
              {data.sessions.map((s) => {
                const sp = analytics.progMap.get(s.id);
                const act = data.activities.find((a) => a.session_id === s.id);
                const sub = act ? analytics.subMap.get(act.id) : undefined;
                return (
                  <tr key={s.id} className="border-b border-line">
                    <td className="py-2.5 pr-3 font-medium text-ink">{s.title}</td>
                    <td className="py-2.5 px-3">
                      <SessionStatusBadge status={sp?.status ?? 'not_started'} />
                    </td>
                    <td className="py-2.5 pl-3">
                      <PracticalStatusBadge status={sub?.status ?? 'not_submitted'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Achievement History */}
      {data.achievements.length > 0 && (
        <section className="academic-card p-6 rounded-2xl space-y-3">
          <h3 className="font-serif-academic text-2xl font-bold text-forest flex items-center gap-2">
            <Award className="w-5 h-5 text-moss" />
            Achievement History
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.achievements.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl bg-sand-soft/65 border border-sand text-xs">
                <p className="font-semibold text-forest">{a.title}</p>
                <p className="text-muted mt-0.5">{a.description}</p>
                <p className="text-[11px] text-moss font-medium mt-1">
                  Earned {new Date(a.earned_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <LondonArchDivider label="Server-Authored Audit Trail" />

      {/* Audit Events Log */}
      <section className="academic-card p-6 rounded-2xl space-y-3">
        <h3 className="font-serif-academic text-2xl font-bold text-forest">
          Tamper-Evident Audit Events
        </h3>
        {data.auditEvents.length === 0 ? (
          <p className="text-xs text-muted">No audit events recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.auditEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-ivory-muted border border-line flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-sage-soft text-forest font-medium mr-2">
                    {ev.actor_role ?? 'system'}
                  </span>
                  <span className="text-ink font-medium">{ev.summary}</span>
                </div>
                <span className="text-muted font-mono-code text-[11px]">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
