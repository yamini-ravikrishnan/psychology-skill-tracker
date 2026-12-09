-- ============================================================================
-- 001_schema.sql
-- Psychology Skill Tracker - Relational Database Schema & Integrity Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ROLES & PROFILES (Strict Two-Account Architecture)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  code TEXT PRIMARY KEY CHECK (code IN ('student', 'professor')),
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.roles (code, label, description) VALUES
  ('student', 'Student', 'Primary learner account with full access to own learning records, practical submissions, logs, memories, and personal tools.'),
  ('professor', 'Professor', 'Academic reviewer account with read access to student work, practical verification authority, feedback, and weekly acknowledgements.')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role_code TEXT NOT NULL REFERENCES public.roles(code),
  academic_title TEXT DEFAULT '',
  cohort_label TEXT DEFAULT 'Foundations of Psychology — 12-Week Programme',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mathematically guarantee at most ONE student and ONE professor can ever exist.
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_one_account_per_role
  ON public.profiles (role_code);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);

-- ----------------------------------------------------------------------------
-- 2. AUTHORITATIVE SYLLABUS HIERARCHY
--    Foundation -> Week -> Session -> Topics -> Learning Objectives
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.foundations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  foundation_number SMALLINT NOT NULL UNIQUE CHECK (foundation_number BETWEEN 1 AND 6),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  accent_theme TEXT NOT NULL DEFAULT 'sage',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.weeks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  foundation_id UUID NOT NULL REFERENCES public.foundations(id) ON DELETE CASCADE,
  week_number SMALLINT NOT NULL UNIQUE CHECK (week_number BETWEEN 1 AND 12),
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weeks_foundation ON public.weeks (foundation_id);

CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_id UUID NOT NULL REFERENCES public.weeks(id) ON DELETE CASCADE,
  foundation_id UUID NOT NULL REFERENCES public.foundations(id) ON DELETE CASCADE,
  session_number SMALLINT NOT NULL UNIQUE CHECK (session_number BETWEEN 1 AND 24),
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_week ON public.sessions (week_id);
CREATE INDEX IF NOT EXISTS idx_sessions_foundation ON public.sessions (foundation_id);

CREATE TABLE IF NOT EXISTS public.session_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  sort_order SMALLINT NOT NULL,
  title TEXT NOT NULL,
  UNIQUE (session_id, sort_order)
);

CREATE INDEX IF NOT EXISTS idx_session_topics_session ON public.session_topics (session_id);

CREATE TABLE IF NOT EXISTS public.learning_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  sort_order SMALLINT NOT NULL,
  objective_text TEXT NOT NULL,
  is_syllabus_derived BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (session_id, sort_order)
);

CREATE INDEX IF NOT EXISTS idx_learning_objectives_session ON public.learning_objectives (session_id);

