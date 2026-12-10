import { supabase } from './supabase';
import type { EvidenceCategory, EvidenceFile } from '../types/database';

export const MAX_EVIDENCE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_EVIDENCE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
] as const;

export function validateEvidenceFile(file: File): string | null {
  if (!ALLOWED_EVIDENCE_MIME_TYPES.includes(file.type as (typeof ALLOWED_EVIDENCE_MIME_TYPES)[number])) {
    return 'Unsupported file type. Please upload JPEG, PNG, WebP, PDF, DOCX, or TXT files.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > MAX_EVIDENCE_BYTES) {
    return 'File exceeds the 15 MB size limit.';
  }
  return null;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

export interface UploadEvidenceParams {
  file: File;
  uploaderId: string;
  scope: 'practical' | 'logs' | 'memories';
  scopeFolder: string;
  category: EvidenceCategory;
  caption?: string;
  sessionId?: string | null;
  activityId?: string | null;
  dailyLogId?: string | null;
  weeklyMemoryId?: string | null;
}

export async function uploadPrivateEvidence(params: UploadEvidenceParams): Promise<EvidenceFile> {
  if (!supabase) throw new Error('Supabase client is not configured.');

  const validationError = validateEvidenceFile(params.file);
  if (validationError) throw new Error(validationError);

  const uniqueName = `${crypto.randomUUID()}-${sanitizeFilename(params.file.name)}`;
  const storagePath = `${params.scope}/${params.uploaderId}/${params.scopeFolder}/${uniqueName}`;

  const { error: uploadErr } = await supabase.storage
    .from('academic-evidence')
    .upload(storagePath, params.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: params.file.type,
    });

  if (uploadErr) {
    throw new Error(`Private upload failed: ${uploadErr.message}`);
  }

  const { data, error: insertErr } = await supabase
    .from('evidence_files')
    .insert({
      uploader_id: params.uploaderId,
      session_id: params.sessionId ?? null,
      activity_id: params.activityId ?? null,
      daily_log_id: params.dailyLogId ?? null,
      weekly_memory_id: params.weeklyMemoryId ?? null,
      evidence_category: params.category,
      storage_bucket: 'academic-evidence',
      storage_path: storagePath,
      original_filename: params.file.name,
      mime_type: params.file.type,
      file_size_bytes: params.file.size,
      caption: params.caption?.trim() ?? '',
      is_preserved_version: false,
    })
    .select()
    .single();

  if (insertErr || !data) {
    // Rollback orphaned object if DB metadata failed
    await supabase.storage.from('academic-evidence').remove([storagePath]);
    throw new Error(`Failed to record evidence metadata: ${insertErr?.message ?? 'Unknown error'}`);
  }

  return data as EvidenceFile;
}

export function findDuplicateEvidence<
  T extends Pick<EvidenceFile, 'original_filename' | 'file_size_bytes' | 'mime_type'>
>(existingFiles: T[], file: Pick<File, 'name' | 'size' | 'type'>): T | null {
  const normalizedTarget = file.name.trim().toLowerCase();
  return (
    existingFiles.find(
      (existing) =>
        existing.original_filename.trim().toLowerCase() === normalizedTarget &&
        existing.file_size_bytes === file.size &&
        existing.mime_type === file.type
    ) ?? null
  );
}

// Session-only in-memory signed URL cache (never persisted to localStorage or SW cache)
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export function clearSignedUrlCache(): void {
  signedUrlCache.clear();
}

export async function createPrivateSignedUrl(
  storagePath: string,
  expiresInSeconds = 1800
): Promise<string> {
  if (!supabase) throw new Error('Supabase client is not configured.');

  const cached = signedUrlCache.get(storagePath);
  if (cached && Date.now() + 60_000 < cached.expiresAt) {
    return cached.url;
  }

  const { data, error } = await supabase.storage
    .from('academic-evidence')
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`Unable to generate private signed URL: ${error?.message ?? 'Unknown error'}`);
  }

  signedUrlCache.set(storagePath, {
    url: data.signedUrl,
    expiresAt: Date.now() + expiresInSeconds * 1000,
  });

  return data.signedUrl;
}

export async function removeUnpreservedEvidence(file: EvidenceFile): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  if (file.is_preserved_version) {
    throw new Error('Preserved evidence from a submitted or verified version cannot be deleted.');
  }

  const { error: dbErr } = await supabase.from('evidence_files').delete().eq('id', file.id);
  if (dbErr) throw new Error(dbErr.message);

  signedUrlCache.delete(file.storage_path);
  await supabase.storage.from(file.storage_bucket).remove([file.storage_path]);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
