import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Eye,
  Heart,
  ImagePlus,
  Lock,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  createPrivateSignedUrl,
  findDuplicateEvidence,
  removeUnpreservedEvidence,
  uploadPrivateEvidence,
} from '../lib/storage';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { EvidenceFile } from '../types/database';
import { EvidencePreviewModal } from '../components/ui/EvidencePreviewModal';
import { LondonArchDivider } from '../components/illustrations/AcademicMotifs';

function PrivateMemoryThumbnail({
  file,
  onClick,
  onDelete,
}: {
  file: EvidenceFile;
  onClick: () => void;
  onDelete?: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = file.mime_type.startsWith('image/');

  useEffect(() => {
    if (!isImage) return;
    let active = true;
    createPrivateSignedUrl(file.storage_path, 900)
      .then((signed) => {
        if (active) setUrl(signed);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [file.storage_path, isImage]);

  return (
    <div className="group relative rounded-2xl overflow-hidden border border-line bg-ivory-muted aspect-square">
      <button
        type="button"
        onClick={onClick}
        className="w-full h-full flex flex-col items-center justify-center hover:border-moss transition text-left"
      >
        {isImage && url ? (
          <img
            src={url}
            alt={file.caption || file.original_filename}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="p-3 text-center space-y-1">
            <Eye className="w-6 h-6 mx-auto text-moss" />
            <p className="text-[11px] font-medium text-ink line-clamp-2">
              {file.original_filename}
            </p>
          </div>
        )}
        <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-card/90 border border-sand text-forest font-medium text-[10px]">
          {file.evidence_category === 'certificate' ? 'Certificate' : 'Memory'}
        </span>
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-card/95 border border-[var(--status-danger-border)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] transition shadow-xs"
          aria-label={`Delete ${file.original_filename}`}
          title="Delete unpreserved keepsake"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function WeeklyMemoriesPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { user, role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialWeek = Number(searchParams.get('week') || 1);
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(initialWeek);

  const selectedWeek =
    data.weeks.find((w) => w.week_number === selectedWeekNum) ?? data.weeks[0];
  const currentMemory = data.weeklyMemories.find((m) => m.week_id === selectedWeek?.id) ?? null;
  const currentReview = data.weeklyReviews.find((r) => r.week_id === selectedWeek?.id) ?? null;
  const weekMedia = data.evidenceFiles.filter(
    (e) => currentMemory && e.weekly_memory_id === currentMemory.id
  );

  // Student form state
  const [achievementDesc, setAchievementDesc] = useState('');
  const [somethingLearned, setSomethingLearned] = useState('');
  const [proudMoment, setProudMoment] = useState('');
  const [personalReflection, setPersonalReflection] = useState('');
  const [nextWeekIntention, setNextWeekIntention] = useState('');
  const [uploadKind, setUploadKind] = useState<'weekly_memory' | 'certificate'>('weekly_memory');
  const [uploadCaption, setUploadCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Professor review state
  const [profStatus, setProfStatus] = useState<'acknowledged' | 'needs_reflection'>('acknowledged');
  const [profNote, setProfNote] = useState('');
  const [confirmDeleteMemory, setConfirmDeleteMemory] = useState(false);

  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);

  useEffect(() => {
    setAchievementDesc(currentMemory?.achievement_description ?? '');
    setSomethingLearned(currentMemory?.something_learned ?? '');
    setProudMoment(currentMemory?.proud_moment ?? '');
    setPersonalReflection(currentMemory?.personal_reflection ?? '');
    setNextWeekIntention(currentMemory?.next_week_intention ?? '');
    setProfStatus(
      currentReview?.status === 'needs_reflection' ? 'needs_reflection' : 'acknowledged'
    );
    setProfNote(currentReview?.professor_note ?? '');
    setConfirmDeleteMemory(false);
    setStatusMsg(null);
  }, [selectedWeek?.id, currentMemory, currentReview]);

  const ensureMemoryRecord = async (): Promise<string> => {
    if (currentMemory) return currentMemory.id;
    if (!supabase || !user || !selectedWeek) throw new Error('Unable to initialise weekly memory.');

    const { data: created, error } = await supabase
      .from('weekly_memories')
      .insert({
        week_id: selectedWeek.id,
        student_id: user.id,
      })
      .select()
      .single();
    if (error || !created) throw error ?? new Error('Insert failed.');
    return created.id as string;
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || role !== 'student' || !selectedWeek) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const hasContent = Boolean(
        achievementDesc.trim() ||
          somethingLearned.trim() ||
          proudMoment.trim() ||
          personalReflection.trim()
      );
      const { error } = await supabase.from('weekly_memories').upsert(
        {
          week_id: selectedWeek.id,
          student_id: user.id,
          achievement_description: achievementDesc.trim(),
          something_learned: somethingLearned.trim(),
          proud_moment: proudMoment.trim(),
          personal_reflection: personalReflection.trim(),
          next_week_intention: nextWeekIntention.trim(),
          is_captured: hasContent,
          captured_at: hasContent ? currentMemory?.captured_at || new Date().toISOString() : null,
        },
        { onConflict: 'week_id' }
      );
      if (error) throw error;
      await supabase.rpc('sync_student_achievements');
      setStatusMsg(`Week ${selectedWeek.week_number} memory saved to your gallery!`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAttachment = async (file: EvidenceFile) => {
    if (role !== 'student') return;
    setStatusMsg(null);
    try {
      await removeUnpreservedEvidence(file);
      setStatusMsg(`Removed "${file.original_filename}" (audit logged).`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to delete attachment.');
    }
  };

  const handleDeleteMemory = async () => {
    if (!supabase || role !== 'student' || !currentMemory || !selectedWeek) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      for (const file of weekMedia) {
        if (!file.is_preserved_version) {
          await removeUnpreservedEvidence(file);
        }
      }
      const { error } = await supabase
        .from('weekly_memories')
        .delete()
        .eq('id', currentMemory.id);
      if (error) throw error;

      setConfirmDeleteMemory(false);
      setStatusMsg(`Week ${selectedWeek.week_number} memory deleted (audit record preserved).`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to delete weekly memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhotoOrCert = async (files: FileList | null) => {
    if (!supabase || !files || files.length === 0 || !user || role !== 'student' || !selectedWeek) return;
    const selected = files[0];
    if (findDuplicateEvidence(weekMedia, selected)) {
      setStatusMsg(`"${selected.name}" is already uploaded to this week's memory page.`);
      return;
    }
    setUploading(true);
    setStatusMsg(null);
    try {
      const memoryId = await ensureMemoryRecord();
      await uploadPrivateEvidence({
        file: selected,
        uploaderId: user.id,
        scope: 'memories',
        scopeFolder: `week-${selectedWeek.week_number}`,
        category: uploadKind,
        caption: uploadCaption,
        weeklyMemoryId: memoryId,
      });
      await supabase
        .from('weekly_memories')
        .update({ is_captured: true, captured_at: new Date().toISOString() })
        .eq('id', memoryId);
      await supabase.rpc('sync_student_achievements');
      setUploadCaption('');
      setStatusMsg('Uploaded privately to this week’s memory page!');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleProfessorAcknowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || role !== 'professor' || !selectedWeek || !currentMemory) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const { error } = await supabase.from('weekly_reviews').upsert(
        {
          weekly_memory_id: currentMemory.id,
          week_id: selectedWeek.id,
          professor_id: user.id,
          status: profStatus,
          professor_note: profNote.trim(),
          acknowledged_at: new Date().toISOString(),
        },
        { onConflict: 'week_id' }
      );
      if (error) throw error;
      setStatusMsg(`Week ${selectedWeek.week_number} review saved.`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save weekly acknowledgement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="academic-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-moss font-semibold flex items-center gap-1.5">
              <Camera className="w-4 h-4" />
              Weekly Completion Corner
            </p>
            <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
              CAPTURE &amp; THERE YOU ARE!
            </h2>
            <p className="text-sm text-muted mt-1 max-w-2xl">
              Every week of your 12-week psychology journey holds its own memory page—preserving
              photographs, certificates, proud moments, lessons learned, and next-week intentions.
            </p>
          </div>
          <div className="text-xs text-muted bg-sage-soft border border-sage-mist/70 px-4 py-3 rounded-2xl">
            <p className="font-semibold text-forest">
              {data.weeklyMemories.filter((m) => m.is_captured).length} / 12 Weeks Captured
            </p>
            <p>{data.weeklyReviews.filter((r) => r.status === 'acknowledged').length} Professor Acknowledged</p>
          </div>
        </div>
      </section>

      {/* 12-Week Selector Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-12 gap-2">
        {data.weeks.map((w) => {
          const mem = data.weeklyMemories.find((m) => m.week_id === w.id);
          const rev = data.weeklyReviews.find((r) => r.week_id === w.id);
          const active = w.week_number === selectedWeekNum;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                setSelectedWeekNum(w.week_number);
                setSearchParams({ week: String(w.week_number) });
              }}
              className={`p-2.5 rounded-xl border text-center transition ${
                active
                  ? 'bg-forest text-white border-forest shadow-xs'
                  : mem?.is_captured
                    ? 'bg-sand-soft border-sand text-forest hover:border-moss'
                    : 'bg-card border-line text-muted hover:bg-sage-soft'
              }`}
            >
              <p className="text-xs font-bold">Wk {w.week_number}</p>
              <p className="text-[10px] opacity-85 mt-0.5">
                {rev?.status === 'acknowledged' ? 'Verified ✓' : mem?.is_captured ? 'Captured' : 'Open'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Week Memory Page */}
      {selectedWeek && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Memory Reflection Form / Read-Only View */}
          <div className="academic-card lg:col-span-7 p-6 rounded-3xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-moss">
                  Memory Page • Week {selectedWeek.week_number}
                </span>
                <h3 className="font-serif-academic text-2xl sm:text-3xl font-bold text-forest">
                  {selectedWeek.title}
                </h3>
              </div>
              {currentReview?.status === 'acknowledged' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-text)] text-xs font-semibold border border-[var(--status-success-border)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Professor Acknowledged
                </span>
              )}
            </div>

            {statusMsg && (
              <div className="p-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-text)] text-xs">
                {statusMsg}
              </div>
            )}

            <form onSubmit={handleSaveMemory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Achievement Description
                </label>
                <input
                  type="text"
                  disabled={role !== 'student'}
                  value={achievementDesc}
                  onChange={(e) => setAchievementDesc(e.target.value)}
                  placeholder="Headline milestone or breakthrough from this week..."
                  className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Something Learned
                </label>
                <textarea
                  rows={2}
                  disabled={role !== 'student'}
                  value={somethingLearned}
                  onChange={(e) => setSomethingLearned(e.target.value)}
                  placeholder="One insight that changed how you think about psychology..."
                  className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest mb-1 flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-moss" />
                  A Proud Moment
                </label>
                <textarea
                  rows={2}
                  disabled={role !== 'student'}
                  value={proudMoment}
                  onChange={(e) => setProudMoment(e.target.value)}
                  placeholder="What are you quietly proud of accomplishing this week?"
                  className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Personal Reflection
                </label>
                <textarea
                  rows={3}
                  disabled={role !== 'student'}
                  value={personalReflection}
                  onChange={(e) => setPersonalReflection(e.target.value)}
                  placeholder="Honest reflections on your energy, curiosity, and growth..."
                  className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest mb-1">
                  Next Week&apos;s Intention
                </label>
                <input
                  type="text"
                  disabled={role !== 'student'}
                  value={nextWeekIntention}
                  onChange={(e) => setNextWeekIntention(e.target.value)}
                  placeholder="One clear, gentle intention for the coming week..."
                  className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-80"
                />
              </div>

              {role === 'student' && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving Memory...' : 'Save Weekly Memory Page'}
                  </button>

                  {currentMemory && !confirmDeleteMemory && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMemory(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--status-danger-border)] text-[var(--status-danger-text)] bg-card text-xs font-medium hover:bg-[var(--status-danger-bg)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Week Memory
                    </button>
                  )}

                  {currentMemory && confirmDeleteMemory && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleDeleteMemory}
                        className="px-3.5 py-2 rounded-xl bg-[#8A2C2C] text-white text-xs font-medium hover:bg-[#702222]"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMemory(false)}
                        className="btn-outline-sage px-3 py-2 rounded-xl text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Professor Acknowledgement Section */}
            <div className="pt-4 border-t border-line">
              {role === 'professor' ? (
                currentMemory ? (
                  <form onSubmit={handleProfessorAcknowledge} className="space-y-3 p-4 rounded-2xl bg-sage-soft/55 border border-sage-mist">
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                      Professor Weekly Acknowledgement
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-ink">
                      <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                        <input
                          type="radio"
                          checked={profStatus === 'acknowledged'}
                          onChange={() => setProfStatus('acknowledged')}
                          className="accent-[#6F7F4E]"
                        />
                        Acknowledge Weekly Completion
                      </label>
                      <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                        <input
                          type="radio"
                          checked={profStatus === 'needs_reflection'}
                          onChange={() => setProfStatus('needs_reflection')}
                          className="accent-[#6F7F4E]"
                        />
                        Invite Further Reflection
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      value={profNote}
                      onChange={(e) => setProfNote(e.target.value)}
                      placeholder="Write a warm, encouraging faculty note for this week..."
                      className="academic-input w-full px-3 py-2 rounded-xl text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-moss px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                      Save Weekly Review
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-muted italic">
                    Student has not captured a memory entry for Week {selectedWeek.week_number} yet.
                  </p>
                )
              ) : (
                currentReview && (
                  <div className="p-4 rounded-2xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-success-text)]">
                      Professor&apos;s Weekly Note ({new Date(currentReview.acknowledged_at).toLocaleDateString()})
                    </p>
                    <p className="text-sm text-ink">
                      {currentReview.professor_note || 'Weekly completion acknowledged.'}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Right: Private Photographs & Certificates */}
          <div className="academic-card lg:col-span-5 p-6 rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-serif-academic text-2xl font-bold text-forest">
                Weekly Keepsakes ({weekMedia.length})
              </h4>
              <Lock className="w-4 h-4 text-moss" />
            </div>

            {role === 'student' && (
              <div className="p-4 rounded-2xl bg-ivory-muted border border-line space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={uploadKind}
                    onChange={(e) => setUploadKind(e.target.value as 'weekly_memory' | 'certificate')}
                    className="academic-input px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="weekly_memory">Photograph / Keepsake</option>
                    <option value="certificate">Certificate</option>
                  </select>
                  <input
                    type="text"
                    value={uploadCaption}
                    onChange={(e) => setUploadCaption(e.target.value)}
                    placeholder="Caption..."
                    className="academic-input px-3 py-2 rounded-xl text-xs"
                  />
                </div>
                <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 border-dashed border-sage-mist bg-sage-soft/50 hover:bg-sage-soft text-xs font-semibold text-forest cursor-pointer transition">
                  <ImagePlus className="w-4 h-4 text-moss" />
                  {uploading ? 'Uploading privately...' : 'Upload Photograph or Certificate'}
                  <input
                    type="file"
                    className="hidden"
                    disabled={uploading}
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={(e) => handleUploadPhotoOrCert(e.target.files)}
                  />
                </label>
              </div>
            )}

            {weekMedia.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">
                No photographs or certificates uploaded for Week {selectedWeek.week_number} yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {weekMedia.map((file) => (
                  <PrivateMemoryThumbnail
                    key={file.id}
                    file={file}
                    onClick={() => setPreviewFile(file)}
                    onDelete={
                      role === 'student' && !file.is_preserved_version
                        ? () => handleDeleteAttachment(file)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <LondonArchDivider label="Chronological Memory Gallery" />

      {/* Chronological Weekly Memory Gallery */}
      <section className="space-y-4">
        <h3 className="font-serif-academic text-2xl font-bold text-forest flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-moss" />
          Chronological Weekly Memory Gallery
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.weeks.map((w) => {
            const mem = data.weeklyMemories.find((m) => m.week_id === w.id);
            const rev = data.weeklyReviews.find((r) => r.week_id === w.id);
            const countMedia = data.evidenceFiles.filter(
              (f) => mem && f.weekly_memory_id === mem.id
            ).length;

            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWeekNum(w.week_number);
                  setSearchParams({ week: String(w.week_number) });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`p-5 rounded-2xl border text-left transition flex flex-col justify-between ${
                  mem?.is_captured
                    ? 'bg-card border-sand hover:border-moss shadow-2xs'
                    : 'bg-ivory-muted border-line opacity-85 hover:opacity-100 hover:border-sage-mist'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-moss">
                      Week {w.week_number}
                    </span>
                    <span className="text-forest font-medium">
                      {rev?.status === 'acknowledged'
                        ? 'Acknowledged ✓'
                        : mem?.is_captured
                          ? `${countMedia} keepsake${countMedia === 1 ? '' : 's'}`
                          : 'Not yet captured'}
                    </span>
                  </div>
                  <h4 className="font-serif-academic text-xl font-bold text-forest">
                    {w.title}
                  </h4>
                  {mem?.is_captured ? (
                    <>
                      {mem.achievement_description && (
                        <p className="text-xs font-medium text-ink line-clamp-2">
                          {mem.achievement_description}
                        </p>
                      )}
                      {mem.proud_moment && (
                        <p className="text-xs italic text-muted line-clamp-2">
                          &ldquo;{mem.proud_moment}&rdquo;
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-muted">
                      Click to open Week {w.week_number} memory page.
                    </p>
                  )}
                </div>
                {mem?.next_week_intention && (
                  <p className="mt-3 pt-2 border-t border-line text-[11px] text-forest line-clamp-1">
                    Intention: {mem.next_week_intention}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <EvidencePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