-- ----------------------------------------------------------------------------
-- 3. STUDENT SESSION & TOPIC PROGRESS (Student-Owned Learning Records)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.session_progress_status AS ENUM (
    'not_started',
    'in_progress',
    'completed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.student_session_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.session_progress_status NOT NULL DEFAULT 'not_started',
  personal_notes TEXT NOT NULL DEFAULT '',
  target_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL UNIQUE REFERENCES public.session_topics(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_understood BOOLEAN NOT NULL DEFAULT false,
  confidence_note TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.session_completion_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  previous_status public.session_progress_status,
  new_status public.session_progress_status NOT NULL,
  notes_excerpt TEXT NOT NULL DEFAULT '',
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_session_history_session ON public.session_completion_history (session_id, changed_at DESC);

-- ----------------------------------------------------------------------------
-- 4. PRACTICAL ACTIVITIES & MANDATORY DOUBLE VERIFICATION
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.activity_approval_status AS ENUM (
    'awaiting_professor_approval',
    'approved_by_professor',
    'revision_requested'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.practical_status AS ENUM (
    'not_submitted',
    'submitted',
    'awaiting_professor_review',
    'revision_required',
    'resubmitted',
    'fully_verified'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.practical_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  is_proposed BOOLEAN NOT NULL DEFAULT true,
  approval_status public.activity_approval_status NOT NULL DEFAULT 'awaiting_professor_approval',
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  professor_activity_notes TEXT NOT NULL DEFAULT '',
  proposed_assessment_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  self_checklist_template JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_practical_activities_session ON public.practical_activities (session_id);

CREATE TABLE IF NOT EXISTS public.practical_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL UNIQUE REFERENCES public.practical_activities(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.practical_status NOT NULL DEFAULT 'not_submitted',
  current_version INTEGER NOT NULL DEFAULT 0 CHECK (current_version >= 0),
  latest_submitted_at TIMESTAMPTZ,
  latest_reviewed_at TIMESTAMPTZ,
  fully_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_practical_submissions_status ON public.practical_submissions (status);

CREATE TABLE IF NOT EXISTS public.submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.practical_submissions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  summary_notes TEXT NOT NULL DEFAULT '',
  completion_date DATE,
  status_at_version public.practical_status NOT NULL,
  submitted_by UUID NOT NULL REFERENCES public.profiles(id),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_submission_versions_sub ON public.submission_versions (submission_id, version_number DESC);

-- Stage 1: Student Self-Verification
CREATE TABLE IF NOT EXISTS public.student_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.practical_submissions(id) ON DELETE CASCADE,
  version_id UUID NOT NULL UNIQUE REFERENCES public.submission_versions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id),
  completion_date DATE NOT NULL,
  self_assessment_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  reflection TEXT NOT NULL CHECK (length(trim(reflection)) >= 10),
  confirmed_ready BOOLEAN NOT NULL DEFAULT true CHECK (confirmed_ready = true),
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stage 2: Professor Verification
CREATE TABLE IF NOT EXISTS public.professor_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.practical_submissions(id) ON DELETE CASCADE,
  version_id UUID NOT NULL UNIQUE REFERENCES public.submission_versions(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES public.profiles(id),
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'revision_required')),
  criteria_evaluation JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback_summary TEXT NOT NULL CHECK (length(trim(feedback_summary)) >= 5),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID REFERENCES public.practical_submissions(id) ON DELETE CASCADE,
  version_id UUID REFERENCES public.submission_versions(id) ON DELETE SET NULL,
  session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id),
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('approval', 'revision_request', 'general_guidance', 'weekly_note')),
  comment_text TEXT NOT NULL CHECK (length(trim(comment_text)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_submission ON public.feedback (submission_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. DAILY LEARNING LOG + AUTOMATIC EDIT HISTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_learning_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  log_date DATE NOT NULL,
  skill_topic TEXT NOT NULL CHECK (length(trim(skill_topic)) >= 2),
  activities_performed TEXT NOT NULL DEFAULT '',
  concepts_understood TEXT NOT NULL DEFAULT '',
  difficulties_encountered TEXT NOT NULL DEFAULT '',
  practice_duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (practice_duration_minutes >= 0 AND practice_duration_minutes <= 1440),
  personal_reflection TEXT NOT NULL DEFAULT '',
  edit_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON public.daily_learning_logs (log_date DESC);

CREATE TABLE IF NOT EXISTS public.daily_learning_log_edits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id UUID NOT NULL REFERENCES public.daily_learning_logs(id) ON DELETE CASCADE,
  edit_number INTEGER NOT NULL,
  previous_snapshot JSONB NOT NULL,
  edited_by UUID NOT NULL REFERENCES public.profiles(id),
  edited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (log_id, edit_number)
);

CREATE INDEX IF NOT EXISTS idx_daily_log_edits_log ON public.daily_learning_log_edits (log_id, edit_number DESC);

-- ----------------------------------------------------------------------------
-- 6. PRIVATE EVIDENCE FILES (Signed URLs Only - Never Public)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.evidence_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  activity_id UUID REFERENCES public.practical_activities(id) ON DELETE SET NULL,
  submission_id UUID REFERENCES public.practical_submissions(id) ON DELETE SET NULL,
  version_id UUID REFERENCES public.submission_versions(id) ON DELETE SET NULL,
  daily_log_id UUID REFERENCES public.daily_learning_logs(id) ON DELETE CASCADE,
  weekly_memory_id UUID, -- FK added after weekly_memories is created
  evidence_category TEXT NOT NULL CHECK (evidence_category IN ('practical_evidence', 'certificate', 'assignment', 'image', 'pdf_document', 'daily_log', 'weekly_memory')),
  storage_bucket TEXT NOT NULL DEFAULT 'academic-evidence',
  storage_path TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640),
  caption TEXT NOT NULL DEFAULT '',
  is_preserved_version BOOLEAN NOT NULL DEFAULT false,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_evidence_submission ON public.evidence_files (submission_id);
CREATE INDEX IF NOT EXISTS idx_evidence_session ON public.evidence_files (session_id);
CREATE INDEX IF NOT EXISTS idx_evidence_log ON public.evidence_files (daily_log_id);
CREATE INDEX IF NOT EXISTS idx_evidence_memory ON public.evidence_files (weekly_memory_id);

-- ----------------------------------------------------------------------------
-- 7. WEEKLY COMPLETION CORNER: "CAPTURE & THERE YOU ARE!"
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weekly_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_id UUID NOT NULL UNIQUE REFERENCES public.weeks(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_description TEXT NOT NULL DEFAULT '',
  something_learned TEXT NOT NULL DEFAULT '',
  proud_moment TEXT NOT NULL DEFAULT '',
  personal_reflection TEXT NOT NULL DEFAULT '',
  next_week_intention TEXT NOT NULL DEFAULT '',
  is_captured BOOLEAN NOT NULL DEFAULT false,
  captured_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE public.evidence_files
    ADD CONSTRAINT fk_evidence_weekly_memory
    FOREIGN KEY (weekly_memory_id) REFERENCES public.weekly_memories(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.weekly_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekly_memory_id UUID NOT NULL UNIQUE REFERENCES public.weekly_memories(id) ON DELETE CASCADE,
  week_id UUID NOT NULL UNIQUE REFERENCES public.weeks(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'acknowledged' CHECK (status IN ('pending_review', 'acknowledged', 'needs_reflection')),
  professor_note TEXT NOT NULL DEFAULT '',
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. MOTIVATIONAL & PERSONAL REFLECTION FEATURES (ALL 8 FUN FEATURES)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('syllabus', 'practical', 'reflection', 'weekly_memory', 'milestone')),
  icon_name TEXT NOT NULL DEFAULT 'award',
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  celebrated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.jar_of_wins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  win_title TEXT NOT NULL CHECK (length(trim(win_title)) >= 2),
  win_note TEXT NOT NULL DEFAULT '',
  star_color TEXT NOT NULL DEFAULT 'antique_gold' CHECK (star_color IN ('antique_gold', 'dusty_rose', 'sage', 'cream')),
  related_week_id UUID REFERENCES public.weeks(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.future_self_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) >= 2),
  letter_body TEXT NOT NULL CHECK (length(trim(letter_body)) >= 5),
  written_date DATE NOT NULL DEFAULT CURRENT_DATE,
  revisit_date DATE NOT NULL,
  mood_tag TEXT NOT NULL DEFAULT 'hopeful',
  opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.daily_boost_quotes (
  id SERIAL PRIMARY KEY,
  quote_text TEXT NOT NULL,
  attribution TEXT NOT NULL,
  theme_tag TEXT NOT NULL DEFAULT 'psychology'
);

-- ----------------------------------------------------------------------------
-- 9. TAMPER-EVIDENT AUDIT TRAIL
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT CHECK (actor_role IN ('student', 'professor', 'system')),
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_created ON public.audit_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_entity ON public.audit_events (entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 10. TRIGGERS FOR TIMESTAMPS, EDIT HISTORY, SESSION HISTORY & INTEGRITY
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_session_progress_updated_at ON public.student_session_progress;
CREATE TRIGGER trg_session_progress_updated_at
  BEFORE UPDATE ON public.student_session_progress
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_practical_activities_updated_at ON public.practical_activities;
CREATE TRIGGER trg_practical_activities_updated_at
  BEFORE UPDATE ON public.practical_activities
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_practical_submissions_updated_at ON public.practical_submissions;
CREATE TRIGGER trg_practical_submissions_updated_at
  BEFORE UPDATE ON public.practical_submissions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_weekly_memories_updated_at ON public.weekly_memories;
CREATE TRIGGER trg_weekly_memories_updated_at
  BEFORE UPDATE ON public.weekly_memories
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_weekly_reviews_updated_at ON public.weekly_reviews;
CREATE TRIGGER trg_weekly_reviews_updated_at
  BEFORE UPDATE ON public.weekly_reviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Prevent changing profile role_code, email, or activation status from client sessions
CREATE OR REPLACE FUNCTION public.protect_profile_role_and_email()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.role_code IS DISTINCT FROM OLD.role_code THEN
      RAISE EXCEPTION 'Security violation: role_code cannot be altered by users.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Security violation: profile email cannot be altered by users.';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Security violation: account activation status cannot be altered by users.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role_and_email();

-- Restrict client updates on achievements strictly to celebrated_at
CREATE OR REPLACE FUNCTION public.protect_achievement_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF (NEW.student_id, NEW.badge_code, NEW.title, NEW.description, NEW.category, NEW.icon_name, NEW.earned_at)
       IS DISTINCT FROM
       (OLD.student_id, OLD.badge_code, OLD.title, OLD.description, OLD.category, OLD.icon_name, OLD.earned_at)
    THEN
      RAISE EXCEPTION 'Security violation: achievement metadata is server-authored and immutable.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_achievement_columns ON public.achievements;
CREATE TRIGGER trg_protect_achievement_columns
  BEFORE UPDATE ON public.achievements
  FOR EACH ROW EXECUTE FUNCTION public.protect_achievement_columns();

-- Audit deletion of unpreserved draft attachments
CREATE OR REPLACE FUNCTION public.record_unpreserved_evidence_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    coalesce(auth.uid(), OLD.uploader_id),
    'student',
    'draft_evidence_removed',
    'evidence_file',
    OLD.id,
    format('Removed unpreserved file "%s"', OLD.original_filename),
    jsonb_build_object('category', OLD.evidence_category, 'storage_path', OLD.storage_path)
  );
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_evidence_delete ON public.evidence_files;
CREATE TRIGGER trg_audit_evidence_delete
  AFTER DELETE ON public.evidence_files
  FOR EACH ROW EXECUTE FUNCTION public.record_unpreserved_evidence_deletion();

-- Automatic Session Completion History Trigger
CREATE OR REPLACE FUNCTION public.record_session_completion_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.session_completion_history (
      session_id, student_id, previous_status, new_status, notes_excerpt
    ) VALUES (
      NEW.session_id,
      NEW.student_id,
      CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE NULL END,
      NEW.status,
      left(coalesce(NEW.personal_notes, ''), 240)
    );

    INSERT INTO public.audit_events (
      actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
    ) VALUES (
      NEW.student_id,
      'student',
      'session_status_changed',
      'session',
      NEW.session_id,
      format('Session progress marked %s', NEW.status),
      jsonb_build_object('previous_status', CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE NULL END, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_session_completion_history ON public.student_session_progress;
CREATE TRIGGER trg_session_completion_history
  AFTER INSERT OR UPDATE ON public.student_session_progress
  FOR EACH ROW EXECUTE FUNCTION public.record_session_completion_history();

-- Automatic Daily Learning Log Edit History Trigger
CREATE OR REPLACE FUNCTION public.record_daily_log_edit_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_edit_num INTEGER;
BEGIN
  IF (OLD.skill_topic, OLD.activities_performed, OLD.concepts_understood, OLD.difficulties_encountered, OLD.practice_duration_minutes, OLD.personal_reflection, OLD.log_date, OLD.session_id)
     IS DISTINCT FROM
     (NEW.skill_topic, NEW.activities_performed, NEW.concepts_understood, NEW.difficulties_encountered, NEW.practice_duration_minutes, NEW.personal_reflection, NEW.log_date, NEW.session_id)
  THEN
    next_edit_num := OLD.edit_count + 1;
    NEW.edit_count := next_edit_num;
    NEW.updated_at := now();

    INSERT INTO public.daily_learning_log_edits (
      log_id, edit_number, previous_snapshot, edited_by
    ) VALUES (
      OLD.id,
      next_edit_num,
      jsonb_build_object(
        'log_date', OLD.log_date,
        'session_id', OLD.session_id,
        'skill_topic', OLD.skill_topic,
        'activities_performed', OLD.activities_performed,
        'concepts_understood', OLD.concepts_understood,
        'difficulties_encountered', OLD.difficulties_encountered,
        'practice_duration_minutes', OLD.practice_duration_minutes,
        'personal_reflection', OLD.personal_reflection,
        'updated_at', OLD.updated_at
      ),
      coalesce(auth.uid(), OLD.student_id)
    );

    INSERT INTO public.audit_events (
      actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
    ) VALUES (
      coalesce(auth.uid(), OLD.student_id),
      'student',
      'daily_log_edited',
      'daily_learning_log',
      OLD.id,
      format('Edited daily log entry for "%s" (edit #%s)', NEW.skill_topic, next_edit_num),
      jsonb_build_object('edit_number', next_edit_num)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_daily_log_edit_history ON public.daily_learning_logs;
CREATE TRIGGER trg_daily_log_edit_history
  BEFORE UPDATE ON public.daily_learning_logs
  FOR EACH ROW EXECUTE FUNCTION public.record_daily_log_edit_history();

-- Double Verification Integrity Trigger on practical_submissions
CREATE OR REPLACE FUNCTION public.enforce_double_verification_state()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
  has_student_verif BOOLEAN;
  has_prof_approval BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role_code INTO caller_role FROM public.profiles WHERE id = auth.uid() AND is_active = true;

  IF caller_role = 'student' THEN
    IF NEW.status IN ('fully_verified', 'revision_required') THEN
      RAISE EXCEPTION 'Security violation: students cannot mark practicals as %.', NEW.status;
    END IF;
    IF TG_OP = 'UPDATE' AND (NEW.latest_reviewed_at IS DISTINCT FROM OLD.latest_reviewed_at OR NEW.fully_verified_at IS DISTINCT FROM OLD.fully_verified_at) THEN
      RAISE EXCEPTION 'Security violation: students cannot modify professor review timestamps.';
    END IF;
  END IF;

  IF NEW.status = 'fully_verified' THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.student_verifications sv
      JOIN public.submission_versions v ON v.id = sv.version_id
      WHERE v.submission_id = NEW.id
        AND v.version_number = NEW.current_version
        AND sv.confirmed_ready = true
    ) INTO has_student_verif;

    SELECT EXISTS (
      SELECT 1
      FROM public.professor_verifications pv
      JOIN public.submission_versions v ON v.id = pv.version_id
      WHERE v.submission_id = NEW.id
        AND v.version_number = NEW.current_version
        AND pv.decision = 'approved'
    ) INTO has_prof_approval;

    IF NOT (has_student_verif AND has_prof_approval) THEN
      RAISE EXCEPTION 'Double verification invariant failed: both confirmed student self-verification and professor approval for the latest version are required.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_double_verification ON public.practical_submissions;
CREATE TRIGGER trg_enforce_double_verification
  BEFORE INSERT OR UPDATE ON public.practical_submissions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_double_verification_state();
