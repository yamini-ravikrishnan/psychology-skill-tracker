import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ListTodo,
  MessageSquareText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { TrackerDataset } from '../hooks/useTrackerData';
import { calculateScholarLevel } from '../lib/levels';
import { categorizeTasks } from '../lib/tasks';
import { PracticalStatusBadge } from '../components/ui/AcademicBadge';

export function StudentDashboard({ data }: { data: TrackerDataset }) {
  const { profile } = useAuth();

  const quotes = data.boostQuotes;
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const activeQuote =
    quotes.length > 0 ? quotes[(dayIndex + quoteOffset) % quotes.length] : null;

  const progressBySession = useMemo(
    () => new Map(data.sessionProgress.map((sp) => [sp.session_id, sp])),
    [data.sessionProgress]
  );
  const submissionByActivity = useMemo(
    () => new Map(data.submissions.map((s) => [s.activity_id, s])),
    [data.submissions]
  );
  const weekById = useMemo(
    () => new Map(data.weeks.map((w) => [w.id, w])),
    [data.weeks]
  );

  const completedSessions = data.sessionProgress.filter((s) => s.status === 'completed').length;
  const totalSessions = data.sessions.length || 24;
  const sessionPct = Math.round((completedSessions / totalSessions) * 100);

  const understoodTopics = data.topicProgress.filter((t) => t.is_understood).length;
  const totalTopics = data.topics.length || 180;

  const totalPracticals = data.activities.length;
  const submittedPracticals = data.submissions.filter((s) => s.status !== 'not_submitted').length;
  const verifiedPracticals = data.submissions.filter((s) => s.status === 'fully_verified').length;
  const revisionPracticals = data.submissions.filter((s) => s.status === 'revision_required').length;
  const practicalPct =
    totalPracticals > 0 ? Math.round((verifiedPracticals / totalPracticals) * 100) : 0;

  const capturedWeeks = data.weeklyMemories.filter((m) => m.is_captured).length;
  const totalLogMinutes = data.dailyLogs.reduce((acc, l) => acc + l.practice_duration_minutes, 0);

  const scholarLevel = calculateScholarLevel({
    completedSessions,
    verifiedPracticals,
    submittedPracticals,
    capturedMemories: capturedWeeks,
    dailyLogsCount: data.dailyLogs.length,
  });

  const { overdue: overdueTasks, upcoming: upcomingTasks } = useMemo(
    () => categorizeTasks(data.customTasks),
    [data.customTasks]
  );
  const priorityTasks = useMemo(
    () => [...overdueTasks, ...upcomingTasks].slice(0, 4),
    [overdueTasks, upcomingTasks]
  );

  const nextSession = useMemo(
    () =>
      data.sessions.find((s) => progressBySession.get(s.id)?.status === 'in_progress') ??
      data.sessions.find((s) => {
        const st = progressBySession.get(s.id)?.status;
        return !st || st === 'not_started';
      }) ??
      null,
    [data.sessions, progressBySession]
  );

  const priorityPracticals = useMemo(() => {
    const score = (activityId: string) => {
      const st = submissionByActivity.get(activityId)?.status ?? 'not_submitted';
      if (st === 'revision_required') return 0;
      if (st === 'not_submitted') return 1;
      if (st === 'awaiting_professor_review' || st === 'resubmitted' || st === 'submitted') return 2;
      return 3;
    };
    return data.activities
      .filter((act) => (submissionByActivity.get(act.id)?.status ?? 'not_submitted') !== 'fully_verified')
      .sort((a, b) => score(a.id) - score(b.id))
      .slice(0, 3);
  }, [data.activities, submissionByActivity]);

  const professorFeedback = useMemo(() => {
    const profId = data.professorProfile?.id;
    return data.feedback
      .filter((f) => !profId || f.author_id === profId)
      .slice(0, 2);
  }, [data.feedback, data.professorProfile?.id]);

  return (
    <div className="space-y-6">
      {/* Compact Welcome + Today's Little Boost */}
      <section className="academic-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-moss font-semibold">
              Student Academic Workspace
            </p>
            <h1 className="font-serif-academic text-2xl sm:text-3xl font-bold text-forest mt-0.5">
              Welcome back, {profile?.full_name || 'Scholar'}
            </h1>
          </div>

          <Link
            to="/conservatory"
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-sage-soft border border-sage-mist hover:border-moss transition"
          >
            <Award className="w-4 h-4 text-forest shrink-0" />
            <span className="text-xs font-semibold text-forest">
              Lv.{scholarLevel.level} • {scholarLevel.title}
            </span>
          </Link>
        </div>

        {activeQuote && (
          <div className="flex items-start sm:items-center justify-between gap-3 pt-3 border-t border-line">
            <div className="flex items-start gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-moss shrink-0 mt-0.5 sm:mt-0" />
              <p className="text-sm text-ink italic leading-relaxed">
                &ldquo;{activeQuote.quote_text}&rdquo;
                <span className="not-italic text-xs text-muted ml-2">
                  — {activeQuote.attribution}
                </span>
              </p>
            </div>
            {quotes.length > 1 && (
              <button
                type="button"
                onClick={() => setQuoteOffset((v) => v + 1)}
                className="p-1.5 rounded-lg text-muted hover:text-forest hover:bg-sage-soft transition shrink-0"
                title="Show another quote"
                aria-label="Show another motivational quote"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* 3 High-Signal Progress Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="academic-card rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold uppercase tracking-wider text-forest">
                Self-Marked Syllabus
              </span>
              <BookOpen className="w-4 h-4 text-moss" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif-academic text-2xl font-bold text-ink">
                {completedSessions}/{totalSessions}
              </span>
              <span className="text-xs text-muted">sessions ({sessionPct}%)</span>
            </div>
            <p className="text-xs text-muted mt-1">
              {understoodTopics}/{totalTopics} topics marked understood
            </p>
          </div>
          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-sage-soft overflow-hidden">
              <div
                className="h-full bg-moss rounded-full transition-all"
                style={{ width: `${sessionPct}%` }}
              />
            </div>
            <Link
              to="/syllabus"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-moss"
            >
              Open 6 Foundations &amp; 24 Sessions
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="academic-card rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold uppercase tracking-wider text-forest">
                Professor-Verified Practicals
              </span>
              <ClipboardCheck className="w-4 h-4 text-moss" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif-academic text-2xl font-bold text-ink">
                {verifiedPracticals}/{totalPracticals}
              </span>
              <span className="text-xs text-muted">verified ({practicalPct}%)</span>
            </div>
            <p className="text-xs text-muted mt-1">
              {submittedPracticals} Stage-1 submitted
              {revisionPracticals > 0 ? ` · ${revisionPracticals} revision needed` : ''}
            </p>
          </div>
          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-sage-soft overflow-hidden">
              <div
                className="h-full bg-moss rounded-full transition-all"
                style={{ width: `${practicalPct}%` }}
              />
            </div>
            <Link
              to="/practicals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-moss"
            >
              Manage Practical Verification
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="academic-card rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold uppercase tracking-wider text-forest">
                Study Rhythm &amp; Tasks
              </span>
              <Clock className="w-4 h-4 text-moss" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif-academic text-2xl font-bold text-ink">
                {Math.round((totalLogMinutes / 60) * 10) / 10} hrs
              </span>
              <span className="text-xs text-muted">across {data.dailyLogs.length} logs</span>
            </div>
            <p className="text-xs text-muted mt-1">
              {capturedWeeks}/12 weekly memories · {overdueTasks.length + upcomingTasks.length} open tasks
            </p>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-line text-xs font-semibold">
            <Link to="/logs" className="text-forest hover:text-moss">
              + Daily Log
            </Link>
            <Link to="/memories" className="text-forest hover:text-moss">
              Weekly Capture
            </Link>
          </div>
        </div>
      </section>

      {/* Priority Workspace: Focus Today + Pending Practicals & Feedback */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Column: Next Session Target & Active Custom Tasks */}
        <div className="academic-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-academic text-xl font-bold text-forest flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-moss" />
              Today&apos;s Focus &amp; Tasks
            </h2>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-forest hover:text-moss"
            >
              All Tasks →
            </Link>
          </div>

          {nextSession && (
            <Link
              to={`/sessions/${nextSession.session_number}`}
              className="block p-3.5 rounded-xl bg-sage-soft border border-sage-mist/80 hover:border-moss transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-forest">
                  Next Syllabus Target
                </span>
                <span className="text-xs text-muted">
                  Session {nextSession.session_number}
                  {weekById.get(nextSession.week_id)
                    ? ` · Week ${weekById.get(nextSession.week_id)?.week_number}`
                    : ''}
                </span>
              </div>
              <p className="font-medium text-sm text-ink mt-1">{nextSession.title}</p>
            </Link>
          )}

          {priorityTasks.length > 0 ? (
            <div className="space-y-2">
              {priorityTasks.map((task) => {
                const isOverdue = overdueTasks.some((t) => t.id === task.id);
                return (
                  <Link
                    key={task.id}
                    to="/tasks"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-ivory-muted border border-line hover:border-moss transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{task.title}</p>
                      <p className="text-xs text-muted mt-0.5 flex items-center gap-2">
                        <span className="capitalize">{task.priority} priority</span>
                        {task.due_date && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="w-3 h-3" />
                            {task.due_date}
                          </span>
                        )}
                      </p>
                    </div>
                    {isOverdue ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)] shrink-0">
                        <AlertTriangle className="w-3 h-3" />
                        Overdue
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-card text-muted border border-line shrink-0">
                        {task.status === 'in_progress' ? 'In progress' : 'Pending'}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-ivory-muted border border-line text-sm text-muted flex items-center justify-between gap-3">
              <span>No pending personal tasks.</span>
              <Link to="/tasks" className="text-xs font-semibold text-forest hover:text-moss">
                + Add Task
              </Link>
            </div>
          )}
        </div>

        {/* Right Column: Pending Practicals & Latest Professor Feedback */}
        <div className="academic-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-academic text-xl font-bold text-forest flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-moss" />
              Practicals &amp; Feedback
            </h2>
            <Link
              to="/practicals"
              className="text-xs font-semibold text-forest hover:text-moss"
            >
              Open Practicals →
            </Link>
          </div>

          {priorityPracticals.length > 0 ? (
            <div className="space-y-2">
              {priorityPracticals.map((act) => {
                const status = submissionByActivity.get(act.id)?.status ?? 'not_submitted';
                return (
                  <Link
                    key={act.id}
                    to={`/practicals?activity=${act.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-ivory-muted border border-line hover:border-moss transition"
                  >
                    <p className="text-sm font-medium text-ink truncate min-w-0">
                      {act.title}
                    </p>
                    <div className="shrink-0">
                      <PracticalStatusBadge status={status} />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-sm text-[var(--status-success-text)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All active practical exercises are verified!
            </div>
          )}

          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-moss" />
                Latest Professor Guidance
              </span>
              <Link to="/feedback" className="text-xs font-semibold text-forest hover:text-moss">
                Respond / View All →
              </Link>
            </div>
            {professorFeedback.length > 0 ? (
              professorFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="p-3 rounded-xl bg-ivory-muted border border-line text-xs space-y-1"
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
                Professor notes and revision feedback will appear here once submitted work is reviewed.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Compact Six Foundations Overview */}
      <section className="academic-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-academic text-xl font-bold text-forest">
              Six Foundations Progress
            </h2>
            <p className="text-xs text-muted">
              Explore week-by-week and session-level study records in the Syllabus.
            </p>
          </div>
          <Link
            to="/syllabus"
            className="text-xs font-semibold text-forest hover:text-moss shrink-0"
          >
            View 12 Weeks &amp; 24 Sessions →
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
                className="p-3.5 rounded-xl bg-ivory-muted border border-line hover:border-moss transition space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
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

      {/* Compact Recent Achievements Strip */}
      <section className="rounded-2xl bg-sand-soft border border-sand p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Award className="w-5 h-5 text-forest shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-forest">
              {data.achievements.length} Milestone Badges &amp; {data.jarWins.length} Jar of Wins Stars
            </p>
            <p className="text-xs text-muted truncate">
              {data.achievements.length > 0
                ? `Latest: ${data.achievements
                    .slice(0, 3)
                    .map((a) => a.title)
                    .join(' · ')}`
                : 'Complete syllabus sessions and verified practicals to unlock badges in the Conservatory.'}
            </p>
          </div>
        </div>
        <Link
          to="/conservatory"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-moss shrink-0"
        >
          Open Conservatory
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </div>
  );
}
