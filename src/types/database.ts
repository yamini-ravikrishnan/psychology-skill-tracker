export type RoleCode = 'student' | 'professor';

export type SessionProgressStatus = 'not_started' | 'in_progress' | 'completed';

export type ActivityApprovalStatus =
  | 'awaiting_professor_approval'
  | 'approved_by_professor'
  | 'revision_requested';

export type PracticalStatus =
  | 'not_submitted'
  | 'submitted'
  | 'awaiting_professor_review'
  | 'revision_required'
  | 'resubmitted'
  | 'fully_verified';

export type EvidenceCategory =
  | 'practical_evidence'
  | 'certificate'
  | 'assignment'
  | 'image'
  | 'pdf_document'
  | 'daily_log'
  | 'weekly_memory';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role_code: RoleCode;
  academic_title: string;
  cohort_label: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Foundation {
  id: string;
  foundation_number: number;
  title: string;
  description: string;
  accent_theme: 'sage' | 'dusty_rose' | 'antique_gold';
}

export interface Week {
  id: string;
  foundation_id: string;
  week_number: number;
  title: string;
}

export interface Session {
  id: string;
  week_id: string;
  foundation_id: string;
  session_number: number;
  title: string;
}

export interface SessionTopic {
  id: string;
  session_id: string;
  sort_order: number;
  title: string;
}

export interface LearningObjective {
  id: string;
  session_id: string;
  sort_order: number;
  objective_text: string;
  is_syllabus_derived: boolean;
}

export interface StudentSessionProgress {
  id: string;
  session_id: string;
  student_id: string;
  status: SessionProgressStatus;
  personal_notes: string;
  target_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentTopicProgress {
  id: string;
  topic_id: string;
  student_id: string;
  is_understood: boolean;
  confidence_note: string;
  updated_at: string;
}

export interface SessionCompletionHistory {
  id: string;
  session_id: string;
  student_id: string;
  previous_status: SessionProgressStatus | null;
  new_status: SessionProgressStatus;
  notes_excerpt: string;
  changed_at: string;
}

export interface ChecklistItem {
  label: string;
  checked: boolean;
}

export interface CriteriaEvalItem {
  criterion: string;
  met: boolean;
  note?: string;
}

export interface PracticalActivity {
  id: string;
  session_id: string;
  title: string;
  description: string;
  instructions: string;
  is_proposed: boolean;
  approval_status: ActivityApprovalStatus;
  approved_by: string | null;
  approved_at: string | null;
  professor_activity_notes: string;
  proposed_assessment_criteria: string[];
  self_checklist_template: string[];
  created_at: string;
  updated_at: string;
}

export interface PracticalSubmission {
  id: string;
  activity_id: string;
  student_id: string;
  status: PracticalStatus;
  current_version: number;
  latest_submitted_at: string | null;
  latest_reviewed_at: string | null;
  fully_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionVersion {
  id: string;
  submission_id: string;
  version_number: number;
  summary_notes: string;
  completion_date: string | null;
  status_at_version: PracticalStatus;
  submitted_by: string;
  submitted_at: string;
}

export interface StudentVerification {
  id: string;
  submission_id: string;
  version_id: string;
  student_id: string;
  completion_date: string;
  self_assessment_checklist: ChecklistItem[];
  reflection: string;
  confirmed_ready: boolean;
  verified_at: string;
}

export interface ProfessorVerification {
  id: string;
  submission_id: string;
  version_id: string;
  professor_id: string;
  decision: 'approved' | 'revision_required';
  criteria_evaluation: CriteriaEvalItem[];
  feedback_summary: string;
  reviewed_at: string;
}

export interface FeedbackEntry {
  id: string;
  submission_id: string | null;
  version_id: string | null;
  session_id: string | null;
  author_id: string;
  feedback_type: 'approval' | 'revision_request' | 'general_guidance' | 'weekly_note';
  comment_text: string;
  created_at: string;
}

export interface DailyLearningLog {
  id: string;
  student_id: string;
  session_id: string | null;
  log_date: string;
  skill_topic: string;
  activities_performed: string;
  concepts_understood: string;
  difficulties_encountered: string;
  practice_duration_minutes: number;
  personal_reflection: string;
  edit_count: number;
  created_at: string;
  updated_at: string;
}

export interface DailyLearningLogEdit {
  id: string;
  log_id: string;
  edit_number: number;
  previous_snapshot: {
    log_date: string;
    session_id: string | null;
    skill_topic: string;
    activities_performed: string;
    concepts_understood: string;
    difficulties_encountered: string;
    practice_duration_minutes: number;
    personal_reflection: string;
    updated_at: string;
  };
  edited_by: string;
  edited_at: string;
}

export interface EvidenceFile {
  id: string;
  uploader_id: string;
  session_id: string | null;
  activity_id: string | null;
  submission_id: string | null;
  version_id: string | null;
  daily_log_id: string | null;
  weekly_memory_id: string | null;
  evidence_category: EvidenceCategory;
  storage_bucket: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  caption: string;
  is_preserved_version: boolean;
  uploaded_at: string;
}

export interface WeeklyMemory {
  id: string;
  week_id: string;
  student_id: string;
  achievement_description: string;
  something_learned: string;
  proud_moment: string;
  personal_reflection: string;
  next_week_intention: string;
  is_captured: boolean;
  captured_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeeklyReview {
  id: string;
  weekly_memory_id: string;
  week_id: string;
  professor_id: string;
  status: 'pending_review' | 'acknowledged' | 'needs_reflection';
  professor_note: string;
  acknowledged_at: string;
  updated_at: string;
}

export interface Achievement {
  id: string;
  student_id: string;
  badge_code: string;
  title: string;
  description: string;
  category: 'syllabus' | 'practical' | 'reflection' | 'weekly_memory' | 'milestone';
  icon_name: string;
  earned_at: string;
  celebrated_at: string | null;
}

export interface JarWin {
  id: string;
  student_id: string;
  win_title: string;
  win_note: string;
  star_color: 'antique_gold' | 'dusty_rose' | 'sage' | 'cream';
  related_week_id: string | null;
  created_at: string;
}

export interface FutureSelfLetter {
  id: string;
  student_id: string;
  title: string;
  letter_body: string;
  written_date: string;
  revisit_date: string;
  mood_tag: string;
  opened_at: string | null;
  created_at: string;
}

export interface DailyBoostQuote {
  id: number;
  quote_text: string;
  attribution: string;
  theme_tag: string;
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  actor_role: 'student' | 'professor' | 'system' | null;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface CustomTask {
  id: string;
  student_id: string;
  session_id: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
