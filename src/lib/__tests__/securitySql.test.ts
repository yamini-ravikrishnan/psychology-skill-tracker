import { describe, expect, it } from 'vitest';
import schemaSql from '../../../supabase/migrations/001_schema.sql?raw';
import rlsSql from '../../../supabase/migrations/002_rls_and_rpcs.sql?raw';
import storageSql from '../../../supabase/migrations/003_storage.sql?raw';
import enhancementsSql from '../../../supabase/migrations/005_feature_enhancements.sql?raw';

describe('SQL security invariants', () => {
  it('enforces single student and single professor uniqueness in profiles', () => {
    expect(schemaSql).toContain('CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_one_account_per_role');
    expect(schemaSql).toContain('ON public.profiles (role_code)');
  });

  it('protects profile role_code, email, and is_active from user updates', () => {
    expect(schemaSql).toContain('NEW.role_code IS DISTINCT FROM OLD.role_code');
    expect(schemaSql).toContain('NEW.email IS DISTINCT FROM OLD.email');
    expect(schemaSql).toContain('NEW.is_active IS DISTINCT FROM OLD.is_active');
  });

  it('locks achievement metadata columns so students can only update celebrated_at', () => {
    expect(schemaSql).toContain('trg_protect_achievement_columns');
    expect(schemaSql).toContain('protect_achievement_columns');
  });

  it('enforces double verification invariant in trigger and RPCs', () => {
    expect(schemaSql).toContain('trg_enforce_double_verification');
    expect(rlsSql).toContain('GET DIAGNOSTICS v_attached_count = ROW_COUNT');
    expect(rlsSql).toContain('AND is_preserved_version = false');
    expect(rlsSql).toContain('REVOKE ALL ON FUNCTION public.student_submit_practical');
    expect(rlsSql).toContain('REVOKE ALL ON FUNCTION public.professor_verify_practical');
  });

  it('keeps storage bucket private and restricts upload folders and preserved deletions', () => {
    expect(storageSql).toContain('public = false');
    expect(storageSql).toContain("IN ('practical', 'logs', 'memories')");
    expect(storageSql).toContain('AND ef.is_preserved_version = true');
  });

  it('enforces student-only writes on custom_tasks and preserves audit trail on memory/feedback', () => {
    expect(enhancementsSql).toContain('CREATE TABLE IF NOT EXISTS public.custom_tasks');
    expect(enhancementsSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(enhancementsSql).toContain('public.is_student() AND student_id = auth.uid()');
    expect(enhancementsSql).toContain('weekly_memories_delete_student');
    expect(enhancementsSql).toContain('trg_audit_weekly_memory_delete');
    expect(enhancementsSql).toContain('trg_audit_feedback_insert');
    expect(enhancementsSql).not.toMatch(/\b(TRUNCATE|DROP TABLE)\b/i);
  });
});
