-- ============================================================================
-- 002_rls_and_rpcs.sql
-- Row Level Security Policies & Atomic Double-Verification RPC Functions
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SERVER-TRUSTED ROLE HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role_code
  FROM public.profiles
  WHERE id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_student()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'student';
$$;

CREATE OR REPLACE FUNCTION public.is_professor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'professor';
$$;

CREATE OR REPLACE FUNCTION public.is_authorized_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('student', 'professor');
$$;

-- ----------------------------------------------------------------------------
-- 2. ENABLE RLS ON ALL TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foundations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_session_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_completion_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practical_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practical_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professor_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_learning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_learning_log_edits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jar_of_wins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.future_self_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_boost_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. RLS POLICIES
-- ----------------------------------------------------------------------------

-- Roles & Profiles (No public signup, no client insert/delete)
DROP POLICY IF EXISTS "roles_select_authorized" ON public.roles;
CREATE POLICY "roles_select_authorized" ON public.roles
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "profiles_select_authorized" ON public.profiles;
CREATE POLICY "profiles_select_authorized" ON public.profiles
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (public.is_authorized_member() AND id = auth.uid())
  WITH CHECK (public.is_authorized_member() AND id = auth.uid());

-- Authoritative Syllabus (Read-only for both authorised accounts)
DROP POLICY IF EXISTS "foundations_select_authorized" ON public.foundations;
CREATE POLICY "foundations_select_authorized" ON public.foundations
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "weeks_select_authorized" ON public.weeks;
CREATE POLICY "weeks_select_authorized" ON public.weeks
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "sessions_select_authorized" ON public.sessions;
CREATE POLICY "sessions_select_authorized" ON public.sessions
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "session_topics_select_authorized" ON public.session_topics;
CREATE POLICY "session_topics_select_authorized" ON public.session_topics
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "learning_objectives_select_authorized" ON public.learning_objectives;
CREATE POLICY "learning_objectives_select_authorized" ON public.learning_objectives
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "daily_boost_quotes_select_authorized" ON public.daily_boost_quotes;
CREATE POLICY "daily_boost_quotes_select_authorized" ON public.daily_boost_quotes
  FOR SELECT USING (public.is_authorized_member());

-- Student Session & Topic Progress (Student writes own; Professor reads only)
DROP POLICY IF EXISTS "session_progress_select_authorized" ON public.student_session_progress;
CREATE POLICY "session_progress_select_authorized" ON public.student_session_progress
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "session_progress_insert_student" ON public.student_session_progress;
CREATE POLICY "session_progress_insert_student" ON public.student_session_progress
  FOR INSERT WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "session_progress_update_student" ON public.student_session_progress;
CREATE POLICY "session_progress_update_student" ON public.student_session_progress
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "topic_progress_select_authorized" ON public.student_topic_progress;
CREATE POLICY "topic_progress_select_authorized" ON public.student_topic_progress
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "topic_progress_insert_student" ON public.student_topic_progress;
CREATE POLICY "topic_progress_insert_student" ON public.student_topic_progress
  FOR INSERT WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "topic_progress_update_student" ON public.student_topic_progress;
CREATE POLICY "topic_progress_update_student" ON public.student_topic_progress
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "session_history_select_authorized" ON public.session_completion_history;
CREATE POLICY "session_history_select_authorized" ON public.session_completion_history
  FOR SELECT USING (public.is_authorized_member());

-- Practical Activities (Both read; only Professor can approve/update proposed activities)
DROP POLICY IF EXISTS "practical_activities_select_authorized" ON public.practical_activities;
CREATE POLICY "practical_activities_select_authorized" ON public.practical_activities
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "practical_activities_update_professor" ON public.practical_activities;
CREATE POLICY "practical_activities_update_professor" ON public.practical_activities
  FOR UPDATE USING (public.is_professor())
  WITH CHECK (public.is_professor());

