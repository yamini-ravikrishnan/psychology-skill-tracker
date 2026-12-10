import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type {
  Achievement,
  AuditEvent,
  CustomTask,
  DailyBoostQuote,
  DailyLearningLog,
  DailyLearningLogEdit,
  EvidenceFile,
  FeedbackEntry,
  Foundation,
  FutureSelfLetter,
  JarWin,
  LearningObjective,
  PracticalActivity,
  PracticalSubmission,
  ProfessorVerification,
  Profile,
  Session,
  SessionCompletionHistory,
  SessionTopic,
  StudentSessionProgress,
  StudentTopicProgress,
  StudentVerification,
  SubmissionVersion,
  Week,
  WeeklyMemory,
  WeeklyReview,
} from '../types/database';

export interface TrackerDataset {
  profiles: Profile[];
  studentProfile: Profile | null;
  professorProfile: Profile | null;
  foundations: Foundation[];
  weeks: Week[];
  sessions: Session[];
  topics: SessionTopic[];
  objectives: LearningObjective[];
  sessionProgress: StudentSessionProgress[];
  topicProgress: StudentTopicProgress[];
  sessionHistory: SessionCompletionHistory[];
  activities: PracticalActivity[];
  submissions: PracticalSubmission[];
  versions: SubmissionVersion[];
  studentVerifications: StudentVerification[];
  professorVerifications: ProfessorVerification[];
  feedback: FeedbackEntry[];
  dailyLogs: DailyLearningLog[];
  dailyLogEdits: DailyLearningLogEdit[];
  evidenceFiles: EvidenceFile[];
  weeklyMemories: WeeklyMemory[];
  weeklyReviews: WeeklyReview[];
  achievements: Achievement[];
  jarWins: JarWin[];
  futureLetters: FutureSelfLetter[];
  boostQuotes: DailyBoostQuote[];
  auditEvents: AuditEvent[];
  customTasks: CustomTask[];
}

const emptyDataset: TrackerDataset = {
  profiles: [],
  studentProfile: null,
  professorProfile: null,
  foundations: [],
  weeks: [],
  sessions: [],
  topics: [],
  objectives: [],
  sessionProgress: [],
  topicProgress: [],
  sessionHistory: [],
  activities: [],
  submissions: [],
  versions: [],
  studentVerifications: [],
  professorVerifications: [],
  feedback: [],
  dailyLogs: [],
  dailyLogEdits: [],
  evidenceFiles: [],
  weeklyMemories: [],
  weeklyReviews: [],
  achievements: [],
  jarWins: [],
  futureLetters: [],
  boostQuotes: [],
  auditEvents: [],
  customTasks: [],
};

