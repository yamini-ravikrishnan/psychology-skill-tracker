import { describe, expect, it } from 'vitest';
import {
  clearSignedUrlCache,
  findDuplicateEvidence,
  formatFileSize,
  MAX_EVIDENCE_BYTES,
  validateEvidenceFile,
} from '../storage';

describe('validateEvidenceFile', () => {
  it('accepts valid PDF and image files within 15 MB limit', () => {
    const pdf = new File(['%PDF-1.4'], 'assignment.pdf', { type: 'application/pdf' });
    const img = new File(['pngbytes'], 'brain-diagram.png', { type: 'image/png' });
    expect(validateEvidenceFile(pdf)).toBeNull();
    expect(validateEvidenceFile(img)).toBeNull();
  });

  it('rejects unsupported executable or script MIME types', () => {
    const exe = new File(['mz'], 'malware.exe', { type: 'application/x-msdownload' });
    expect(validateEvidenceFile(exe)).toContain('Unsupported file type');
  });

  it('rejects empty files and files exceeding 15 MB', () => {
    const empty = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validateEvidenceFile(empty)).toContain('empty');

    const oversized = {
      name: 'huge.pdf',
      type: 'application/pdf',
      size: MAX_EVIDENCE_BYTES + 1,
    } as File;
    expect(validateEvidenceFile(oversized)).toContain('15 MB');
  });

  it('formats byte sizes readably', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('detects duplicate evidence uploads by filename, size, and MIME type', () => {
    const existing = [
      {
        original_filename: 'Notes.PDF',
        file_size_bytes: 1024,
        mime_type: 'application/pdf',
      },
    ];
    expect(
      findDuplicateEvidence(existing, {
        name: 'notes.pdf',
        size: 1024,
        type: 'application/pdf',
      })
    ).toEqual(existing[0]);

    expect(
      findDuplicateEvidence(existing, {
        name: 'notes.pdf',
        size: 2048,
        type: 'application/pdf',
      })
    ).toBeNull();

    expect(() => clearSignedUrlCache()).not.toThrow();
  });
});
