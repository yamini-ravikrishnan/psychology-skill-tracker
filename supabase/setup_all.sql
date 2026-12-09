-- ============================================================================
-- Psychology Skill Tracker - Combined Fresh-Project Setup SQL
-- Generated from supabase/migrations/001..004
-- Run this single file once in a fresh Supabase SQL Editor.
-- ============================================================================

-- >>> BEGIN 001_schema.sql <<<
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
-- >>> END 001_schema.sql <<<

-- >>> BEGIN 002_rls_and_rpcs.sql <<<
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
-- >>> END 002_rls_and_rpcs.sql <<<

-- >>> BEGIN 003_storage.sql <<<
-- ============================================================================
-- 003_storage.sql
-- Private Supabase Storage Bucket & Policies (No Public URLs)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'academic-evidence',
  'academic-evidence',
  false,
  15728640, -- 15 MB per file
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Only the two authorised accounts (student and professor) can sign/read files
DROP POLICY IF EXISTS "storage_select_authorized" ON storage.objects;
CREATE POLICY "storage_select_authorized"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'academic-evidence'
  AND public.is_authorized_member()
);

-- Only the student can upload private evidence or weekly memory photographs
DROP POLICY IF EXISTS "storage_insert_student_only" ON storage.objects;
CREATE POLICY "storage_insert_student_only"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'academic-evidence'
  AND public.is_student()
  AND (storage.foldername(name))[1] IN ('practical', 'logs', 'memories')
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Student can delete only files not yet locked into a preserved submission version
DROP POLICY IF EXISTS "storage_delete_student_unpreserved" ON storage.objects;
CREATE POLICY "storage_delete_student_unpreserved"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'academic-evidence'
  AND public.is_student()
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND NOT EXISTS (
    SELECT 1 FROM public.evidence_files ef
    WHERE ef.storage_path = storage.objects.name
      AND ef.is_preserved_version = true
  )
);
-- >>> END 003_storage.sql <<<

-- >>> BEGIN 004_seed_syllabus.sql <<<
-- ============================================================================
-- 004_seed_syllabus.sql
-- Authoritative Syllabus Seed (Verbatim from "syllabus for yamini.docx")
-- 6 Foundations | 12 Weeks | 24 Sessions | Exact Topic Wording
-- Plus Proposed Practical Activities (Explicitly marked Awaiting Professor Approval)
-- ============================================================================

DO $$
DECLARE
  f1 UUID; f2 UUID; f3 UUID; f4 UUID; f5 UUID; f6 UUID;
  w1 UUID; w2 UUID; w3 UUID; w4 UUID; w5 UUID; w6 UUID;
  w7 UUID; w8 UUID; w9 UUID; w10 UUID; w11 UUID; w12 UUID;
  s_id UUID;
