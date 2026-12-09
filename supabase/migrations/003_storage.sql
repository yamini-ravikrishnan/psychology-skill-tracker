-- ============================================================================
-- 003_storage.sql
-- Private Supabase Storage Bucket & Policies (No Public URLs)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'academic-evidence',
  'academic-evidence',
  false,
  15728640, -- 15 MB per file
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Only the two authorised accounts (student and professor) can sign/read files
DROP POLICY IF EXISTS "storage_select_authorized" ON storage.objects;
CREATE POLICY "storage_select_authorized"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'academic-evidence'
  AND public.is_authorized_member()
);

-- Only the student can upload private evidence or weekly memory photographs
DROP POLICY IF EXISTS "storage_insert_student_only" ON storage.objects;
CREATE POLICY "storage_insert_student_only"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'academic-evidence'
  AND public.is_student()
  AND (storage.foldername(name))[1] IN ('practical', 'logs', 'memories')
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Student can delete only files not yet locked into a preserved submission version
DROP POLICY IF EXISTS "storage_delete_student_unpreserved" ON storage.objects;
CREATE POLICY "storage_delete_student_unpreserved"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'academic-evidence'
  AND public.is_student()
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND NOT EXISTS (
    SELECT 1 FROM public.evidence_files ef
    WHERE ef.storage_path = storage.objects.name
      AND ef.is_preserved_version = true
  )
);