-- Practical Submissions, Versions & Verifications
DROP POLICY IF EXISTS "practical_submissions_select_authorized" ON public.practical_submissions;
CREATE POLICY "practical_submissions_select_authorized" ON public.practical_submissions
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "submission_versions_select_authorized" ON public.submission_versions;
CREATE POLICY "submission_versions_select_authorized" ON public.submission_versions
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "student_verifications_select_authorized" ON public.student_verifications;
CREATE POLICY "student_verifications_select_authorized" ON public.student_verifications
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "professor_verifications_select_authorized" ON public.professor_verifications;
CREATE POLICY "professor_verifications_select_authorized" ON public.professor_verifications
  FOR SELECT USING (public.is_authorized_member());

-- Feedback (Both read; Professor writes official feedback; Student can add clarification notes)
DROP POLICY IF EXISTS "feedback_select_authorized" ON public.feedback;
CREATE POLICY "feedback_select_authorized" ON public.feedback
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "feedback_insert_professor" ON public.feedback;
CREATE POLICY "feedback_insert_professor" ON public.feedback
  FOR INSERT WITH CHECK (public.is_professor() AND author_id = auth.uid());

DROP POLICY IF EXISTS "feedback_insert_student_guidance" ON public.feedback;
CREATE POLICY "feedback_insert_student_guidance" ON public.feedback
  FOR INSERT WITH CHECK (
    public.is_student()
    AND author_id = auth.uid()
    AND feedback_type = 'general_guidance'
  );

-- Daily Learning Logs & Edit History (Student writes/edits own; Professor reads only)
DROP POLICY IF EXISTS "daily_logs_select_authorized" ON public.daily_learning_logs;
CREATE POLICY "daily_logs_select_authorized" ON public.daily_learning_logs
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "daily_logs_insert_student" ON public.daily_learning_logs;
CREATE POLICY "daily_logs_insert_student" ON public.daily_learning_logs
  FOR INSERT WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "daily_logs_update_student" ON public.daily_learning_logs;
CREATE POLICY "daily_logs_update_student" ON public.daily_learning_logs
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "daily_log_edits_select_authorized" ON public.daily_learning_log_edits;
CREATE POLICY "daily_log_edits_select_authorized" ON public.daily_learning_log_edits
  FOR SELECT USING (public.is_authorized_member());

-- Evidence Files (Student uploads/removes unpreserved drafts; Professor reads only)
DROP POLICY IF EXISTS "evidence_files_select_authorized" ON public.evidence_files;
CREATE POLICY "evidence_files_select_authorized" ON public.evidence_files
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "evidence_files_insert_student" ON public.evidence_files;
CREATE POLICY "evidence_files_insert_student" ON public.evidence_files
  FOR INSERT WITH CHECK (public.is_student() AND uploader_id = auth.uid());

DROP POLICY IF EXISTS "evidence_files_delete_student_unpreserved" ON public.evidence_files;
CREATE POLICY "evidence_files_delete_student_unpreserved" ON public.evidence_files
  FOR DELETE USING (
    public.is_student()
    AND uploader_id = auth.uid()
    AND is_preserved_version = false
  );

-- Weekly Memories & Reviews ("CAPTURE & THERE YOU ARE!")
DROP POLICY IF EXISTS "weekly_memories_select_authorized" ON public.weekly_memories;
CREATE POLICY "weekly_memories_select_authorized" ON public.weekly_memories
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "weekly_memories_insert_student" ON public.weekly_memories;
CREATE POLICY "weekly_memories_insert_student" ON public.weekly_memories
  FOR INSERT WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "weekly_memories_update_student" ON public.weekly_memories;
CREATE POLICY "weekly_memories_update_student" ON public.weekly_memories
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "weekly_reviews_select_authorized" ON public.weekly_reviews;
CREATE POLICY "weekly_reviews_select_authorized" ON public.weekly_reviews
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "weekly_reviews_insert_professor" ON public.weekly_reviews;
CREATE POLICY "weekly_reviews_insert_professor" ON public.weekly_reviews
  FOR INSERT WITH CHECK (public.is_professor() AND professor_id = auth.uid());

