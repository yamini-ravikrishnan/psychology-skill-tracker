import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileText,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  findDuplicateEvidence,
  formatFileSize,
  removeUnpreservedEvidence,
  uploadPrivateEvidence,
} from '../../lib/storage';
import type { TrackerDataset } from '../../hooks/useTrackerData';
import type {
  ChecklistItem,
  CriteriaEvalItem,
  EvidenceCategory,
  EvidenceFile,
  PracticalActivity,
} from '../../types/database';
import {
  ActivityProposalBadge,
  PracticalStatusBadge,
} from '../ui/AcademicBadge';
import { EvidencePreviewModal } from '../ui/EvidencePreviewModal';

export function PracticalVerificationPanel({
  activity,
  data,
  onRefresh,
}: {
  activity: PracticalActivity;
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { user, role } = useAuth();

  const submission = data.submissions.find((s) => s.activity_id === activity.id) ?? null;
  const versions = submission
    ? data.versions.filter((v) => v.submission_id === submission.id)
    : [];
  const latestVersion = versions[0] ?? null;
  const activityEvidence = data.evidenceFiles.filter((e) => e.activity_id === activity.id);
  const draftEvidence = activityEvidence.filter((e) => !e.is_preserved_version);
  const submissionFeedback = submission
    ? data.feedback.filter((f) => f.submission_id === submission.id)
    : [];

  // Stage 1 Student Form State
  const [completionDate, setCompletionDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [summaryNotes, setSummaryNotes] = useState('');
  const [reflection, setReflection] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() =>
    (activity.self_checklist_template ?? []).map((label) => ({ label, checked: false }))
  );
  const [confirmedReady, setConfirmedReady] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<EvidenceCategory>('practical_evidence');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submittingStage1, setSubmittingStage1] = useState(false);

  // Stage 2 Professor Form State
  const [profDecision, setProfDecision] = useState<'approved' | 'revision_required'>('approved');
  const [criteriaEval, setCriteriaEval] = useState<CriteriaEvalItem[]>(() =>
    (activity.proposed_assessment_criteria ?? []).map((criterion) => ({
      criterion,
      met: true,
      note: '',
    }))
  );
  const [profFeedback, setProfFeedback] = useState('');
  const [profActivityNote, setProfActivityNote] = useState(activity.professor_activity_notes || '');
  const [submittingStage2, setSubmittingStage2] = useState(false);

  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelSuccess, setPanelSuccess] = useState<string | null>(null);

  const handleUploadFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !user) return;
    const selected = fileList[0];
    const duplicate = findDuplicateEvidence(draftEvidence, selected);
    if (duplicate) {
      setPanelError(
        `"${selected.name}" is already attached to this draft submission.`
      );
      return;
    }
    setUploading(true);
    setPanelError(null);
    setPanelSuccess(null);
    try {
      const nextVersionTag = `v${(submission?.current_version ?? 0) + 1}`;
      await uploadPrivateEvidence({
        file: selected,
        uploaderId: user.id,
        scope: 'practical',
        scopeFolder: `${activity.id}/${nextVersionTag}`,
        category: uploadCategory,
        caption: uploadCaption,
        sessionId: activity.session_id,
        activityId: activity.id,
      });
      setUploadCaption('');
      setPanelSuccess(`Private evidence "${selected.name}" uploaded securely.`);
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDraft = async (file: EvidenceFile) => {
    setPanelError(null);
    try {
      await removeUnpreservedEvidence(file);
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to remove draft file.');
    }
  };

  const handleStage1Submit = async () => {
    if (!supabase || role !== 'student') return;
    setPanelError(null);
    setPanelSuccess(null);

    if (draftEvidence.length === 0) {
      setPanelError('Please upload at least one private evidence file for this submission version.');
      return;
    }
    if (checklist.some((item) => !item.checked)) {
      setPanelError('Please complete all items in the Stage 1 self-assessment checklist.');
      return;
    }
    if (reflection.trim().length < 10) {
      setPanelError('Please write a Stage 1 reflection (minimum 10 characters).');
      return;
    }
    if (!confirmedReady) {
      setPanelError('Please confirm that your submission is ready for professor review.');
      return;
    }

    setSubmittingStage1(true);
    try {
      const { error } = await supabase.rpc('student_submit_practical', {
        p_activity_id: activity.id,
        p_completion_date: completionDate,
        p_summary_notes: summaryNotes.trim(),
        p_self_checklist: checklist,
        p_reflection: reflection.trim(),
        p_evidence_file_ids: draftEvidence.map((f) => f.id),
        p_mark_ready_for_review: true,
      });
      if (error) throw error;

      setSummaryNotes('');
      setReflection('');
      setConfirmedReady(false);
      setChecklist(
        (activity.self_checklist_template ?? []).map((label) => ({ label, checked: false }))
      );
      setPanelSuccess(
        'Stage 1 Student Self-Verification recorded! Submission is now awaiting Stage 2 Professor verification.'
      );
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmittingStage1(false);
    }
  };

  const handleProfessorActivityApproval = async (
    nextStatus: 'approved_by_professor' | 'revision_requested'
  ) => {
    if (!supabase || role !== 'professor') return;
    setPanelError(null);
    setPanelSuccess(null);
    try {
      const { error } = await supabase.rpc('professor_approve_activity', {
        p_activity_id: activity.id,
        p_approval_status: nextStatus,
        p_notes: profActivityNote.trim(),
      });
      if (error) throw error;
      setPanelSuccess(
        nextStatus === 'approved_by_professor'
          ? 'Proposed practical activity officially approved by professor.'
          : 'Activity adjustment note recorded.'
      );
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update activity approval.');
    }
  };

  const handleStage2Verify = async () => {
    if (!supabase || role !== 'professor' || !submission) return;
    setPanelError(null);
    setPanelSuccess(null);

    if (profFeedback.trim().length < 5) {
      setPanelError('Please provide written feedback for the student (minimum 5 characters).');
      return;
    }

    setSubmittingStage2(true);
    try {
      const { error } = await supabase.rpc('professor_verify_practical', {
        p_submission_id: submission.id,
        p_decision: profDecision,
        p_criteria_evaluation: criteriaEval,
        p_feedback_summary: profFeedback.trim(),
      });
      if (error) throw error;
      setProfFeedback('');
      setPanelSuccess(
        profDecision === 'approved'
          ? 'Stage 2 Professor Verification approved! Practical is now Fully Verified.'
          : 'Revision requested. Student can now submit a new version while preserving this history.'
      );
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmittingStage2(false);
    }
  };

  const status = submission?.status ?? 'not_submitted';
  const studentCanSubmit =
    role === 'student' &&
    (status === 'not_submitted' || status === 'revision_required' || status === 'submitted');
  const professorCanReview =
    role === 'professor' &&
    submission !== null &&
    (status === 'awaiting_professor_review' || status === 'resubmitted');

  return (
    <div className="academic-card rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityProposalBadge
              isProposed={activity.is_proposed}
              approvalStatus={activity.approval_status}
            />
            <PracticalStatusBadge status={status} />
          </div>
          <h4 className="font-serif-academic text-2xl font-bold text-forest">
            {activity.title}
          </h4>
          <p className="text-sm text-muted">{activity.description}</p>
        </div>
        {submission && (
          <div className="text-xs text-muted sm:text-right shrink-0 space-y-0.5">
            <p className="font-semibold text-ink">Version: v{submission.current_version}</p>
            {submission.latest_submitted_at && (
              <p>Submitted: {new Date(submission.latest_submitted_at).toLocaleString()}</p>
            )}
            {submission.latest_reviewed_at && (
              <p>Reviewed: {new Date(submission.latest_reviewed_at).toLocaleString()}</p>
            )}
            {submission.fully_verified_at && (
              <p className="text-forest font-semibold">
                Fully Verified: {new Date(submission.fully_verified_at).toLocaleDateString()}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Instructions & Criteria */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-ivory-muted border border-line">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Activity Instructions
          </p>
          <p className="text-sm text-ink leading-relaxed">{activity.instructions}</p>
        </div>

        <div className="p-4 rounded-xl bg-ivory-muted border border-line">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {activity.approval_status === 'approved_by_professor'
                ? 'Approved Assessment Criteria'
                : 'Proposed Assessment Criteria (Awaiting Professor Approval)'}
            </p>
          </div>
          <ul className="space-y-1 text-xs text-ink">
            {activity.proposed_assessment_criteria.map((c) => (
              <li key={c} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-moss shrink-0 mt-0.5" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
          {activity.professor_activity_notes && (
            <p className="mt-2 pt-2 border-t border-line text-xs text-forest">
              <strong>Professor Note:</strong> {activity.professor_activity_notes}
            </p>
          )}
        </div>
      </div>

      {/* Professor Control to Approve Proposed Activity */}
      {role === 'professor' && activity.approval_status !== 'approved_by_professor' && (
        <div className="p-4 rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-warning-text)]">
            Professor Action: Approve Proposed Syllabus Activity
          </p>
          <p className="text-xs text-muted">
            The original syllabus does not prescribe specific practical exercises. Approve this
            proposed activity and its assessment criteria before or alongside student verification.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={profActivityNote}
              onChange={(e) => setProfActivityNote(e.target.value)}
              placeholder="Optional professor note on activity criteria..."
              className="academic-input flex-1 px-3 py-2 rounded-xl text-xs"
            />
            <button
              type="button"
              onClick={() => handleProfessorActivityApproval('approved_by_professor')}
              className="btn-moss px-4 py-2 rounded-xl text-xs font-semibold"
            >
              Approve Proposed Activity
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Double Verification Visual Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className={`p-3.5 rounded-xl border ${
            latestVersion && data.studentVerifications.some((sv) => sv.version_id === latestVersion.id)
              ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)]'
              : 'bg-ivory-muted border-line'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-forest flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4 text-moss" />
            Stage 1: Student Self-Verification
          </p>
          <p className="text-xs text-muted mt-1">
            {latestVersion && data.studentVerifications.some((sv) => sv.version_id === latestVersion.id)
              ? `Confirmed ready on v${latestVersion.version_number}`
              : 'Pending student evidence, checklist & reflection'}
          </p>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            status === 'fully_verified'
              ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)]'
              : 'bg-ivory-muted border-line'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-forest flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-moss" />
            Stage 2: Professor Verification
          </p>
          <p className="text-xs text-muted mt-1">
            {status === 'fully_verified'
              ? 'Officially complete (Approved by Professor)'
              : status === 'revision_required'
                ? 'Revision requested by Professor'
                : 'Awaiting independent Professor approval'}
          </p>
        </div>
      </div>

      {panelError && (
        <div className="p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{panelError}</span>
        </div>
      )}
      {panelSuccess && (
        <div className="p-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-text)] text-xs flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{panelSuccess}</span>
        </div>
      )}

      {/* STUDENT STAGE 1 SUBMISSION & SELF-VERIFICATION FORM */}
      {studentCanSubmit && (
        <div className="p-5 rounded-2xl bg-ivory-muted border border-line space-y-4">
          <h5 className="font-serif-academic text-xl font-bold text-forest">
            {status === 'revision_required'
              ? `Resubmit Practical (Version v${(submission?.current_version ?? 0) + 1}) — Stage 1 Self-Verification`
              : 'Submit Practical & Complete Stage 1 Self-Verification'}
          </h5>

          {/* Private Evidence Upload */}
          <div className="p-4 rounded-xl bg-card border border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-moss" />
                Upload Private Evidence (Images, PDF, Certificates, DOCX • Max 15 MB)
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as EvidenceCategory)}
                className="academic-input px-3 py-2 rounded-xl text-xs"
              >
                <option value="practical_evidence">Practical Evidence</option>
                <option value="assignment">Assignment File</option>
                <option value="certificate">Certificate</option>
                <option value="pdf_document">PDF Document</option>
                <option value="image">Image / Diagram</option>
              </select>
              <input
                type="text"
                value={uploadCaption}
                onChange={(e) => setUploadCaption(e.target.value)}
                placeholder="Optional caption..."
                className="academic-input sm:col-span-2 px-3 py-2 rounded-xl text-xs"
              />
            </div>

            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-sage-mist bg-sage-soft/50 hover:bg-sage-soft cursor-pointer text-xs font-semibold text-forest transition">
              <Upload className="w-4 h-4 text-moss" />
              <span>{uploading ? 'Uploading privately...' : 'Choose Evidence File to Upload'}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.txt"
                onChange={(e) => handleUploadFile(e.target.files)}
              />
            </label>

            {draftEvidence.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <p className="text-xs font-medium text-ink">
                  Attached files for this submission ({draftEvidence.length}):
                </p>
                {draftEvidence.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-ivory-muted border border-line text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewFile(f)}
                      className="flex items-center gap-2 text-left text-ink hover:underline truncate"
                    >
                      <FileText className="w-3.5 h-3.5 text-moss shrink-0" />
                      <span className="truncate">{f.original_filename}</span>
                      <span className="text-muted shrink-0">({formatFileSize(f.file_size_bytes)})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(f)}
                      className="p-1 text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] rounded"
                      aria-label="Remove draft file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completion Date & Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Completion Date
              </label>
              <input
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="academic-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Submission Summary Note
              </label>
              <input
                type="text"
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Brief note on what this version includes..."
                className="academic-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Self-Assessment Checklist */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Stage 1 Self-Assessment Checklist
            </p>
            {checklist.map((item, idx) => (
              <label
                key={item.label}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-card border border-line text-xs text-ink cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) =>
                    setChecklist((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, checked: e.target.checked } : p))
                    )
                  }
                  className="mt-0.5 accent-[#6F7F4E]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          {/* Student Reflection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Student Self-Verification Reflection (Required)
            </label>
            <textarea
              rows={3}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Reflect on what you practised, concepts applied, and any questions for your professor..."
              className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-xs font-medium text-[var(--status-success-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedReady}
              onChange={(e) => setConfirmedReady(e.target.checked)}
              className="mt-0.5 accent-[#6F7F4E]"
            />
            <span>
              I confirm that I completed this practical exercise honestly and this submission is ready
              for independent Stage 2 Professor verification.
            </span>
          </label>

          <button
            type="button"
            disabled={submittingStage1}
            onClick={handleStage1Submit}
            className="btn-moss min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition"
          >
            {submittingStage1 ? 'Submitting Version...' : 'Submit & Complete Stage 1 Self-Verification'}
          </button>
        </div>
      )}

      {/* PROFESSOR STAGE 2 VERIFICATION FORM */}
      {professorCanReview && (
        <div className="p-5 rounded-2xl bg-sage-soft/55 border-2 border-moss/60 space-y-4">
          <h5 className="font-serif-academic text-xl font-bold text-forest flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-moss" />
            Stage 2 Professor Verification (Reviewing Version v{submission?.current_version})
          </h5>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Evaluate Against Assessment Criteria
            </p>
            {criteriaEval.map((c, idx) => (
              <div
                key={c.criterion}
                className="p-3 rounded-xl bg-card border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <label className="flex items-center gap-2 text-ink font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.met}
                    onChange={(e) =>
                      setCriteriaEval((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, met: e.target.checked } : item))
                      )
                    }
                    className="accent-[#6F7F4E]"
                  />
                  <span>{c.criterion}</span>
                </label>
                <input
                  type="text"
                  value={c.note ?? ''}
                  onChange={(e) =>
                    setCriteriaEval((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, note: e.target.value } : item))
                    )
                  }
                  placeholder="Optional criterion note..."
                  className="academic-input px-2.5 py-1.5 rounded-lg text-xs sm:w-56"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-xs font-semibold text-[var(--status-success-text)] cursor-pointer">
              <input
                type="radio"
                name={`decision-${activity.id}`}
                checked={profDecision === 'approved'}
                onChange={() => setProfDecision('approved')}
                className="accent-[#6F7F4E]"
              />
              Approve — Mark Fully Verified
            </label>
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-xs font-semibold text-[var(--status-danger-text)] cursor-pointer">
              <input
                type="radio"
                name={`decision-${activity.id}`}
                checked={profDecision === 'revision_required'}
                onChange={() => setProfDecision('revision_required')}
                className="accent-[#8A2C2C]"
              />
              Request Revisions
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Written Professor Feedback (Required)
            </label>
            <textarea
              rows={3}
              value={profFeedback}
              onChange={(e) => setProfFeedback(e.target.value)}
              placeholder="Provide constructive academic feedback or specific revision guidance..."
              className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <button
            type="button"
            disabled={submittingStage2}
            onClick={handleStage2Verify}
            className="btn-moss min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition"
          >
            {submittingStage2 ? 'Recording Verification...' : 'Record Stage 2 Verification'}
          </button>
        </div>
      )}

      {/* VERSION, EVIDENCE & VERIFICATION HISTORY */}
      {versions.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-line">
          <h5 className="font-serif-academic text-lg font-bold text-forest">
            Submission Versions, Private Evidence &amp; Verification History
          </h5>
          <div className="space-y-3">
            {versions.map((ver) => {
              const verFiles = activityEvidence.filter((f) => f.version_id === ver.id);
              const sv = data.studentVerifications.find((item) => item.version_id === ver.id);
              const pv = data.professorVerifications.find((item) => item.version_id === ver.id);

              return (
                <div
                  key={ver.id}
                  className="p-4 rounded-xl bg-ivory-muted border border-line space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      Version v{ver.version_number} •{' '}
                      {new Date(ver.submitted_at).toLocaleString()}
                    </span>
                    <PracticalStatusBadge status={ver.status_at_version} />
                  </div>

                  {ver.summary_notes && (
                    <p className="text-muted">
                      <strong className="text-ink">Summary:</strong> {ver.summary_notes}
                    </p>
                  )}

                  {sv && (
                    <div className="p-2.5 rounded-lg bg-card border border-line">
                      <p className="font-semibold text-forest">
                        Stage 1 Student Self-Verification (Completed {sv.completion_date})
                      </p>
                      <p className="text-ink mt-1">{sv.reflection}</p>
                    </div>
                  )}

                  {verFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {verFiles.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setPreviewFile(f)}
                          className="btn-outline-sage inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5 text-moss" />
                          <span className="truncate max-w-[200px]">{f.original_filename}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pv && (
                    <div
                      className={`p-2.5 rounded-lg border ${
                        pv.decision === 'approved'
                          ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-text)]'
                          : 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]'
                      }`}
                    >
                      <p className="font-semibold">
                        Stage 2 Professor Review ({pv.decision === 'approved' ? 'Approved' : 'Revision Requested'}) •{' '}
                        {new Date(pv.reviewed_at).toLocaleString()}
                      </p>
                      <p className="text-ink mt-1">{pv.feedback_summary}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {submissionFeedback.length > 0 && (
        <div className="pt-2 border-t border-line space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Feedback Timeline
          </p>
          {submissionFeedback.map((fb) => (
            <div key={fb.id} className="p-3 rounded-xl bg-ivory-muted border border-line text-xs">
              <div className="flex justify-between text-muted mb-1">
                <span className="font-semibold uppercase text-forest">
                  {fb.feedback_type.replace(/_/g, ' ')}
                </span>
                <span>{new Date(fb.created_at).toLocaleString()}</span>
              </div>
              <p className="text-ink">{fb.comment_text}</p>
            </div>
          ))}
        </div>
      )}

      <EvidencePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
