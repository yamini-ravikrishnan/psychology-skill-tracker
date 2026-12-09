import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Clock,
  Feather,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { TrackerDataset } from '../hooks/useTrackerData';
import { calculateScholarLevel } from '../lib/levels';
import {
  BloomingBrainSVG,
  LondonArchDivider,
} from '../components/illustrations/AcademicMotifs';
import {
  PracticalStatusBadge,
  SessionStatusBadge,
} from '../components/ui/AcademicBadge';

export function StudentDashboard({ data }: { data: TrackerDataset }) {
  const { profile } = useAuth();
  const [quoteOffset, setQuoteOffset] = useState(0);

  const stats = useMemo(() => {
    const progressMap = new Map(data.sessionProgress.map((p) => [p.session_id, p]));
    const completedSessions = data.sessions.filter(
      (s) => progressMap.get(s.id)?.status === 'completed'
    ).length;
    const inProgressSessions = data.sessions.filter(
      (s) => progressMap.get(s.id)?.status === 'in_progress'
    ).length;

    const totalActivities = data.activities.length;
    const submissionByActivity = new Map(data.submissions.map((s) => [s.activity_id, s]));
    const submittedPracticals = data.submissions.filter((s) => s.status !== 'not_submitted').length;
    const verifiedPracticals = data.submissions.filter((s) => s.status === 'fully_verified').length;
    const revisionRequired = data.submissions.filter((s) => s.status === 'revision_required').length;
    const awaitingReview = data.submissions.filter(
      (s) => s.status === 'awaiting_professor_review' || s.status === 'resubmitted' || s.status === 'submitted'
    ).length;

    const capturedMemories = data.weeklyMemories.filter((m) => m.is_captured).length;

    const level = calculateScholarLevel({
      completedSessions,
      verifiedPracticals,
      submittedPracticals,
      capturedMemories,
      dailyLogsCount: data.dailyLogs.length,
    });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentLogs = data.dailyLogs.filter((l) => new Date(l.log_date) >= sevenDaysAgo);
    const recentMinutes = recentLogs.reduce((acc, l) => acc + l.practice_duration_minutes, 0);

    return {
      progressMap,
      completedSessions,
      inProgressSessions,
      totalActivities,
      submissionByActivity,
      submittedPracticals,
      verifiedPracticals,
      revisionRequired,
      awaitingReview,
      capturedMemories,
      level,
      recentLogs,
      recentMinutes,
    };
  }, [data]);

  // Today's Little Boost quote
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  const currentQuote =
    data.boostQuotes.length > 0
      ? data.boostQuotes[(dayOfYear + quoteOffset) % data.boostQuotes.length]
      : {
          quote_text: 'Every concept you truly pause to understand becomes a quiet lantern for later.',
          attribution: 'Academic Journal Note',
        };

  // Upcoming learning targets (sessions not yet completed, ordered 1..24)
  const upcomingSessions = data.sessions
    .filter((s) => stats.progressMap.get(s.id)?.status !== 'completed')
    .slice(0, 4);

  // Pending practical submissions (not submitted or revision required)
  const pendingActivities = data.activities
    .filter((act) => {
      const sub = stats.submissionByActivity.get(act.id);
      return !sub || sub.status === 'not_submitted' || sub.status === 'revision_required';
    })
    .slice(0, 5);

  // Professor feedback items
  const professorFeedback = data.feedback
    .filter((f) => f.author_id === data.professorProfile?.id)
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Welcome & Today's Little Boost */}
      <section className="rounded-3xl bg-[#241C17] border border-[#42342B] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E1713] border border-[#42342B] text-xs font-medium text-[#87A88D]">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
              <span>Level {stats.level.level}: {stats.level.title}</span>
            </div>
            <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4]">
              Welcome back, {profile?.full_name || 'Yamini'}
            </h2>
            <p className="text-sm text-[#D5C9B4] leading-relaxed">
              {profile?.cohort_label}. Track your syllabus mastery, double-verified practical work,
              daily study notes, and weekly memory pages.
            </p>
          </div>
          <div className="flex items-center gap-4 self-start md:self-center">
            <BloomingBrainSVG className="w-20 h-20 shrink-0" />
          </div>
        </div>

        {/* Today's Little Boost Banner */}
        <div className="mt-6 p-4 sm:p-5 rounded-2xl bg-[#1E1713] border border-[#C9A45C]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#D49A9A]">
              Today&apos;s Little Boost
            </p>
            <p className="font-serif-academic text-lg sm:text-xl italic text-[#F5EFE4]">
              &ldquo;{currentQuote.quote_text}&rdquo;
            </p>
            <p className="text-xs text-[#D5C9B4]">— {currentQuote.attribution}</p>
          </div>
          {data.boostQuotes.length > 1 && (
            <button
              type="button"
              onClick={() => setQuoteOffset((v) => v + 1)}
              className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#42342B] bg-[#241C17] text-xs font-medium text-[#D5C9B4] hover:bg-[#2D231D] transition shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Another Note
            </button>
          )}
        </div>
      </section>

      {/* Overall Learning Progress (Explicit 3-Layer Distinction) */}
      <section aria-labelledby="overall-progress-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="overall-progress-heading" className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            Overall Learning Progress
          </h3>
          <span className="text-xs text-[#D5C9B4]">
            Distinguishing self-marked study, submitted practicals, and professor-verified mastery
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B]">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-2">
              <span>Student-Marked Sessions</span>
              <BookOpen className="w-4 h-4 text-[#87A88D]" />
            </div>
            <p className="font-serif-academic text-3xl font-bold text-[#F5EFE4]">
              {stats.completedSessions} <span className="text-lg font-normal text-[#D5C9B4]">/ 24</span>
            </p>
            <p className="text-xs text-[#D5C9B4] mt-1">
              {stats.inProgressSessions} currently in progress
            </p>
            <div className="mt-3 h-2 rounded-full bg-[#2D231D] overflow-hidden">
              <div
                className="h-full bg-[#87A88D] rounded-full transition-all"
                style={{ width: `${Math.round((stats.completedSessions / 24) * 100)}%` }}
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B]">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-2">
              <span>Stage 1: Submitted Practicals</span>
              <Clock className="w-4 h-4 text-[#C9A45C]" />
            </div>
            <p className="font-serif-academic text-3xl font-bold text-[#F5EFE4]">
              {stats.submittedPracticals}{' '}
              <span className="text-lg font-normal text-[#D5C9B4]">/ {stats.totalActivities}</span>
            </p>
            <p className="text-xs text-[#D5C9B4] mt-1">
              {stats.awaitingReview} awaiting review • {stats.revisionRequired} revision needed
            </p>
            <div className="mt-3 h-2 rounded-full bg-[#2D231D] overflow-hidden">
              <div
                className="h-full bg-[#C9A45C] rounded-full transition-all"
                style={{
                  width: `${stats.totalActivities ? Math.round((stats.submittedPracticals / stats.totalActivities) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#87A88D]/50">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#BFE6CB] mb-2">
              <span>Stage 2: Professor-Verified</span>
              <ShieldCheck className="w-4 h-4 text-[#87A88D]" />
            </div>
            <p className="font-serif-academic text-3xl font-bold text-[#BFE6CB]">
              {stats.verifiedPracticals}{' '}
              <span className="text-lg font-normal text-[#D5C9B4]">/ {stats.totalActivities}</span>
            </p>
            <p className="text-xs text-[#D5C9B4] mt-1">
              Officially complete via double verification
            </p>
            <div className="mt-3 h-2 rounded-full bg-[#2D231D] overflow-hidden">
              <div
                className="h-full bg-[#87A88D] rounded-full transition-all"
                style={{
                  width: `${stats.totalActivities ? Math.round((stats.verifiedPracticals / stats.totalActivities) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#241C17]/80 border border-[#42342B]">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-2">
              <span>Weekly Activity Summary</span>
              <Feather className="w-4 h-4 text-[#D49A9A]" />
            </div>
            <p className="font-serif-academic text-3xl font-bold text-[#F5EFE4]">
              {stats.recentLogs.length}{' '}
              <span className="text-lg font-normal text-[#D5C9B4]">logs (7d)</span>
            </p>
            <p className="text-xs text-[#D5C9B4] mt-1">
              {stats.recentMinutes} study mins • {stats.capturedMemories}/12 memories captured
            </p>
            <Link
              to="/logs"
              className="inline-block mt-2.5 text-xs font-medium text-[#87A88D] hover:underline"
            >
              Open Daily Learning Log →
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Navigation */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/syllabus"
          className="p-4 rounded-2xl bg-[#1E1713] border border-[#42342B] hover:border-[#87A88D] transition flex items-center gap-3"
        >
          <BookOpen className="w-5 h-5 text-[#87A88D] shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F5EFE4] truncate">Syllabus Explorer</p>
            <p className="text-xs text-[#D5C9B4] truncate">24 Sessions & Notes</p>
          </div>
        </Link>
        <Link
          to="/practicals"
          className="p-4 rounded-2xl bg-[#1E1713] border border-[#42342B] hover:border-[#C9A45C] transition flex items-center gap-3"
        >
          <ShieldCheck className="w-5 h-5 text-[#C9A45C] shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F5EFE4] truncate">Submit Practical</p>
            <p className="text-xs text-[#D5C9B4] truncate">Double Verification</p>
          </div>
        </Link>
        <Link
          to="/memories"
          className="p-4 rounded-2xl bg-[#1E1713] border border-[#42342B] hover:border-[#D49A9A] transition flex items-center gap-3"
        >
          <Camera className="w-5 h-5 text-[#D49A9A] shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F5EFE4] truncate">Capture &amp; There You Are!</p>
            <p className="text-xs text-[#D5C9B4] truncate">12 Weekly Memories</p>
          </div>
        </Link>
        <Link
          to="/conservatory"
          className="p-4 rounded-2xl bg-[#1E1713] border border-[#42342B] hover:border-[#87A88D] transition flex items-center gap-3"
        >
          <Sparkles className="w-5 h-5 text-[#87A88D] shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F5EFE4] truncate">Conservatory &amp; Wins</p>
            <p className="text-xs text-[#D5C9B4] truncate">Garden, Jar &amp; Letters</p>
          </div>
        </Link>
      </section>

      {/* Six Foundation Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            Six Academic Foundations
          </h3>
          <Link to="/syllabus" className="text-xs font-medium text-[#87A88D] hover:underline">
            Explore full hierarchy →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.foundations.map((f) => {
            const fSessions = data.sessions.filter((s) => s.foundation_id === f.id);
            const fCompleted = fSessions.filter(
              (s) => stats.progressMap.get(s.id)?.status === 'completed'
            ).length;
            const fPracticals = data.activities.filter((a) =>
              fSessions.some((s) => s.id === a.session_id)
            );
            const fVerified = fPracticals.filter(
              (a) => stats.submissionByActivity.get(a.id)?.status === 'fully_verified'
            ).length;

            const accentBorder =
              f.accent_theme === 'dusty_rose'
                ? 'border-t-[#D49A9A]'
                : f.accent_theme === 'antique_gold'
                  ? 'border-t-[#C9A45C]'
                  : 'border-t-[#87A88D]';

            return (
              <Link
                key={f.id}
                to={`/syllabus?foundation=${f.foundation_number}`}
                className={`p-5 rounded-2xl bg-[#1E1713] border border-[#42342B] border-t-4 ${accentBorder} hover:shadow-md transition flex flex-col justify-between`}
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#D5C9B4] font-semibold">
                    Foundation {f.foundation_number}
                  </p>
                  <h4 className="font-serif-academic text-xl font-bold text-[#F5EFE4] mt-1 leading-snug">
                    {f.title.replace(/^FOUNDATION \d+:\s*/i, '')}
                  </h4>
                  <p className="text-xs text-[#D5C9B4] mt-2 line-clamp-2">{f.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#42342B] flex items-center justify-between text-xs">
                  <span className="text-[#F5EFE4] font-medium">
                    Sessions: {fCompleted}/{fSessions.length}
                  </span>
                  <span className="text-[#87A88D] font-medium">
                    Verified: {fVerified}/{fPracticals.length}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Twelve-Week Progress & Twenty-Four Session Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#241C17]/80 border border-[#42342B]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Twelve-Week Progress
            </h3>
            <CalendarCheck className="w-5 h-5 text-[#87A88D]" />
          </div>
          <div className="space-y-3">
            {data.weeks.map((w) => {
              const wSessions = data.sessions.filter((s) => s.week_id === w.id);
              const wDone = wSessions.filter(
                (s) => stats.progressMap.get(s.id)?.status === 'completed'
              ).length;
              const mem = data.weeklyMemories.find((m) => m.week_id === w.id);
              return (
                <div key={w.id} className="p-3 rounded-xl bg-[#1E1713] border border-[#42342B]">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#F5EFE4]">
                    <span className="truncate">{w.title}</span>
                    <span className="shrink-0 text-[#D5C9B4]">
                      {wDone}/{wSessions.length} sessions
                      {mem?.is_captured ? ' • Memory ✓' : ''}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#2D231D] overflow-hidden">
                    <div
                      className="h-full bg-[#87A88D] rounded-full"
                      style={{
                        width: `${wSessions.length ? Math.round((wDone / wSessions.length) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 24-Session Overview Matrix */}
        <div className="p-6 rounded-2xl bg-[#241C17]/80 border border-[#42342B]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Twenty-Four Session Overview
            </h3>
            <span className="text-xs text-[#D5C9B4]">Click any session</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {data.sessions.map((s) => {
              const st = stats.progressMap.get(s.id)?.status ?? 'not_started';
              const tone =
                st === 'completed'
                  ? 'bg-[#163826]/90 border-[#87A88D]/60 text-[#BFE6CB]'
                  : st === 'in_progress'
                    ? 'bg-[#332717] border-[#C9A45C]/60 text-[#E8CF96]'
                    : 'bg-[#1E1713] border-[#42342B] text-[#D5C9B4]';
              return (
                <Link
                  key={s.id}
                  to={`/sessions/${s.session_number}`}
                  className={`p-2.5 rounded-xl border text-left hover:shadow-xs transition ${tone}`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider">
                    Session {s.session_number}
                  </p>
                  <p className="text-xs font-medium line-clamp-2 mt-0.5 text-[#F5EFE4]">
                    {s.title.replace(/^Session \d+:\s*/i, '')}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <LondonArchDivider label="Accountability & Feedback" />

      {/* Upcoming Targets, Pending Practicals, Professor Feedback, Recent Achievements */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Learning Targets */}
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <Target className="w-5 h-5 text-[#87A88D]" />
              Upcoming Learning Targets
            </h3>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">All 24 syllabus sessions are marked completed!</p>
          ) : (
            <div className="space-y-2.5">
              {upcomingSessions.map((s) => {
                const prog = stats.progressMap.get(s.id);
                return (
                  <Link
                    key={s.id}
                    to={`/sessions/${s.session_number}`}
                    className="block p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] hover:border-[#87A88D] transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5EFE4] truncate">{s.title}</span>
                      <SessionStatusBadge status={prog?.status ?? 'not_started'} />
                    </div>
                    {prog?.target_date && (
                      <p className="text-xs text-[#D5C9B4] mt-1">Target date: {prog.target_date}</p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending Practical Submissions */}
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#C9A45C]" />
              Pending Practical Submissions
            </h3>
            <Link to="/practicals" className="text-xs font-medium text-[#87A88D] hover:underline">
              View all →
            </Link>
          </div>
          {pendingActivities.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">No pending practical submissions right now.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingActivities.map((act) => {
                const sub = stats.submissionByActivity.get(act.id);
                const sess = data.sessions.find((s) => s.id === act.session_id);
                return (
                  <Link
                    key={act.id}
                    to={`/sessions/${sess?.session_number ?? 1}`}
                    className="block p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] hover:border-[#C9A45C] transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F5EFE4] truncate">{act.title}</p>
                        <p className="text-xs text-[#D5C9B4] truncate">{sess?.title}</p>
                      </div>
                      <PracticalStatusBadge status={sub?.status ?? 'not_submitted'} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Professor Feedback */}
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <MessageSquareText className="w-5 h-5 text-[#D49A9A]" />
              Professor Feedback
            </h3>
            <Link to="/feedback" className="text-xs font-medium text-[#87A88D] hover:underline">
              Open feedback &amp; clarify →
            </Link>
          </div>
          {professorFeedback.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">
              No professor feedback yet. Submit a practical with Stage 1 self-verification to begin review.
            </p>
          ) : (
            <div className="space-y-2.5">
              {professorFeedback.map((fb) => (
                <div key={fb.id} className="p-3.5 rounded-xl bg-[#241C17]/80 border border-[#42342B]">
                  <div className="flex items-center justify-between text-xs text-[#D5C9B4] mb-1">
                    <span className="uppercase tracking-wider font-semibold text-[#D49A9A]">
                      {fb.feedback_type.replace(/_/g, ' ')}
                    </span>
                    <span>{new Date(fb.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-[#F5EFE4]">{fb.comment_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Achievements */}
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#C9A45C]" />
              Recent Achievements
            </h3>
            <Link to="/conservatory" className="text-xs font-medium text-[#87A88D] hover:underline">
              Tiny Wins Museum →
            </Link>
          </div>
          {data.achievements.length === 0 ? (
            <p className="text-sm text-[#D5C9B4]">
              Milestones appear here automatically as you log study reflections, complete sessions, and earn verified practicals.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.achievements.slice(0, 4).map((ach) => (
                <div key={ach.id} className="p-3.5 rounded-xl bg-[#332717]/70 border border-[#C9A45C]/40 flex items-start gap-3">
                  <Award className="w-5 h-5 text-[#C9A45C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#F5EFE4]">{ach.title}</p>
                    <p className="text-xs text-[#D5C9B4]">{ach.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