DROP POLICY IF EXISTS "weekly_reviews_update_professor" ON public.weekly_reviews;
CREATE POLICY "weekly_reviews_update_professor" ON public.weekly_reviews
  FOR UPDATE USING (public.is_professor() AND professor_id = auth.uid())
  WITH CHECK (public.is_professor() AND professor_id = auth.uid());

-- Achievements (Tiny Wins Museum)
DROP POLICY IF EXISTS "achievements_select_authorized" ON public.achievements;
CREATE POLICY "achievements_select_authorized" ON public.achievements
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "achievements_update_celebrate_student" ON public.achievements;
CREATE POLICY "achievements_update_celebrate_student" ON public.achievements
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

-- Jar of Wins & Dear Future Me (Strictly Student-Private)
DROP POLICY IF EXISTS "jar_of_wins_student_all" ON public.jar_of_wins;
CREATE POLICY "jar_of_wins_student_all" ON public.jar_of_wins
  FOR ALL USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "future_self_letters_student_all" ON public.future_self_letters;
CREATE POLICY "future_self_letters_student_all" ON public.future_self_letters
  FOR ALL USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

-- Audit Events (Server-authored; read-only for both authorised accounts)
DROP POLICY IF EXISTS "audit_events_select_authorized" ON public.audit_events;
CREATE POLICY "audit_events_select_authorized" ON public.audit_events
  FOR SELECT USING (public.is_authorized_member());

-- ----------------------------------------------------------------------------
-- 4. ATOMIC SERVER-SIDE RPCS FOR DOUBLE VERIFICATION & MILESTONES
-- ----------------------------------------------------------------------------

