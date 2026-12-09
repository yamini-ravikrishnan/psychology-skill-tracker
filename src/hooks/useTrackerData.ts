import { useCallback, useEffect, useState } from 'react';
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
  const [data, setData] = useState<TrackerDataset>(emptyDataset);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase || !profile) {
      setLoading(false);
      return;
    }

    setError(null);

    try {
      const queries = [
        supabase.from('profiles').select('*').order('role_code'),
        supabase.from('foundations').select('*').order('foundation_number'),
        supabase.from('weeks').select('*').order('week_number'),
        supabase.from('sessions').select('*').order('session_number'),
        supabase.from('session_topics').select('*').order('sort_order'),
        supabase.from('learning_objectives').select('*').order('sort_order'),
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
        supabase.from('daily_boost_quotes').select('*').order('id'),
        supabase.from('audit_events').select('*').order('created_at', { ascending: false }).limit(150),
        supabase.from('custom_tasks').select('*').order('due_date', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false }),
      ] as const;

      const results = await Promise.all(queries);
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) throw firstErr;

      let jarWins: JarWin[] = [];
      let futureLetters: FutureSelfLetter[] = [];
      if (role === 'student') {
        const [jarRes, lettersRes] = await Promise.all([
          supabase.from('jar_of_wins').select('*').order('created_at', { ascending: false }),
          supabase.from('future_self_letters').select('*').order('revisit_date', { ascending: true }),
        ]);
        if (jarRes.error) throw jarRes.error;
        if (lettersRes.error) throw lettersRes.error;
        jarWins = (jarRes.data ?? []) as JarWin[];
        futureLetters = (lettersRes.data ?? []) as FutureSelfLetter[];
      }

      const profiles = (results[0].data ?? []) as Profile[];

      setData({
        profiles,
        studentProfile: profiles.find((p) => p.role_code === 'student') ?? null,
        professorProfile: profiles.find((p) => p.role_code === 'professor') ?? null,
        foundations: (results[1].data ?? []) as Foundation[],
        weeks: (results[2].data ?? []) as Week[],
        sessions: (results[3].data ?? []) as Session[],
        topics: (results[4].data ?? []) as SessionTopic[],
        objectives: (results[5].data ?? []) as LearningObjective[],
        sessionProgress: (results[6].data ?? []) as StudentSessionProgress[],
        topicProgress: (results[7].data ?? []) as StudentTopicProgress[],
        sessionHistory: (results[8].data ?? []) as SessionCompletionHistory[],
        activities: (results[9].data ?? []) as PracticalActivity[],
        submissions: (results[10].data ?? []) as PracticalSubmission[],
        versions: (results[11].data ?? []) as SubmissionVersion[],
        studentVerifications: (results[12].data ?? []) as StudentVerification[],
        professorVerifications: (results[13].data ?? []) as ProfessorVerification[],
        feedback: (results[14].data ?? []) as FeedbackEntry[],
        dailyLogs: (results[15].data ?? []) as DailyLearningLog[],
        dailyLogEdits: (results[16].data ?? []) as DailyLearningLogEdit[],
        evidenceFiles: (results[17].data ?? []) as EvidenceFile[],
        weeklyMemories: (results[18].data ?? []) as WeeklyMemory[],
        weeklyReviews: (results[19].data ?? []) as WeeklyReview[],
        achievements: (results[20].data ?? []) as Achievement[],
        boostQuotes: (results[21].data ?? []) as DailyBoostQuote[],
        auditEvents: (results[22].data ?? []) as AuditEvent[],
        customTasks: (results[23].data ?? []) as CustomTask[],
        jarWins,
        futureLetters,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load academic tracker records.');
    } finally {
      setLoading(false);
    }
  }, [profile, role]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
