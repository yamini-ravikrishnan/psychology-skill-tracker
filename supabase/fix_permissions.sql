-- ============================================================================
-- fix_permissions.sql
-- Safe, non-destructive PostgreSQL privilege grants for existing deployments.
-- Does NOT recreate tables, alter data, rerun migrations, or weaken RLS.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Ensure anon cannot access any public tables directly
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Grant full administrative privileges to service_role (used only by admin scripts)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

-- Least-privilege table grants for authenticated users (still strictly enforced by RLS)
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

-- Ensure role-helper & RPC execution permissions are properly scoped
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_student() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_professor() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_authorized_member() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.student_submit_practical(UUID, DATE, TEXT, JSONB, TEXT, UUID[], BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.student_submit_practical(UUID, DATE, TEXT, JSONB, TEXT, UUID[], BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.professor_verify_practical(UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.professor_verify_practical(UUID, TEXT, JSONB, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.professor_approve_activity(UUID, public.activity_approval_status, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.professor_approve_activity(UUID, public.activity_approval_status, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.sync_student_achievements() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_student_achievements() TO authenticated, service_role;
