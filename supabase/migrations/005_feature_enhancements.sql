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
