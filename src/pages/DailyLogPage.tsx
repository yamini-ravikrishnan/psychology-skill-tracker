import React, { useState } from 'react';
import {
  Clock,
  Edit3,
  Eye,
  Feather,
  History,
  Paperclip,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  findDuplicateEvidence,
  removeUnpreservedEvidence,
  uploadPrivateEvidence,
} from '../lib/storage';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { DailyLearningLog, EvidenceFile } from '../types/database';
import { EvidencePreviewModal } from '../components/ui/EvidencePreviewModal';

interface LogFormState {
  log_date: string;
  session_id: string;
  skill_topic: string;
  activities_performed: string;
  concepts_understood: string;
  difficulties_encountered: string;
  practice_duration_minutes: number;
  personal_reflection: string;
}

const emptyForm = (): LogFormState => ({
  log_date: new Date().toISOString().slice(0, 10),
  session_id: '',
  skill_topic: '',
  activities_performed: '',
  concepts_understood: '',
  difficulties_encountered: '',
  practice_duration_minutes: 45,
  personal_reflection: '',
});

export function DailyLogPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { user, role } = useAuth();
  const [form, setForm] = useState<LogFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [uploadingForLogId, setUploadingForLogId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);

  const startNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
    setErrorMsg(null);
  };

  const startEdit = (log: DailyLearningLog) => {
    setEditingId(log.id);
    setForm({
      log_date: log.log_date,
      session_id: log.session_id ?? '',
      skill_topic: log.skill_topic,
      activities_performed: log.activities_performed,
      concepts_understood: log.concepts_understood,
      difficulties_encountered: log.difficulties_encountered,
      practice_duration_minutes: log.practice_duration_minutes,
      personal_reflection: log.personal_reflection,
    });
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || role !== 'student') return;
    if (form.skill_topic.trim().length < 2) {
      setErrorMsg('Please enter the skill or topic studied.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        student_id: user.id,
        log_date: form.log_date,
        session_id: form.session_id || null,
        skill_topic: form.skill_topic.trim(),
        activities_performed: form.activities_performed.trim(),
        concepts_understood: form.concepts_understood.trim(),
        difficulties_encountered: form.difficulties_encountered.trim(),
        practice_duration_minutes: Number(form.practice_duration_minutes) || 0,
        personal_reflection: form.personal_reflection.trim(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('daily_learning_logs')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('daily_learning_logs').insert(payload);
        if (error) throw error;
      }

      await supabase.rpc('sync_student_achievements');
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm());
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save learning log.');
    } finally {
      setSaving(false);
    }
  };

  const handleAttachEvidence = async (logId: string, files: FileList | null) => {
    if (!files || files.length === 0 || !user || role !== 'student') return;
    const selected = files[0];
    const logFiles = data.evidenceFiles.filter((e) => e.daily_log_id === logId);
    if (findDuplicateEvidence(logFiles, selected)) {
      setErrorMsg(`"${selected.name}" is already attached to this log entry.`);
      return;
    }
    setUploadingForLogId(logId);
    setErrorMsg(null);
    try {
      const logObj = data.dailyLogs.find((l) => l.id === logId);
      await uploadPrivateEvidence({
        file: selected,
        uploaderId: user.id,
        scope: 'logs',
        scopeFolder: logId,
        category: 'daily_log',
        sessionId: logObj?.session_id ?? null,
        dailyLogId: logId,
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to attach supporting evidence.');
    } finally {
      setUploadingForLogId(null);
    }
  };

  const handleDeleteAttachment = async (file: EvidenceFile) => {
    if (role !== 'student') return;
    setErrorMsg(null);
    try {
      await removeUnpreservedEvidence(file);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove attachment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
            <Feather className="w-4 h-4" />
            Daily Study Journal &amp; Accountability
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
            Daily Learning Log
          </h2>
          <p className="text-sm text-muted mt-1">
            Record daily practice, conceptual insights, and difficulties. Every edit automatically
            preserves a tamper-proof snapshot in the entry&apos;s edit history.
          </p>
        </div>
        {role === 'student' && (
          <button
            type="button"
            onClick={startNew}
            className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Journal Entry
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-sm">
          {errorMsg}
        </div>
      )}

      {/* Create / Edit Form (Student Only) */}
      {showForm && role === 'student' && (
        <form
          onSubmit={handleSubmit}
          className="academic-card p-6 rounded-3xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-2xl font-bold text-forest">
              {editingId ? 'Edit Daily Log Entry (Previous Version Preserved)' : 'New Daily Log Entry'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg hover:bg-sage-soft text-muted"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={form.log_date}
                onChange={(e) => setForm({ ...form, log_date: e.target.value })}
                className="academic-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Linked Session (Optional)
              </label>
              <select
                value={form.session_id}
                onChange={(e) => setForm({ ...form, session_id: e.target.value })}
                className="academic-input w-full px-3 py-2 rounded-xl text-sm"
              >
                <option value="">General Study / Unlinked</option>
                {data.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Practice Duration (Minutes)
              </label>
              <input
                type="number"
                min={0}
                max={1440}
                required
                value={form.practice_duration_minutes}
                onChange={(e) =>
                  setForm({ ...form, practice_duration_minutes: Number(e.target.value) })
                }
                className="academic-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Skill / Topic Studied
            </label>
            <input
              type="text"
              required
              value={form.skill_topic}
              onChange={(e) => setForm({ ...form, skill_topic: e.target.value })}
              placeholder="e.g., Classical conditioning & extinction schedules"
              className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Activities Performed
              </label>
              <textarea
                rows={3}
                value={form.activities_performed}
                onChange={(e) => setForm({ ...form, activities_performed: e.target.value })}
                placeholder="Reading, flashcards, diagramming, case notes..."
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Concepts Understood
              </label>
              <textarea
                rows={3}
                value={form.concepts_understood}
                onChange={(e) => setForm({ ...form, concepts_understood: e.target.value })}
                placeholder="What clicked clearly today?"
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Difficulties Encountered
              </label>
              <textarea
                rows={3}
                value={form.difficulties_encountered}
                onChange={(e) => setForm({ ...form, difficulties_encountered: e.target.value })}
                placeholder="Topics needing clarification or extra review..."
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Personal Reflection
              </label>
              <textarea
                rows={3}
                value={form.personal_reflection}
                onChange={(e) => setForm({ ...form, personal_reflection: e.target.value })}
                placeholder="How do you feel about your learning progress today?"
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Entry...' : editingId ? 'Save Changes & Record Edit History' : 'Save Log Entry'}
          </button>
        </form>
      )}

      {/* Journal Entries List */}
      {data.dailyLogs.length === 0 ? (
        <div className="academic-card p-8 rounded-2xl text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-forest">
            Your Daily Learning Journal is ready
          </p>
          <p className="text-sm text-muted">
            {role === 'student'
              ? 'Click "New Journal Entry" to record your first day of psychology study.'
              : 'No daily learning log entries have been recorded by the student yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.dailyLogs.map((log) => {
            const linkedSession = data.sessions.find((s) => s.id === log.session_id);
            const edits = data.dailyLogEdits.filter((ed) => ed.log_id === log.id);
            const attachments = data.evidenceFiles.filter((f) => f.daily_log_id === log.id);
            const isHistOpen = expandedHistoryId === log.id;

            return (
              <article
                key={log.id}
                className="academic-card p-5 sm:p-6 rounded-2xl space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-mono-code font-medium text-ink">{log.log_date}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-moss" />
                        {log.practice_duration_minutes} mins
                      </span>
                      {linkedSession && (
                        <>
                          <span>•</span>
                          <span className="text-forest font-medium">{linkedSession.title}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif-academic text-2xl font-bold text-forest mt-1">
                      {log.skill_topic}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {edits.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(isHistOpen ? null : log.id)}
                        className="btn-outline-sage inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-muted"
                      >
                        <History className="w-3.5 h-3.5" />
                        {edits.length} Edit{edits.length > 1 ? 's' : ''}
                      </button>
                    )}
                    {role === 'student' && (
                      <>
                        <label className="btn-outline-sage inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-forest cursor-pointer">
                          <Paperclip className="w-3.5 h-3.5 text-moss" />
                          {uploadingForLogId === log.id ? 'Uploading...' : 'Attach Evidence'}
                          <input
                            type="file"
                            className="hidden"
                            accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.txt"
                            onChange={(e) => handleAttachEvidence(log.id, e.target.files)}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => startEdit(log)}
                          className="btn-moss inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-xl bg-ivory-muted border border-line">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-muted mb-1">
                      Activities Performed
                    </p>
                    <p className="text-ink whitespace-pre-wrap">
                      {log.activities_performed || '—'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory-muted border border-line">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-muted mb-1">
                      Concepts Understood
                    </p>
                    <p className="text-ink whitespace-pre-wrap">
                      {log.concepts_understood || '—'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory-muted border border-line">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--status-danger-text)] mb-1">
                      Difficulties Encountered
                    </p>
                    <p className="text-ink whitespace-pre-wrap">
                      {log.difficulties_encountered || 'None noted'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-sage-soft/55 border border-sage-mist/70">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-forest mb-1">
                      Personal Reflection
                    </p>
                    <p className="text-ink whitespace-pre-wrap">
                      {log.personal_reflection || '—'}
                    </p>
                  </div>
                </div>

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {attachments.map((f) => (
                      <div
                        key={f.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-ivory-muted border border-line text-xs text-ink overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewFile(f)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:bg-sage-soft"
                        >
                          <Eye className="w-3.5 h-3.5 text-moss" />
                          {f.original_filename}
                        </button>
                        {role === 'student' && !f.is_preserved_version && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAttachment(f)}
                            className="px-2 py-1.5 text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] border-l border-line"
                            aria-label={`Remove ${f.original_filename}`}
                            title="Delete unpreserved attachment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {isHistOpen && edits.length > 0 && (
                  <div className="p-4 rounded-xl bg-sand-soft/75 border border-sand space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                      Preserved Edit History
                    </p>
                    {edits.map((ed) => (
                      <div key={ed.id} className="p-3 rounded-lg bg-card border border-line text-xs space-y-1">
                        <div className="flex justify-between text-muted">
                          <strong className="text-ink">Snapshot before Edit #{ed.edit_number}</strong>
                          <span>Edited {new Date(ed.edited_at).toLocaleString()}</span>
                        </div>
                        <p className="text-ink">
                          <strong>Topic:</strong> {ed.previous_snapshot.skill_topic} ({ed.previous_snapshot.practice_duration_minutes} mins)
                        </p>
                        {ed.previous_snapshot.personal_reflection && (
                          <p className="text-muted">
                            <strong>Previous reflection:</strong> {ed.previous_snapshot.personal_reflection}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <EvidencePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