-- Stage 1: Student Practical Submission & Self-Verification
CREATE OR REPLACE FUNCTION public.student_submit_practical(
  p_activity_id UUID,
  p_completion_date DATE,
  p_summary_notes TEXT,
  p_self_checklist JSONB,
  p_reflection TEXT,
  p_evidence_file_ids UUID[],
  p_mark_ready_for_review BOOLEAN DEFAULT true
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id UUID := auth.uid();
  v_sub public.practical_submissions%ROWTYPE;
  v_next_version INTEGER;
  v_new_status public.practical_status;
  v_version_id UUID;
  v_unique_file_ids UUID[];
  v_expected_count INTEGER;
  v_attached_count INTEGER;
BEGIN
  IF NOT public.is_student() THEN
    RAISE EXCEPTION 'Only the authorised student account may submit practical work.';
  END IF;

  SELECT ARRAY(SELECT DISTINCT unnest(p_evidence_file_ids)) INTO v_unique_file_ids;
  v_expected_count := coalesce(array_length(v_unique_file_ids, 1), 0);

  IF v_expected_count < 1 THEN
    RAISE EXCEPTION 'At least one supporting evidence file is required for submission.';
  END IF;

  IF length(trim(coalesce(p_reflection, ''))) < 10 THEN
    RAISE EXCEPTION 'Self-verification reflection must be at least 10 characters.';
  END IF;

  -- Upsert submission header row
  SELECT * INTO v_sub
  FROM public.practical_submissions
  WHERE activity_id = p_activity_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.practical_submissions (activity_id, student_id, status, current_version)
    VALUES (p_activity_id, v_student_id, 'not_submitted', 0)
    RETURNING * INTO v_sub;
  END IF;

  IF v_sub.status = 'fully_verified' THEN
    RAISE EXCEPTION 'This practical exercise is already fully verified.';
  END IF;

  v_next_version := v_sub.current_version + 1;

  IF NOT p_mark_ready_for_review THEN
    v_new_status := 'submitted';
  ELSIF v_sub.status = 'revision_required' OR v_sub.current_version > 0 THEN
    v_new_status := 'resubmitted';
  ELSE
    v_new_status := 'awaiting_professor_review';
  END IF;

  INSERT INTO public.submission_versions (
    submission_id, version_number, summary_notes, completion_date, status_at_version, submitted_by
  ) VALUES (
    v_sub.id, v_next_version, coalesce(p_summary_notes, ''), p_completion_date, v_new_status, v_student_id
  )
  RETURNING id INTO v_version_id;

  -- Lock & preserve attached unpreserved draft evidence files to this immutable version
  UPDATE public.evidence_files
  SET submission_id = v_sub.id,
      version_id = v_version_id,
      activity_id = p_activity_id,
      is_preserved_version = true
  WHERE id = ANY(v_unique_file_ids)
    AND uploader_id = v_student_id
    AND is_preserved_version = false
    AND version_id IS NULL
    AND daily_log_id IS NULL
    AND weekly_memory_id IS NULL
    AND (activity_id IS NULL OR activity_id = p_activity_id);

  GET DIAGNOSTICS v_attached_count = ROW_COUNT;
  IF v_attached_count <> v_expected_count THEN
    RAISE EXCEPTION 'One or more evidence files are invalid, already preserved, or belong to another record.';
  END IF;

  -- Record Stage 1 Student Self-Verification
  IF p_mark_ready_for_review THEN
    INSERT INTO public.student_verifications (
      submission_id, version_id, student_id, completion_date, self_assessment_checklist, reflection, confirmed_ready
    ) VALUES (
      v_sub.id, v_version_id, v_student_id, p_completion_date, coalesce(p_self_checklist, '[]'::jsonb), trim(p_reflection), true
    );
  END IF;

  UPDATE public.practical_submissions
  SET status = v_new_status,
      current_version = v_next_version,
      latest_submitted_at = now()
  WHERE id = v_sub.id;

  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    v_student_id,
    'student',
    CASE WHEN v_new_status = 'resubmitted' THEN 'practical_resubmitted' ELSE 'practical_submitted' END,
    'practical_submission',
    v_sub.id,
    format('Submitted practical version v%s (%s)', v_next_version, v_new_status),
    jsonb_build_object('activity_id', p_activity_id, 'version_id', v_version_id, 'version_number', v_next_version, 'status', v_new_status)
  );

  PERFORM public.sync_student_achievements();
  RETURN v_version_id;
END;
$$;

