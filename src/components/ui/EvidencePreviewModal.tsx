import { useEffect, useState } from 'react';
import { Download, FileText, Lock, X } from 'lucide-react';
import { createPrivateSignedUrl, formatFileSize } from '../../lib/storage';
import type { EvidenceFile } from '../../types/database';

export function EvidencePreviewModal({
  file,
  onClose,
}: {
  file: EvidenceFile | null;
  onClose: () => void;
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setSignedUrl(null);
      return;
    }
    let mounted = true;
    setLoading(true);
    setErr(null);

    createPrivateSignedUrl(file.storage_path, 900)
      .then((url) => {
        if (mounted) setSignedUrl(url);
      })
      .catch((e) => {
        if (mounted) setErr(e instanceof Error ? e.message : 'Unable to sign URL');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [file]);

  if (!file) return null;

  const isImage = file.mime_type.startsWith('image/');
  const isPdf = file.mime_type === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 bg-[#1F3D2E]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-card border border-line rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-line bg-sage-soft">
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2 text-xs text-forest font-medium mb-0.5">
              <Lock className="w-3.5 h-3.5 shrink-0 text-moss" />
              <span className="truncate">Private Signed Evidence Preview (15-min expiring URL)</span>
            </div>
            <h3 className="font-serif-academic text-xl font-semibold text-forest truncate">
              {file.original_filename}
            </h3>
            <p className="text-xs text-muted">
              {formatFileSize(file.file_size_bytes)} • Uploaded {new Date(file.uploaded_at).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white text-ink transition"
            aria-label="Close preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-5 bg-ivory flex items-center justify-center min-h-[280px]">
          {loading && <p className="text-sm text-muted">Authorising private file access...</p>}
          {err && (
            <div className="p-4 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-sm">
              {err}
            </div>
          )}
          {!loading && !err && signedUrl && (
            <>
              {isImage && (
                <img
                  src={signedUrl}
                  alt={file.original_filename}
                  className="max-h-[62vh] w-auto rounded-xl border border-line object-contain bg-card"
                />
              )}
              {isPdf && (
                <iframe
                  src={signedUrl}
                  title={file.original_filename}
                  className="w-full h-[62vh] rounded-xl border border-line bg-white"
                />
              )}
              {!isImage && !isPdf && (
                <div className="text-center py-8 px-4 space-y-3">
                  <FileText className="w-12 h-12 mx-auto text-moss" />
                  <p className="text-sm text-muted">
                    Inline preview is not available for <span className="font-medium text-ink">{file.mime_type}</span>.
                  </p>
                  <a
                    href={signedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-moss inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                  >
                    <Download className="w-4 h-4" />
                    Download Private File
                  </a>
                </div>
              )}
            </>
          )}
        </div>

        {signedUrl && (
          <div className="px-4 sm:px-5 py-3 border-t border-line bg-card flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted truncate">
              {file.caption ? `Caption: ${file.caption}` : 'Category: ' + file.evidence_category.replace(/_/g, ' ')}
            </span>
            <a
              href={signedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-moss hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Open in new tab
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