export function useTrackerData() {
  const { profile, role } = useAuth();
  const profileId = profile?.id ?? null;
  const [data, setData] = useState<TrackerDataset>(emptyDataset);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const staticCacheRef = useRef<{
    foundations: Foundation[];
    weeks: Week[];
    sessions: Session[];
    topics: SessionTopic[];
    objectives: LearningObjective[];
    boostQuotes: DailyBoostQuote[];
    boostLoaded: boolean;
  } | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase || !profileId) {
      staticCacheRef.current = null;
      setLoading(false);
      return;
    }

    setError(null);

    try {
      const hasStaticCurriculum = Boolean(
        staticCacheRef.current && staticCacheRef.current.foundations.length > 0
      );
      const needsBoostQuotes =
        role === 'student' && !staticCacheRef.current?.boostLoaded;

      const dynamicQueries = [
        supabase.from('profiles').select('*').order('role_code'),
        supabase.from('student_session_progress').select('*'),
        supabase.from('student_topic_progress').select('*'),
        supabase.from('session_completion_history').select('*').order('changed_at', { ascending: false }).limit(200),
        supabase.from('practical_activities').select('*').order('created_at'),
        supabase.from('practical_submissions').select('*'),
        supabase.from('submission_versions').select('*').order('version_number', { ascending: false }),
        supabase.from('student_verifications').select('*').order('verified_at', { ascending: false }),
        supabase.from('professor_verifications').select('*').order('reviewed_at', { ascending: false }),
        supabase.from('feedback').select('*').order('created_at', { ascending: false }),
        supabase.from('daily_learning_logs').select('*').order('log_date', { ascending: false }),
        supabase.from('daily_learning_log_edits').select('*').order('edited_at', { ascending: false }),
        supabase.from('evidence_files').select('*').order('uploaded_at', { ascending: false }),
        supabase.from('weekly_memories').select('*'),
        supabase.from('weekly_reviews').select('*'),
        supabase.from('achievements').select('*').order('earned_at', { ascending: false }),
        supabase.from('audit_events').select('*').order('created_at', { ascending: false }).limit(150),
        supabase.from('custom_tasks').select('*').order('due_date', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false }),
      ] as const;

      const [
        dynamicResults,
        staticResults,
        quotesResult,
        studentOnlyResults,
      ] = await Promise.all([
        Promise.all(dynamicQueries),
        hasStaticCurriculum
          ? Promise.resolve(null)
          : Promise.all([
              supabase.from('foundations').select('*').order('foundation_number'),
              supabase.from('weeks').select('*').order('week_number'),
              supabase.from('sessions').select('*').order('session_number'),
              supabase.from('session_topics').select('*').order('sort_order'),
              supabase.from('learning_objectives').select('*').order('sort_order'),
            ] as const),
        needsBoostQuotes
          ? supabase.from('daily_boost_quotes').select('*').order('id')
          : Promise.resolve(null),
        role === 'student'
          ? Promise.all([
              supabase.from('jar_of_wins').select('*').order('created_at', { ascending: false }),
              supabase.from('future_self_letters').select('*').order('revisit_date', { ascending: true }),
            ] as const)
          : Promise.resolve(null),
      ]);

      const firstDynErr = dynamicResults.find((r) => r.error)?.error;
      if (firstDynErr) throw firstDynErr;
      if (staticResults) {
        const firstStaticErr = staticResults.find((r) => r.error)?.error;
        if (firstStaticErr) throw firstStaticErr;
      }
      if (quotesResult?.error) throw quotesResult.error;
      if (studentOnlyResults) {
        if (studentOnlyResults[0].error) throw studentOnlyResults[0].error;
        if (studentOnlyResults[1].error) throw studentOnlyResults[1].error;
      }

      const prevStatic = staticCacheRef.current;
      const foundations = staticResults
        ? ((staticResults[0].data ?? []) as Foundation[])
        : (prevStatic?.foundations ?? []);
      const weeks = staticResults
        ? ((staticResults[1].data ?? []) as Week[])
        : (prevStatic?.weeks ?? []);
      const sessions = staticResults
        ? ((staticResults[2].data ?? []) as Session[])
        : (prevStatic?.sessions ?? []);
      const topics = staticResults
        ? ((staticResults[3].data ?? []) as SessionTopic[])
        : (prevStatic?.topics ?? []);
      const objectives = staticResults
        ? ((staticResults[4].data ?? []) as LearningObjective[])
        : (prevStatic?.objectives ?? []);
      const boostQuotes = quotesResult
        ? ((quotesResult.data ?? []) as DailyBoostQuote[])
        : (prevStatic?.boostQuotes ?? []);

      staticCacheRef.current = {
        foundations,
        weeks,
        sessions,
        topics,
        objectives,
        boostQuotes,
        boostLoaded: Boolean(quotesResult || prevStatic?.boostLoaded),
      };

      const jarWins = studentOnlyResults
        ? ((studentOnlyResults[0].data ?? []) as JarWin[])
        : [];
      const futureLetters = studentOnlyResults
        ? ((studentOnlyResults[1].data ?? []) as FutureSelfLetter[])
        : [];

      const profiles = (dynamicResults[0].data ?? []) as Profile[];

      setData({
        profiles,
        studentProfile: profiles.find((p) => p.role_code === 'student') ?? null,
        professorProfile: profiles.find((p) => p.role_code === 'professor') ?? null,
        foundations,
        weeks,
        sessions,
        topics,
        objectives,
        sessionProgress: (dynamicResults[1].data ?? []) as StudentSessionProgress[],
        topicProgress: (dynamicResults[2].data ?? []) as StudentTopicProgress[],
        sessionHistory: (dynamicResults[3].data ?? []) as SessionCompletionHistory[],
        activities: (dynamicResults[4].data ?? []) as PracticalActivity[],
        submissions: (dynamicResults[5].data ?? []) as PracticalSubmission[],
        versions: (dynamicResults[6].data ?? []) as SubmissionVersion[],
        studentVerifications: (dynamicResults[7].data ?? []) as StudentVerification[],
        professorVerifications: (dynamicResults[8].data ?? []) as ProfessorVerification[],
        feedback: (dynamicResults[9].data ?? []) as FeedbackEntry[],
        dailyLogs: (dynamicResults[10].data ?? []) as DailyLearningLog[],
        dailyLogEdits: (dynamicResults[11].data ?? []) as DailyLearningLogEdit[],
        evidenceFiles: (dynamicResults[12].data ?? []) as EvidenceFile[],
        weeklyMemories: (dynamicResults[13].data ?? []) as WeeklyMemory[],
        weeklyReviews: (dynamicResults[14].data ?? []) as WeeklyReview[],
        achievements: (dynamicResults[15].data ?? []) as Achievement[],
        boostQuotes,
        auditEvents: (dynamicResults[16].data ?? []) as AuditEvent[],
        customTasks: (dynamicResults[17].data ?? []) as CustomTask[],
        jarWins,
        futureLetters,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load academic tracker records.');
    } finally {
      setLoading(false);
    }
  }, [profileId, role]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