-- Stage 2: Professor Verification (Approve or Request Revisions)
CREATE OR REPLACE FUNCTION public.professor_verify_practical(
  p_submission_id UUID,
  p_decision TEXT,
  p_criteria_evaluation JSONB,
  p_feedback_summary TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof_id UUID := auth.uid();
  v_sub public.practical_submissions%ROWTYPE;
  v_version public.submission_versions%ROWTYPE;
  v_has_stage1 BOOLEAN;
  v_prof_verif_id UUID;
  v_next_status public.practical_status;
BEGIN
  IF NOT public.is_professor() THEN
    RAISE EXCEPTION 'Security violation: only the authorised professor may complete Stage 2 verification.';
  END IF;

  IF p_decision NOT IN ('approved', 'revision_required') THEN
    RAISE EXCEPTION 'Invalid verification decision: %', p_decision;
  END IF;

  IF length(trim(coalesce(p_feedback_summary, ''))) < 5 THEN
    RAISE EXCEPTION 'Professor written feedback is required (minimum 5 characters).';
  END IF;

  SELECT * INTO v_sub
  FROM public.practical_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Practical submission not found.';
  END IF;

  IF v_sub.current_version < 1 THEN
    RAISE EXCEPTION 'Cannot verify a practical that has not been submitted.';
  END IF;

  SELECT * INTO v_version
  FROM public.submission_versions
  WHERE submission_id = v_sub.id AND version_number = v_sub.current_version;

  SELECT EXISTS (
    SELECT 1 FROM public.student_verifications
    WHERE version_id = v_version.id AND confirmed_ready = true
  ) INTO v_has_stage1;

  IF NOT v_has_stage1 THEN
    RAISE EXCEPTION 'Stage 1 student self-verification must be completed before professor verification.';
  END IF;

  INSERT INTO public.professor_verifications (
    submission_id, version_id, professor_id, decision, criteria_evaluation, feedback_summary
  ) VALUES (
    v_sub.id, v_version.id, v_prof_id, p_decision, coalesce(p_criteria_evaluation, '[]'::jsonb), trim(p_feedback_summary)
  )
  RETURNING id INTO v_prof_verif_id;

  INSERT INTO public.feedback (
    submission_id, version_id, author_id, feedback_type, comment_text
  ) VALUES (
    v_sub.id,
    v_version.id,
    v_prof_id,
    CASE WHEN p_decision = 'approved' THEN 'approval' ELSE 'revision_request' END,
    trim(p_feedback_summary)
  );

  v_next_status := CASE WHEN p_decision = 'approved' THEN 'fully_verified' ELSE 'revision_required' END;

  UPDATE public.practical_submissions
  SET status = v_next_status,
      latest_reviewed_at = now(),
      fully_verified_at = CASE WHEN p_decision = 'approved' THEN now() ELSE fully_verified_at END
  WHERE id = v_sub.id;

  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    v_prof_id,
    'professor',
    CASE WHEN p_decision = 'approved' THEN 'practical_fully_verified' ELSE 'practical_revision_requested' END,
    'practical_submission',
    v_sub.id,
    format('Professor %s practical v%s', CASE WHEN p_decision = 'approved' THEN 'approved' ELSE 'requested revisions for' END, v_version.version_number),
    jsonb_build_object('version_id', v_version.id, 'decision', p_decision)
  );

  PERFORM public.sync_student_achievements();
  RETURN v_prof_verif_id;
END;
$$;

-- Professor Approve Proposed Practical Activity
CREATE OR REPLACE FUNCTION public.professor_approve_activity(
  p_activity_id UUID,
  p_approval_status public.activity_approval_status,
  p_notes TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_professor() THEN
    RAISE EXCEPTION 'Only the authorised professor may approve proposed practical activities.';
  END IF;

  UPDATE public.practical_activities
  SET approval_status = p_approval_status,
      approved_by = auth.uid(),
      approved_at = CASE WHEN p_approval_status = 'approved_by_professor' THEN now() ELSE NULL END,
      professor_activity_notes = coalesce(p_notes, '')
  WHERE id = p_activity_id;

  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    auth.uid(),
    'professor',
    'practical_activity_reviewed',
    'practical_activity',
    p_activity_id,
    format('Practical activity status set to %s', p_approval_status),
    jsonb_build_object('approval_status', p_approval_status)
  );
END;
$$;

-- Sync Genuine Milestone Achievements (Tiny Wins Museum + Surprise Celebration)
CREATE OR REPLACE FUNCTION public.sync_student_achievements()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id UUID;
  v_completed_sessions INTEGER;
  v_verified_practicals INTEGER;
  v_submitted_practicals INTEGER;
  v_logs_count INTEGER;
  v_memories_count INTEGER;
  v_inserted INTEGER := 0;
  v_row_count INTEGER := 0;
