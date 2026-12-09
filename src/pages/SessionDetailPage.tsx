import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  History,
  Lock,
  Save,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { EvidenceFile, SessionProgressStatus } from '../types/database';
import { SessionStatusBadge } from '../components/ui/AcademicBadge';
import { PracticalVerificationPanel } from '../components/practicals/PracticalVerificationPanel';
import { EvidencePreviewModal } from '../components/ui/EvidencePreviewModal';

export function SessionDetailPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { sessionNumber } = useParams();
  const { user, role } = useAuth();
  const num = Number(sessionNumber || 1);

  const session = data.sessions.find((s) => s.session_number === num);
  const week = data.weeks.find((w) => w.id === session?.week_id);
  const foundation = data.foundations.find((f) => f.id === session?.foundation_id);
  const topics = data.topics.filter((t) => t.session_id === session?.id);
  const objectives = data.objectives.filter((o) => o.session_id === session?.id);
  const activities = data.activities.filter((a) => a.session_id === session?.id);
  const progress = data.sessionProgress.find((p) => p.session_id === session?.id);
  const history = data.sessionHistory.filter((h) => h.session_id === session?.id);
  const sessionEvidence = data.evidenceFiles.filter((e) => e.session_id === session?.id);

  const [status, setStatus] = useState<SessionProgressStatus>(progress?.status ?? 'not_started');
  const [notes, setNotes] = useState<string>(progress?.personal_notes ?? '');
  const [targetDate, setTargetDate] = useState<string>(progress?.target_date ?? '');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [topicConfidenceDrafts, setTopicConfidenceDrafts] = useState<Record<string, string>>({});
  const [savingTopicNoteId, setSavingTopicNoteId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);

  useEffect(() => {
    setStatus(progress?.status ?? 'not_started');
    setNotes(progress?.personal_notes ?? '');
    setTargetDate(progress?.target_date ?? '');
    setSaveMessage(null);
  }, [session?.id, progress?.status, progress?.personal_notes, progress?.target_date]);

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const t of topics) {
      map[t.id] = data.topicProgress.find((p) => p.topic_id === t.id)?.confidence_note ?? '';
    }
    setTopicConfidenceDrafts(map);
  }, [session?.id, data.topicProgress]);

  if (!session) {
    return (
      <div className="p-8 rounded-2xl bg-[#1E1713] border border-[#42342B]">
        <p className="text-sm text-[#D5C9B4]">Session not found.</p>
        <Link to="/syllabus" className="text-sm text-[#87A88D] underline mt-2 inline-block">
          Return to Syllabus
        </Link>
      </div>
    );
  }

  const handleSaveSessionProgress = async () => {
    if (!supabase || !user || role !== 'student') return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const payload = {
        session_id: session.id,
        student_id: user.id,
        status,
        personal_notes: notes,
        target_date: targetDate || null,
        completed_at: status === 'completed' ? progress?.completed_at || new Date().toISOString() : null,
      };
      const { error } = await supabase
        .from('student_session_progress')
        .upsert(payload, { onConflict: 'session_id' });
      if (error) throw error;

      await supabase.rpc('sync_student_achievements');
      setSaveMessage('Session progress & personal notes saved.');
      await onRefresh();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTopic = async (topicId: string, currentlyUnderstood: boolean) => {
    if (!supabase || !user || role !== 'student') return;
    await supabase.from('student_topic_progress').upsert(
      {
        topic_id: topicId,
        student_id: user.id,
        is_understood: !currentlyUnderstood,
        confidence_note: topicConfidenceDrafts[topicId] ?? '',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'topic_id' }
    );
    await onRefresh();
  };

  const handleSaveTopicConfidence = async (topicId: string, understood: boolean) => {
    if (!supabase || !user || role !== 'student') return;
    setSavingTopicNoteId(topicId);
    try {
      await supabase.from('student_topic_progress').upsert(
        {
          topic_id: topicId,
          student_id: user.id,
          is_understood: understood,
          confidence_note: (topicConfidenceDrafts[topicId] ?? '').trim(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'topic_id' }
      );
      await onRefresh();
    } finally {
      setSavingTopicNoteId(null);
    }
  };

  return (
    <div className="space-y-7">
      {/* Breadcrumb & Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/syllabus"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#87A88D] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Syllabus Explorer
        </Link>
        <div className="flex items-center gap-2">
          {num > 1 && (
            <Link
              to={`/sessions/${num - 1}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#241C17] border border-[#42342B] text-xs font-medium text-[#F5EFE4] hover:bg-[#2D231D]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Session {num - 1}
            </Link>
          )}
          {num < 24 && (
            <Link
              to={`/sessions/${num + 1}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#241C17] border border-[#42342B] text-xs font-medium text-[#F5EFE4] hover:bg-[#2D231D]"
            >
              Session {num + 1} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Session Header */}
      <section className="rounded-3xl bg-[#241C17] border border-[#42342B] p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.16em] text-[#87A88D] font-semibold">
              {foundation?.title}
            </p>
            <p className="text-xs text-[#D49A9A] font-medium">
              Week {week?.week_number}: {week?.title}
            </p>
          </div>
          <SessionStatusBadge status={progress?.status ?? 'not_started'} />
        </div>
        <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4]">
          {session.title}
        </h2>
      </section>

      {/* Topics & Objectives */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#87A88D]" />
            Learning Topics (Syllabus Verbatim)
          </h3>
          <div className="space-y-2.5">
            {topics.map((topic) => {
              const tp = data.topicProgress.find((p) => p.topic_id === topic.id);
              const understood = tp?.is_understood ?? false;
              return (
                <div
                  key={topic.id}
                  className="p-3 rounded-xl bg-[#241C17]/80 border border-[#42342B] space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2.5 text-sm text-[#F5EFE4] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={understood}
                        disabled={role !== 'student'}
                        onChange={() => handleToggleTopic(topic.id, understood)}
                        className="accent-[#C9A45C]"
                      />
                      <span className={understood ? 'line-through text-[#D5C9B4]' : ''}>
                        {topic.title}
                      </span>
                    </label>
                    {understood && <CheckCircle2 className="w-4 h-4 text-[#87A88D] shrink-0" />}
                  </div>

                  {(role === 'student' || tp?.confidence_note) && (
                    <div className="flex flex-col sm:flex-row gap-1.5 pl-6">
                      <input
                        type="text"
                        disabled={role !== 'student'}
                        value={topicConfidenceDrafts[topic.id] ?? ''}
                        onChange={(e) =>
                          setTopicConfidenceDrafts((prev) => ({
                            ...prev,
                            [topic.id]: e.target.value,
                          }))
                        }
                        placeholder="Topic confidence note..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#1E1713] border border-[#42342B] text-xs disabled:opacity-80"
                      />
                      {role === 'student' && (
                        <button
                          type="button"
                          disabled={savingTopicNoteId === topic.id}
                          onClick={() => handleSaveTopicConfidence(topic.id, understood)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#1E1713] border border-[#42342B] text-[11px] font-medium text-[#87A88D] hover:bg-[#2D231D] shrink-0"
                        >
                          {savingTopicNoteId === topic.id ? 'Saving...' : 'Save Note'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              Learning Objectives
            </h3>
            <ul className="space-y-2 text-sm text-[#F5EFE4]">
              {objectives.map((obj) => (
                <li key={obj.id} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#241C17]/70 border border-[#42342B]">
                  <span className="text-[#C9A45C] font-bold">•</span>
                  <span>{obj.objective_text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Student Progress Status & Personal Notes */}
          <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
                Progress &amp; Personal Study Notes
              </h3>
              {role === 'professor' && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#2D231D] text-[#D5C9B4] font-medium">
                  Read-Only for Professor
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                  Student Progress Status
                </label>
                <select
                  value={status}
                  disabled={role !== 'student'}
                  onChange={(e) => setStatus(e.target.value as SessionProgressStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-sm disabled:opacity-75"
                >
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                  Target Study Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  disabled={role !== 'student'}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-sm disabled:opacity-75"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Personal Notes
              </label>
              <textarea
                rows={4}
                value={notes}
                disabled={role !== 'student'}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key definitions, questions, textbook citations, or insights..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-sm disabled:opacity-80"
              />
            </div>

            {role === 'student' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveSessionProgress}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-xs font-medium hover:bg-[#274437] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Progress & Notes'}
                </button>
                {saveMessage && <span className="text-xs text-[#87A88D]">{saveMessage}</span>}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Practical Activities & Double Verification */}
      <section className="space-y-4">
        <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
          Related Practical Activities &amp; Double Verification
        </h3>
        {activities.map((act) => (
          <PracticalVerificationPanel
            key={act.id}
            activity={act}
            data={data}
            onRefresh={onRefresh}
          />
        ))}
      </section>

      {/* Related Evidence & Completion History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#87A88D]" />
            Related Private Evidence ({sessionEvidence.length})
          </h3>
          {sessionEvidence.length === 0 ? (
            <p className="text-xs text-[#D5C9B4]">No evidence files linked to this session yet.</p>
          ) : (
            <div className="space-y-2">
              {sessionEvidence.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPreviewFile(f)}
                  className="w-full flex items-center justify-between gap-2 p-3 rounded-xl bg-[#241C17]/80 border border-[#42342B] hover:border-[#87A88D] text-xs text-left"
                >
                  <span className="truncate font-medium text-[#F5EFE4]">{f.original_filename}</span>
                  <span className="inline-flex items-center gap-1 text-[#87A88D] shrink-0">
                    <Eye className="w-3.5 h-3.5" /> View
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-[#1E1713] border border-[#42342B] space-y-3">
          <h3 className="font-serif-academic text-xl font-bold text-[#F5EFE4] flex items-center gap-2">
            <History className="w-4 h-4 text-[#C9A45C]" />
            Session Completion History
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-[#D5C9B4]">No progress status changes recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {history.map((h) => (
                <div key={h.id} className="p-3 rounded-xl bg-[#241C17]/80 border border-[#42342B] text-xs">
                  <div className="flex justify-between text-[#D5C9B4]">
                    <span>
                      {h.previous_status ? `${h.previous_status} → ` : ''}
                      <strong className="text-[#F5EFE4]">{h.new_status}</strong>
                    </span>
                    <span>{new Date(h.changed_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <EvidencePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