BEGIN
  -- --------------------------------------------------------------------------
  -- 6 FOUNDATIONS (Original Names Preserved)
  -- --------------------------------------------------------------------------
  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (1, 'FOUNDATION 1: INTRODUCTION TO PSYCHOLOGY', 'Origins, schools of thought, scientific methods, and research ethics in psychology.', 'sage')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f1;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (2, 'FOUNDATION 2: BIOLOGICAL BASIS OF BEHAVIOUR', 'Brain anatomy, neural communication, sensory systems, perception, and consciousness.', 'dusty_rose')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f2;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (3, 'FOUNDATION 3: COGNITIVE PSYCHOLOGY', 'Conditioning, observational learning, memory systems, thinking, and intelligence.', 'antique_gold')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f3;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (4, 'FOUNDATION 4: HUMAN DEVELOPMENT AND PERSONALITY', 'Lifespan human development, classic developmental theories, and personality frameworks.', 'sage')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f4;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (5, 'FOUNDATION 5: EMOTIONAL AND SOCIAL PSYCHOLOGY', 'Motivation, emotion theories, social influence, group dynamics, and relationships.', 'dusty_rose')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f5;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (6, 'FOUNDATION 6: MENTAL HEALTH AND APPLIED PSYCHOLOGY', 'Psychological disorders, mental well-being, counselling approaches, and applied psychology.', 'antique_gold')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f6;

  -- --------------------------------------------------------------------------
  -- 12 WEEKS (Original Titles Preserved)
  -- --------------------------------------------------------------------------
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f1, 1, 'Week 1 – Understanding Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w1;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f1, 2, 'Week 2 – Methods of Psychological Research') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w2;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f2, 3, 'Week 3 – Brain and Nervous System') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w3;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f2, 4, 'Week 4 – Sensation, Perception and Consciousness') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w4;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f3, 5, 'Week 5 – Learning and Conditioning') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w5;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f3, 6, 'Week 6 – Memory, Thinking and Intelligence') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w6;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f4, 7, 'Week 7 – Developmental Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w7;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f4, 8, 'Week 8 – Personality Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w8;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f5, 9, 'Week 9 – Motivation and Emotion') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w9;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f5, 10, 'Week 10 – Social Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w10;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f6, 11, 'Week 11 – Abnormal Psychology and Mental Health') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w11;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f6, 12, 'Week 12 – Introduction to Counselling and Applied Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w12;

  -- Helper pattern: for idempotency on re-runs, insert session & skip children if topics already exist
  -- --------------------------------------------------------------------------
  -- SESSION 1
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w1, f1, 1, 'Session 1: What is Psychology?')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of psychology'),
      (s_id, 2, 'Psychology as a science'),
      (s_id, 3, 'Goals of psychology'),
      (s_id, 4, 'Historical development'),
      (s_id, 5, 'Psychology versus common sense'),
      (s_id, 6, 'Major applications of psychology');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Define psychology accurately as the scientific study of behaviour and mental processes.'),
      (s_id, 2, 'Distinguish empirical psychological claims from everyday common-sense assumptions.'),
      (s_id, 3, 'Explain the core goals of psychology (describe, explain, predict, and apply/influence) across major domains.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Common Sense vs. Empirical Psychology Audit',
      'Proposed practical exercise comparing common psychological myths against empirical evidence and the four goals of psychology.',
      'Select three widely held common-sense beliefs about human behaviour. For each belief, state how a psychologist would scientifically test it and map which goals of psychology apply. Upload a structured reflection sheet (PDF or image).',
      true, 'awaiting_professor_approval',
      '["Clear distinction between folk belief and scientific psychology", "Accurate application of psychology goals", "Coherent real-world application examples"]'::jsonb,
      '["Compared at least 3 everyday assumptions with scientific framing", "Included the goals of psychology", "Uploaded readable supporting evidence"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 2
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w1, f1, 2, 'Session 2: Schools of Psychological Thought')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Structuralism – Wilhelm Wundt'),
      (s_id, 2, 'Functionalism – William James'),
      (s_id, 3, 'Psychoanalysis – Sigmund Freud'),
      (s_id, 4, 'Behaviourism – John B. Watson and B. F. Skinner'),
      (s_id, 5, 'Gestalt Psychology – Max Wertheimer'),
      (s_id, 6, 'Humanistic Psychology – Carl Rogers and Abraham Maslow'),
      (s_id, 7, 'Cognitive Revolution'),
      (s_id, 8, 'Contemporary perspectives');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Compare the foundational schools of psychological thought and their key pioneers.'),
      (s_id, 2, 'Trace the historical shift from introspection and behaviourism to the cognitive revolution and contemporary perspectives.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Multi-School Case Perspective Matrix',
      'Proposed exercise analysing a single human behaviour scenario through classical and contemporary psychological schools.',
      'Take one everyday scenario (e.g., exam anxiety or habit change) and write brief analyses from at least 5 schools listed in Session 2. Upload your completed matrix or diagram.',
      true, 'awaiting_professor_approval',
      '["Accurate attribution of theorists to schools", "Distinct lens demonstrated for each school", "Integration with contemporary perspectives"]'::jsonb,
      '["Covered at least 5 schools accurately", "Named primary theorists correctly", "Attached completed visual or written matrix"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 3
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w2, f1, 3, 'Session 3: How Psychologists Study Human Behaviour')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Scientific method'),
      (s_id, 2, 'Observation'),
      (s_id, 3, 'Experimental method'),
      (s_id, 4, 'Correlational research'),
      (s_id, 5, 'Survey method'),
      (s_id, 6, 'Case study'),
      (s_id, 7, 'Cross-sectional and longitudinal research');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain the steps of the scientific method in psychological inquiry.'),
      (s_id, 2, 'Evaluate strengths and limitations of observational, experimental, correlational, survey, case study, and developmental designs.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Research Design Selection Blueprint',
      'Proposed exercise matching real psychological questions to appropriate research methods.',
      'Draft 4 psychological research questions and select the best-fit design (observation, experiment, survey, case study, cross-sectional, or longitudinal) with a rationale and limitations.',
      true, 'awaiting_professor_approval',
      '["Appropriate method matched to research question", "Strengths and limitations articulated", "Scientific method stages clearly sequenced"]'::jsonb,
      '["Designed 4 distinct research scenarios", "Justified each method choice", "Identified one limitation per method"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 4
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w2, f1, 4, 'Session 4: Research Ethics and Scientific Thinking')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Independent and dependent variables'),
      (s_id, 2, 'Hypothesis formulation'),
      (s_id, 3, 'Sampling'),
      (s_id, 4, 'Reliability and validity'),
      (s_id, 5, 'Informed consent'),
      (s_id, 6, 'Confidentiality'),
      (s_id, 7, 'Research bias'),
      (s_id, 8, 'Correlation versus causation');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Formulate testable hypotheses identifying independent and dependent variables, sampling strategy, reliability, and validity.'),
      (s_id, 2, 'Apply core research ethics (informed consent, confidentiality) and distinguish correlation from causation.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Ethical Protocol & Hypothesis Review',
      'Proposed exercise constructing a mini experimental proposal with ethical safeguards and bias checks.',
      'Write a 1-page study protocol specifying hypothesis, IV/DV, sampling method, informed consent & confidentiality safeguards, and potential confounds/biases.',
      true, 'awaiting_professor_approval',
      '["Clear operationalised IV and DV", "Explicit informed consent and confidentiality plan", "Sound distinction between correlation and causation"]'::jsonb,
      '["Stated clear hypothesis with IV and DV", "Addressed reliability, validity, and sampling", "Included ethics checklist"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 5
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w3, f2, 5, 'Session 5: The Human Brain')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Structure and functions of the brain'),
      (s_id, 2, 'Cerebrum and cerebellum'),
      (s_id, 3, 'Brainstem'),
      (s_id, 4, 'Frontal, parietal, temporal and occipital lobes'),
      (s_id, 5, 'Limbic system'),
      (s_id, 6, 'Amygdala and hippocampus'),
      (s_id, 7, 'Prefrontal cortex');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Identify major brain regions including the four cortical lobes, brainstem, cerebellum, and limbic structures.'),
      (s_id, 2, 'Connect structures such as the amygdala, hippocampus, and prefrontal cortex to everyday human behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Annotated Cortical & Limbic Brain Atlas',
      'Proposed visual mapping activity linking brain anatomy to real behavioural vignettes.',
      'Create a hand-drawn or digitally annotated diagram labelling all Session 5 structures and pair each with one concrete behavioural function.',
      true, 'awaiting_professor_approval',
      '["Accurate anatomical labelling of all required regions", "Correct functional description per region", "Clear behavioural illustration for limbic and prefrontal areas"]'::jsonb,
      '["Labelled all 4 lobes, brainstem, and cerebellum", "Included amygdala, hippocampus, and prefrontal cortex", "Uploaded crisp diagram image or PDF"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 6
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w3, f2, 6, 'Session 6: Nervous System and Neurotransmitters')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Neurons'),
      (s_id, 2, 'Synaptic transmission'),
      (s_id, 3, 'Central nervous system'),
      (s_id, 4, 'Peripheral nervous system'),
      (s_id, 5, 'Autonomic nervous system'),
      (s_id, 6, 'Sympathetic and parasympathetic systems'),
      (s_id, 7, 'Introduction to neurotransmitters');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Describe neuronal structure and the sequence of synaptic transmission.'),
      (s_id, 2, 'Contrast central, peripheral, autonomic, sympathetic, and parasympathetic divisions and key neurotransmitter roles.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Synapse & Autonomic Response Case Trace',
      'Proposed activity tracing sympathetic arousal, parasympathetic recovery, and synaptic communication.',
      'Diagram a neuron and synapse, then trace a real stress-and-recovery episode showing sympathetic vs. parasympathetic activation and key neurotransmitter involvement.',
      true, 'awaiting_professor_approval',
      '["Accurate sequence of synaptic transmission", "Clear contrast between sympathetic and parasympathetic responses", "Correct introductory neurotransmitter roles"]'::jsonb,
      '["Illustrated neuron and synaptic cleft", "Contrasted sympathetic and parasympathetic effects", "Reviewed major neurotransmitters"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 7
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w4, f2, 7, 'Session 7: Sensation and Perception')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Sensory systems'),
      (s_id, 2, 'Vision and hearing'),
      (s_id, 3, 'Sensory thresholds'),
      (s_id, 4, 'Perceptual organisation'),
      (s_id, 5, 'Gestalt principles'),
      (s_id, 6, 'Depth perception'),
      (s_id, 7, 'Optical illusions');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate sensation from perception and explain sensory thresholds in vision and hearing.'),
      (s_id, 2, 'Apply Gestalt principles and depth cues to interpret everyday perception and optical illusions.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Gestalt & Illusion Field Observation Portfolio',
      'Proposed visual perception exercise documenting Gestalt principles and illusions in daily environments.',
      'Photograph or sketch 4 real-world examples illustrating Gestalt principles (proximity, similarity, closure, figure-ground) and analyse one classic optical illusion.',
      true, 'awaiting_professor_approval',
      '["Accurate identification of Gestalt principles", "Insightful perceptual explanation of chosen illusion", "Clear distinction between sensory input and perceptual interpretation"]'::jsonb,
      '["Captured 4 Gestalt examples", "Explained depth cues or thresholds", "Analysed an optical illusion"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 8
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w4, f2, 8, 'Session 8: Attention and States of Consciousness')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Selective attention'),
      (s_id, 2, 'Divided attention'),
      (s_id, 3, 'Inattentional blindness'),
      (s_id, 4, 'Sleep and dreaming'),
      (s_id, 5, 'Circadian rhythm'),
      (s_id, 6, 'Biological rhythms'),
      (s_id, 7, 'Introduction to altered states of consciousness');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain selective attention, divided attention limits, and inattentional blindness.'),
      (s_id, 2, 'Describe sleep architecture, circadian and biological rhythms, and altered states of consciousness.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      '3-Day Circadian & Attention Self-Audit',
      'Proposed observational log tracking focus windows, multitasking limits, and sleep-wake rhythm.',
      'Record 3 days of sleep times, energy peaks, and one divided-attention experiment, connecting observations to circadian rhythm and selective attention concepts.',
      true, 'awaiting_professor_approval',
      '["Accurate linkage to circadian and biological rhythms", "Evidence-based reflection on selective vs. divided attention", "Respectful framing of altered states concepts"]'::jsonb,
      '["Logged 3 days of circadian observations", "Tested divided vs. selective attention", "Uploaded summary log"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 9
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w5, f3, 9, 'Session 9: How Humans Learn')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of learning'),
      (s_id, 2, 'Classical conditioning – Ivan Pavlov'),
      (s_id, 3, 'Operant conditioning – B. F. Skinner'),
      (s_id, 4, 'Reinforcement'),
      (s_id, 5, 'Punishment'),
      (s_id, 6, 'Extinction'),
      (s_id, 7, 'Stimulus generalisation and discrimination');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish classical conditioning (Pavlov) from operant conditioning (Skinner).'),
      (s_id, 2, 'Apply reinforcement, punishment, extinction, stimulus generalisation, and discrimination to behavioural examples.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Conditioning & Reinforcement Diagramming Lab',
      'Proposed practical distinguishing classical US/UR/CS/CR pairs from operant reinforcement/punishment contingencies.',
      'Construct 2 classical conditioning diagrams (identifying US, UR, CS, CR, generalisation/extinction) and a 2x2 operant conditioning matrix with personal examples.',
      true, 'awaiting_professor_approval',
      '["Correct US/UR/CS/CR mapping", "Accurate positive vs. negative reinforcement and punishment distinction", "Clear explanation of extinction and generalisation"]'::jsonb,
      '["Completed classical conditioning diagrams", "Completed 2x2 operant matrix", "Checked terminology precision"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 10
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w5, f3, 10, 'Session 10: Other Theories of Learning')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Observational learning – Albert Bandura'),
      (s_id, 2, 'Social learning theory'),
      (s_id, 3, 'Modelling and imitation'),
      (s_id, 4, 'Insight learning'),
      (s_id, 5, 'Trial-and-error learning'),
      (s_id, 6, 'Habit formation'),
      (s_id, 7, 'Behaviour modification');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain Bandura''s observational and social learning theory including modelling and imitation.'),
      (s_id, 2, 'Compare insight learning, trial-and-error learning, habit formation, and ethical behaviour modification strategies.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Personal Habit Modification Plan',
      'Proposed self-applied behaviour modification design using cue-routine-reward and social learning principles.',
      'Design a constructive 1-week habit plan for a study skill, incorporating Bandura''s modelling principles and positive behaviour modification cues.',
      true, 'awaiting_professor_approval',
      '["Sound application of habit formation principles", "Inclusion of observational/modelling factors", "Measurable, humane behaviour modification steps"]'::jsonb,
      '["Defined target study habit clearly", "Applied social learning and habit cues", "Attached plan document"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 11
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w6, f3, 11, 'Session 11: Understanding Memory')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Information-processing model'),
      (s_id, 2, 'Sensory memory'),
      (s_id, 3, 'Short-term memory'),
      (s_id, 4, 'Working memory'),
      (s_id, 5, 'Long-term memory'),
      (s_id, 6, 'Encoding, storage and retrieval'),
      (s_id, 7, 'Forgetting theories'),
      (s_id, 8, 'Memory improvement');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Trace information flow across sensory, short-term, working, and long-term memory systems.'),
      (s_id, 2, 'Explain encoding, storage, retrieval, major forgetting theories, and evidence-based memory improvement techniques.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Mnemonic & Retrieval Practice Mini-Experiment',
      'Proposed practical testing elaborative encoding and spaced retrieval on psychology terminology.',
      'Compare rote rereading vs. elaborative/mnemonic retrieval on two sets of 10 terms, record recall accuracy, and interpret results via forgetting theories.',
      true, 'awaiting_professor_approval',
      '["Clear operationalisation of encoding strategies", "Accurate interpretation using memory models", "Honest documentation of recall data"]'::jsonb,
      '["Tested two study strategies", "Recorded recall scores", "Linked findings to encoding and forgetting theories"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 12
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w6, f3, 12, 'Session 12: Thinking and Intelligence')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Problem-solving'),
      (s_id, 2, 'Reasoning'),
      (s_id, 3, 'Decision-making'),
      (s_id, 4, 'Critical thinking'),
      (s_id, 5, 'Intelligence theories'),
      (s_id, 6, 'Fluid and crystallised intelligence'),
      (s_id, 7, 'Multiple intelligences'),
      (s_id, 8, 'Introduction to emotional intelligence');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Analyse problem-solving strategies, reasoning, decision-making biases, and critical thinking habits.'),
      (s_id, 2, 'Compare major theories of intelligence including fluid/crystallised, multiple intelligences, and emotional intelligence.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Decision-Making & Intelligence Theories Synthesis',
      'Proposed reflection applying critical thinking heuristics and contrasting intelligence frameworks.',
      'Analyse one recent complex decision for heuristics/biases, then create a comparative summary table of fluid/crystallised intelligence, multiple intelligences, and emotional intelligence.',
      true, 'awaiting_professor_approval',
      '["Accurate contrast of intelligence theories", "Insightful analysis of decision-making reasoning", "Clear critical thinking structure"]'::jsonb,
      '["Analysed a decision-making process", "Compared intelligence frameworks", "Uploaded synthesis table"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 13
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w7, f4, 13, 'Session 13: Understanding Human Development')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Nature versus nurture'),
      (s_id, 2, 'Prenatal development'),
      (s_id, 3, 'Infancy'),
      (s_id, 4, 'Childhood'),
      (s_id, 5, 'Adolescence'),
      (s_id, 6, 'Adulthood'),
      (s_id, 7, 'Ageing');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Evaluate the ongoing interaction of nature and nurture across human development.'),
      (s_id, 2, 'Outline key physical, cognitive, and psychosocial transitions from prenatal stages through ageing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Lifespan Developmental Milestones Map',
      'Proposed visual timeline spanning prenatal development through ageing with nature-nurture notes.',
      'Build an illustrated lifespan chart covering every stage in Session 13 and highlight one nature-nurture interaction at each stage.',
      true, 'awaiting_professor_approval',
      '["Complete coverage from prenatal stage to ageing", "Balanced nature-nurture synthesis", "Clarity of developmental transitions"]'::jsonb,
      '["Included all 6 lifespan stages", "Noted nature-nurture factors", "Attached timeline file"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 14
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w7, f4, 14, 'Session 14: Major Developmental Theories')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Jean Piaget – Cognitive Development'),
      (s_id, 2, 'Erik Erikson – Psychosocial Development'),
      (s_id, 3, 'Lev Vygotsky – Sociocultural Theory'),
      (s_id, 4, 'Lawrence Kohlberg – Moral Development'),
      (s_id, 5, 'John Bowlby – Attachment Theory');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Summarise and contrast the developmental frameworks of Piaget, Erikson, Vygotsky, Kohlberg, and Bowlby.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Developmental Theorists Case Interpretation',
      'Proposed multi-theorist vignette analysis applying all 5 developmental theories.',
      'Examine a child or adolescent vignette through Piaget, Erikson, Vygotsky (scaffolding/ZPD), Kohlberg, and Bowlby.',
      true, 'awaiting_professor_approval',
      '["Accurate stage/concept terminology for all 5 theorists", "Coherent application to a developmental vignette", "Clear synthesis across cognitive, moral, social, and attachment domains"]'::jsonb,
      '["Applied Piaget, Erikson, Vygotsky, Kohlberg, and Bowlby", "Checked exact stage names", "Uploaded written analysis"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 15
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w8, f4, 15, 'Session 15: Understanding Personality')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of personality'),
      (s_id, 2, 'Nature and nurture'),
      (s_id, 3, 'Freud''s psychoanalytic theory'),
      (s_id, 4, 'Id, Ego and Superego'),
      (s_id, 5, 'Defence mechanisms'),
      (s_id, 6, 'Trait theories'),
      (s_id, 7, 'Big Five personality model');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain Freud''s structural model (Id, Ego, Superego) and common defence mechanisms.'),
      (s_id, 2, 'Compare psychodynamic theory with trait approaches and the Big Five personality model.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Big Five & Defence Mechanisms Literary Character Study',
      'Proposed character study analysing a fictional figure using Freud''s model and the Big Five traits.',
      'Profile a well-known literary or film character across the Big Five (OCEAN) dimensions and identify 3 defence mechanisms illustrated in their story.',
      true, 'awaiting_professor_approval',
      '["Accurate Big Five trait definitions and evidence", "Correct identification of defence mechanisms", "Clear distinction between psychodynamic and trait frameworks"]'::jsonb,
      '["Scored/discussed all 5 OCEAN traits", "Identified 3 defence mechanisms with examples", "Uploaded character dossier"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 16
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w8, f4, 16, 'Session 16: Personality and Individual Differences')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Carl Jung''s analytical perspective'),
      (s_id, 2, 'Carl Rogers'' humanistic perspective'),
      (s_id, 3, 'Self-concept'),
      (s_id, 4, 'Self-esteem'),
      (s_id, 5, 'Self-actualisation'),
      (s_id, 6, 'Personality assessment'),
      (s_id, 7, 'Introduction to personality inventories'),
      (s_id, 8, 'Limitations of personality testing');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Contrast Jung''s analytical psychology with Rogers'' humanistic view of self-concept, self-esteem, and self-actualisation.'),
      (s_id, 2, 'Describe introductory personality inventories and critically evaluate limitations of personality testing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Personality Testing Critique & Humanistic Reflection',
      'Proposed reflective critique of personality inventories and humanistic self-concept alignment.',
      'Write a balanced critique of personality testing limitations (social desirability, cultural bias, Barnum effect) alongside a brief reflection on Rogers'' congruence and self-concept.',
      true, 'awaiting_professor_approval',
      '["Accurate discussion of Jungian and Rogerian concepts", "Rigorous evaluation of psychometric limitations", "Thoughtful, ethical stance on assessment"]'::jsonb,
      '["Addressed Jung and Rogers perspectives", "Listed at least 3 limitations of personality testing", "Attached structured response"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 17
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w9, f5, 17, 'Session 17: Understanding Motivation')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning of motivation'),
      (s_id, 2, 'Instinct theory'),
      (s_id, 3, 'Drive-reduction theory'),
      (s_id, 4, 'Incentive theory'),
      (s_id, 5, 'Maslow''s hierarchy of needs'),
      (s_id, 6, 'Self-determination theory'),
      (s_id, 7, 'Intrinsic and extrinsic motivation');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Compare instinct, drive-reduction, incentive, Maslow''s hierarchy, and self-determination theories of motivation.'),
      (s_id, 2, 'Distinguish intrinsic and extrinsic motivation in academic and everyday contexts.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Academic Motivation & SDT Reflection Audit',
      'Proposed self-analysis mapping personal learning drives onto Self-Determination Theory and Maslow''s hierarchy.',
      'Map 3 personal study goals across autonomy, competence, and relatedness (SDT) and compare intrinsic vs. extrinsic drivers.',
      true, 'awaiting_professor_approval',
      '["Accurate differentiation of motivation theories", "Clear application of SDT three basic needs", "Thoughtful balance of intrinsic and extrinsic analysis"]'::jsonb,
      '["Compared major motivation theories", "Applied autonomy, competence, relatedness", "Uploaded worksheet"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 18
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w9, f5, 18, 'Session 18: Understanding Emotions')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning and components of emotions'),
      (s_id, 2, 'James-Lange theory'),
      (s_id, 3, 'Cannon-Bard theory'),
      (s_id, 4, 'Schachter-Singer two-factor theory'),
      (s_id, 5, 'Emotional regulation'),
      (s_id, 6, 'Emotional intelligence'),
      (s_id, 7, 'Stress and coping');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate James-Lange, Cannon-Bard, and Schachter-Singer two-factor theories of emotion.'),
      (s_id, 2, 'Identify adaptive emotional regulation, emotional intelligence, and stress-coping strategies.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Emotion Theory Sequence & Coping Toolkit',
      'Proposed exercise comparing the three emotion theories on one event and designing a coping plan.',
      'Illustrate how James-Lange, Cannon-Bard, and Schachter-Singer explain an emotional episode (e.g., public speaking), and document 3 problem-focused and emotion-focused coping strategies.',
      true, 'awaiting_professor_approval',
      '["Correct causal sequencing for all three emotion theories", "Clear physiological, cognitive, and behavioural emotion components", "Evidence-aligned coping strategies"]'::jsonb,
      '["Diagrammed James-Lange, Cannon-Bard, Schachter-Singer", "Included emotional regulation & coping", "Attached diagram or PDF"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 19
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w10, f5, 19, 'Session 19: Individuals in Social Situations')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Social influence'),
      (s_id, 2, 'Conformity'),
      (s_id, 3, 'Obedience'),
      (s_id, 4, 'Compliance'),
      (s_id, 5, 'Group behaviour'),
      (s_id, 6, 'Social identity'),
      (s_id, 7, 'Social norms'),
      (s_id, 8, 'Groupthink');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish conformity, compliance, and obedience under social influence.'),
      (s_id, 2, 'Explain how social identity, social norms, and groupthink shape group behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Social Influence & Groupthink Case Analysis',
      'Proposed analysis of conformity, obedience, and safeguards against groupthink in real group settings.',
      'Examine one historical or organisational decision showing groupthink or conformity pressures, and propose 3 practical safeguards rooted in Session 19 concepts.',
      true, 'awaiting_professor_approval',
      '["Clear distinction among conformity, compliance, and obedience", "Accurate identification of groupthink symptoms", "Realistic social-psychological safeguards"]'::jsonb,
      '["Analysed a real or historical group scenario", "Distinguished conformity/obedience/compliance", "Proposed safeguards"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 20
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w10, f5, 20, 'Session 20: Understanding Social Relationships')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Attitudes'),
      (s_id, 2, 'Persuasion'),
      (s_id, 3, 'Prejudice'),
      (s_id, 4, 'Stereotypes'),
      (s_id, 5, 'Discrimination'),
      (s_id, 6, 'Attribution'),
      (s_id, 7, 'Cognitive dissonance'),
      (s_id, 8, 'Interpersonal attraction'),
      (s_id, 9, 'Prosocial behaviour');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate stereotypes, prejudice, and discrimination, and explain attribution and cognitive dissonance.'),
      (s_id, 2, 'Describe persuasion, interpersonal attraction, and factors encouraging prosocial behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Attribution, Dissonance & Prosocial Action Brief',
      'Proposed reflective brief connecting cognitive dissonance and attribution bias to prosocial communication.',
      'Write a concise reflection analysing one instance of fundamental attribution error or cognitive dissonance and outlining a prosocial intervention.',
      true, 'awaiting_professor_approval',
      '["Accurate distinction of stereotype vs. prejudice vs. discrimination", "Correct explanation of cognitive dissonance and attribution", "Constructive prosocial framing"]'::jsonb,
      '["Explained attribution and cognitive dissonance", "Distinguished stereotype/prejudice/discrimination", "Uploaded brief"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 21
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w11, f6, 21, 'Session 21: Understanding Psychological Disorders')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Normality and abnormality'),
      (s_id, 2, 'Historical understanding of mental illness'),
      (s_id, 3, 'Classification of psychological disorders'),
      (s_id, 4, 'DSM-5-TR and ICD-11'),
      (s_id, 5, 'Anxiety disorders'),
      (s_id, 6, 'Depressive disorders'),
      (s_id, 7, 'Bipolar disorders'),
      (s_id, 8, 'Obsessive-compulsive disorder'),
      (s_id, 9, 'Trauma-related disorders'),
      (s_id, 10, 'Psychotic disorders');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Discuss criteria distinguishing normality and abnormality and the role of DSM-5-TR and ICD-11.'),
      (s_id, 2, 'Identify core conceptual features of anxiety, depressive, bipolar, OCD, trauma-related, and psychotic disorders without self-diagnosing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'DSM-5-TR & ICD-11 Conceptual Comparison Chart',
      'Proposed academic overview comparing classification frameworks and non-diagnostic disorder profiles.',
      'Create a structured academic reference chart contrasting DSM-5-TR and ICD-11 purposes and summarising the core features of the disorder categories in Session 21.',
      true, 'awaiting_professor_approval',
      '["Respectful, non-stigmatising clinical language", "Accurate comparison of DSM-5-TR and ICD-11", "Clear conceptual distinctions across disorder categories"]'::jsonb,
      '["Contrasted DSM-5-TR and ICD-11", "Covered all 6 disorder categories accurately", "Used respectful academic tone"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 22
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w11, f6, 22, 'Session 22: Mental Health and Well-being')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Stress and psychological health'),
      (s_id, 2, 'Risk and protective factors'),
      (s_id, 3, 'Psychological resilience'),
      (s_id, 4, 'Mental health stigma'),
      (s_id, 5, 'Prevention and early intervention'),
      (s_id, 6, 'Mental health literacy'),
      (s_id, 7, 'Importance of professional support');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Analyse risk and protective factors influencing stress, resilience, and psychological well-being.'),
      (s_id, 2, 'Advocate for mental health literacy, stigma reduction, early intervention, and professional support.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Mental Health Literacy & Anti-Stigma Infographic',
      'Proposed educational flyer or poster addressing mental health literacy, protective factors, and help-seeking.',
      'Design a 1-page educational resource explaining protective factors, dismantling one common stigma myth, and highlighting pathways to professional support.',
      true, 'awaiting_professor_approval',
      '["Clear evidence-based mental health literacy messaging", "Constructive anti-stigma framing", "Emphasis on early intervention and professional help"]'::jsonb,
      '["Included risk vs. protective factors", "Addressed mental health stigma", "Highlighted professional support"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 23
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w12, f6, 23, 'Session 23: Introduction to Counselling and Psychotherapy')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning of counselling'),
      (s_id, 2, 'Counselling versus psychotherapy'),
      (s_id, 3, 'Person-centred approach – Carl Rogers'),
      (s_id, 4, 'Cognitive Behavioural Therapy'),
      (s_id, 5, 'Behaviour therapy'),
      (s_id, 6, 'Psychodynamic approach'),
      (s_id, 7, 'Therapeutic relationship'),
      (s_id, 8, 'Ethical boundaries');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish counselling from psychotherapy and compare person-centred, CBT, behavioural, and psychodynamic modalities.'),
      (s_id, 2, 'Explain why the therapeutic relationship and strict ethical boundaries are foundational to helping professions.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Therapeutic Modalities & Ethical Boundaries Case Matrix',
      'Proposed comparative chart across Rogers, CBT, Behaviour Therapy, and Psychodynamic approaches plus ethical boundaries.',
      'Compare the four therapeutic approaches across goals, therapist role, and core techniques, and analyse two ethical boundary scenarios (confidentiality and dual relationships).',
      true, 'awaiting_professor_approval',
      '["Accurate contrast between counselling and psychotherapy", "Faithful representation of Rogers, CBT, behavioural, and psychodynamic tenets", "Sound ethical boundary reasoning"]'::jsonb,
      '["Compared all 4 therapeutic approaches", "Analysed ethical boundaries", "Uploaded matrix document"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 24
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w12, f6, 24, 'Session 24: Psychology in Everyday Life')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Educational psychology'),
      (s_id, 2, 'Industrial and organisational psychology'),
      (s_id, 3, 'Health psychology'),
      (s_id, 4, 'Sports psychology'),
      (s_id, 5, 'Forensic psychology'),
      (s_id, 6, 'Positive psychology'),
      (s_id, 7, 'Psychology of relationships'),
      (s_id, 8, 'Psychology of decision-making'),
      (s_id, 9, 'Career opportunities in psychology'),
      (s_id, 10, 'Integration and revision');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explore diverse applied specialisations including educational, I/O, health, sports, forensic, and positive psychology.'),
      (s_id, 2, 'Synthesise learnings across all 6 Foundations and articulate personal academic/career interests.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Capstone 6-Foundation Integration & Career Compass',
      'Proposed capstone synthesis connecting concepts across all 6 Foundations to an applied career pathway.',
      'Write a capstone reflection integrating one core insight from each of the 6 Foundations and exploring 2 applied psychology fields from Session 24 that resonate with your goals.',
      true, 'awaiting_professor_approval',
      '["Coherent integration across all 6 Foundations", "Accurate understanding of chosen applied psychology subfields", "Reflective articulation of next academic steps"]'::jsonb,
      '["Referenced all 6 Foundations", "Explored at least 2 applied psychology fields", "Submitted final integration synthesis"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- DAILY BOOST QUOTES (Today's Little Boost)
  -- --------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM public.daily_boost_quotes) THEN
    INSERT INTO public.daily_boost_quotes (quote_text, attribution, theme_tag) VALUES
      ('The curious paradox is that when I accept myself just as I am, then I can change.', 'Carl Rogers', 'humanistic'),
      ('The greatest discovery of my generation is that a human being can alter his life by altering his attitudes.', 'William James', 'functionalism'),
      ('Knowledge is power — and understanding the mind is the gentlest form of wisdom.', 'Academic Journal Note', 'wisdom'),
      ('Every concept you truly pause to understand becomes a quiet lantern for someone else later.', 'Faculty Encouragement', 'study'),
      ('Learning is not a race of hours; it is the patient cultivation of attention and reflection.', 'Botanical Study Note', 'mindfulness'),
      ('Through others we become ourselves.', 'Lev Vygotsky', 'development'),
      ('Between stimulus and response there is a space. In that space lies our power to choose.', 'Viktor Frankl (attributed)', 'resilience'),
      ('Small, honest observations recorded daily build stronger science than rushed perfection.', 'Research Methods Note', 'research'),
      ('In the middle of difficulty lies opportunity for insight.', 'Academic Reflection', 'growth'),
      ('True mastery grows like a winter rose — steady roots beneath the surface, blooming in its own season.', 'Conservatory Note', 'garden');
  END IF;