BEGIN
  SELECT id INTO v_student_id FROM public.profiles WHERE role_code = 'student' LIMIT 1;
  IF v_student_id IS NULL THEN
    RETURN 0;
  END IF;

  SELECT count(*) INTO v_completed_sessions FROM public.student_session_progress WHERE status = 'completed';
  SELECT count(*) INTO v_verified_practicals FROM public.practical_submissions WHERE status = 'fully_verified';
  SELECT count(*) INTO v_submitted_practicals FROM public.practical_submissions WHERE status <> 'not_submitted';
  SELECT count(*) INTO v_logs_count FROM public.daily_learning_logs;
  SELECT count(*) INTO v_memories_count FROM public.weekly_memories WHERE is_captured = true;

  IF v_logs_count >= 1 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'first_daily_log', 'First Field Note', 'Recorded your very first daily psychology learning reflection.', 'reflection', 'book-open')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_logs_count >= 10 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'ten_daily_logs', 'Dedicated Chronicler', 'Logged 10 thoughtful study sessions in your Daily Learning Log.', 'reflection', 'feather')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_completed_sessions >= 1 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'first_session', 'Opening Chapter', 'Marked your first syllabus session as completed.', 'syllabus', 'sparkles')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_completed_sessions >= 6 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'quarter_syllabus', 'Quarter Journey', 'Completed 6 of 24 syllabus sessions with reflection notes.', 'syllabus', 'compass')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_completed_sessions >= 12 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'halfway_scholar', 'Midpoint Scholar', 'Reached the halfway mark across the 24-session syllabus.', 'syllabus', 'sun')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_completed_sessions >= 24 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'full_syllabus', 'Syllabus Complete', 'Completed all 24 sessions across all 6 Foundations of Psychology.', 'milestone', 'graduation-cap')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_submitted_practicals >= 1 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'first_submission', 'First Empirical Step', 'Completed Stage 1 self-verification and submitted your first practical evidence.', 'practical', 'file-check')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_verified_practicals >= 1 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'first_verified_practical', 'Double-Verified Practitioner', 'Earned your first Stage 2 professor approval on a practical exercise.', 'practical', 'shield-check')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_verified_practicals >= 5 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'five_verified_practicals', 'Rigorous Researcher', 'Achieved full double verification on 5 practical exercises.', 'practical', 'award')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_memories_count >= 1 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'first_weekly_memory', 'Capture & There You Are!', 'Preserved your first weekly memory page with reflection and intention.', 'weekly_memory', 'camera')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  IF v_memories_count >= 6 THEN
    INSERT INTO public.achievements (student_id, badge_code, title, description, category, icon_name)
    VALUES (v_student_id, 'six_weekly_memories', 'Memory Archivist', 'Captured 6 weeks of academic growth and proud moments.', 'weekly_memory', 'flower')
    ON CONFLICT (badge_code) DO NOTHING;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted := v_inserted + v_row_count;
  END IF;

  RETURN v_inserted;
END;
$$;

-- Restrict RPC execution strictly to authenticated sessions (never anon/PUBLIC)
REVOKE ALL ON FUNCTION public.student_submit_practical(UUID, DATE, TEXT, JSONB, TEXT, UUID[], BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.student_submit_practical(UUID, DATE, TEXT, JSONB, TEXT, UUID[], BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.professor_verify_practical(UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.professor_verify_practical(UUID, TEXT, JSONB, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.professor_approve_activity(UUID, public.activity_approval_status, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.professor_approve_activity(UUID, public.activity_approval_status, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.sync_student_achievements() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_student_achievements() TO authenticated, service_role;

-- Explicit schema & table grants (least-privilege for authenticated; full for service_role)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT UPDATE ON public.profiles TO authenticated;
GRANT INSERT, UPDATE ON public.student_session_progress TO authenticated;
GRANT INSERT, UPDATE ON public.student_topic_progress TO authenticated;
GRANT UPDATE ON public.practical_activities TO authenticated;
GRANT INSERT ON public.feedback TO authenticated;
GRANT INSERT, UPDATE ON public.daily_learning_logs TO authenticated;
GRANT INSERT, DELETE ON public.evidence_files TO authenticated;
GRANT INSERT, UPDATE ON public.weekly_memories TO authenticated;
GRANT INSERT, UPDATE ON public.weekly_reviews TO authenticated;
GRANT UPDATE ON public.achievements TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.jar_of_wins TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.future_self_letters TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_student() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_professor() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_authorized_member() TO authenticated, service_role;