END $$;
-- >>> END 004_seed_syllabus.sql <<<

-- >>> BEGIN 005_feature_enhancements.sql <<<
-- ============================================================================
-- 005_feature_enhancements.sql
-- Safe, additive, idempotent migration for:
--   1. Custom Task Manager (public.custom_tasks + RLS + audit trigger)
--   2. Weekly Memories deletion RLS & audit snapshot trigger
--   3. Feedback audit trail trigger
-- Preserves all existing syllabus data, accounts, and learning records.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CUSTOM TASK MANAGER (Separate from authoritative syllabus)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.custom_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) >= 2),
  description TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_custom_tasks_student_due
  ON public.custom_tasks (student_id, status, due_date);

DROP TRIGGER IF EXISTS trg_custom_tasks_updated_at ON public.custom_tasks;
CREATE TRIGGER trg_custom_tasks_updated_at
  BEFORE UPDATE ON public.custom_tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.record_custom_task_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_events (
      actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
    ) VALUES (
      NEW.student_id,
      'student',
      'custom_task_created',
      'custom_task',
      NEW.id,
      format('Created custom task "%s"', NEW.title),
      jsonb_build_object('priority', NEW.priority, 'status', NEW.status, 'due_date', NEW.due_date)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF (OLD.title, OLD.status, OLD.priority, OLD.due_date) IS DISTINCT FROM (NEW.title, NEW.status, NEW.priority, NEW.due_date) THEN
      INSERT INTO public.audit_events (
        actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
      ) VALUES (
        NEW.student_id,
        'student',
        'custom_task_updated',
        'custom_task',
        NEW.id,
        format('Updated custom task "%s" (%s)', NEW.title, NEW.status),
        jsonb_build_object('previous_status', OLD.status, 'new_status', NEW.status, 'due_date', NEW.due_date)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_events (
      actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
    ) VALUES (
      coalesce(auth.uid(), OLD.student_id),
      'student',
      'custom_task_deleted',
      'custom_task',
      OLD.id,
      format('Deleted custom task "%s"', OLD.title),
      jsonb_build_object('title', OLD.title, 'status', OLD.status)
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_custom_task_changes ON public.custom_tasks;
CREATE TRIGGER trg_audit_custom_task_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.custom_tasks
  FOR EACH ROW EXECUTE FUNCTION public.record_custom_task_audit();

ALTER TABLE public.custom_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "custom_tasks_select_authorized" ON public.custom_tasks;
CREATE POLICY "custom_tasks_select_authorized" ON public.custom_tasks
  FOR SELECT USING (public.is_authorized_member());

DROP POLICY IF EXISTS "custom_tasks_insert_student" ON public.custom_tasks;
CREATE POLICY "custom_tasks_insert_student" ON public.custom_tasks
  FOR INSERT WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "custom_tasks_update_student" ON public.custom_tasks;
CREATE POLICY "custom_tasks_update_student" ON public.custom_tasks
  FOR UPDATE USING (public.is_student() AND student_id = auth.uid())
  WITH CHECK (public.is_student() AND student_id = auth.uid());

DROP POLICY IF EXISTS "custom_tasks_delete_student" ON public.custom_tasks;
CREATE POLICY "custom_tasks_delete_student" ON public.custom_tasks
  FOR DELETE USING (public.is_student() AND student_id = auth.uid());

REVOKE ALL ON TABLE public.custom_tasks FROM anon;
GRANT ALL PRIVILEGES ON TABLE public.custom_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.custom_tasks TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. WEEKLY MEMORIES DELETION RLS & AUDIT PRESERVATION
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "weekly_memories_delete_student" ON public.weekly_memories;
CREATE POLICY "weekly_memories_delete_student" ON public.weekly_memories
  FOR DELETE USING (public.is_student() AND student_id = auth.uid());

GRANT DELETE ON TABLE public.weekly_memories TO authenticated;

CREATE OR REPLACE FUNCTION public.record_weekly_memory_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    coalesce(auth.uid(), OLD.student_id),
    'student',
    'weekly_memory_deleted',
    'weekly_memory',
    OLD.id,
    'Deleted weekly memory entry (snapshot preserved in audit metadata)',
    jsonb_build_object(
      'week_id', OLD.week_id,
      'achievement_description', left(coalesce(OLD.achievement_description, ''), 200),
      'captured_at', OLD.captured_at
    )
  );
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_weekly_memory_delete ON public.weekly_memories;
CREATE TRIGGER trg_audit_weekly_memory_delete
  AFTER DELETE ON public.weekly_memories
  FOR EACH ROW EXECUTE FUNCTION public.record_weekly_memory_deletion();

-- ----------------------------------------------------------------------------
-- 3. FEEDBACK & CLARIFICATION AUDIT TRAIL
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_feedback_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role_code INTO v_role FROM public.profiles WHERE id = NEW.author_id;
  INSERT INTO public.audit_events (
    actor_id, actor_role, event_type, entity_type, entity_id, summary, metadata
  ) VALUES (
    NEW.author_id,
    coalesce(v_role, 'system'),
    'feedback_posted',
    'feedback',
    NEW.id,
    format('Posted %s message', replace(NEW.feedback_type, '_', ' ')),
    jsonb_build_object(
      'feedback_type', NEW.feedback_type,
      'session_id', NEW.session_id,
      'submission_id', NEW.submission_id
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_feedback_insert ON public.feedback;
CREATE TRIGGER trg_audit_feedback_insert
  AFTER INSERT ON public.feedback
  FOR EACH ROW EXECUTE FUNCTION public.record_feedback_audit();
-- >>> END 005_feature_enhancements.sql <<<
