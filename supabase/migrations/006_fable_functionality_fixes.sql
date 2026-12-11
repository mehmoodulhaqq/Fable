
-- ============================================================
-- Fable — Migration 006
-- Functionality and storage security fixes
--
-- Purpose:
-- 1. Restrict private gallery image reads to their owners.
--
-- Existing migrations 001–005 and seed.sql remain untouched.
-- This migration is forward-only.
-- ============================================================


-- ============================================================
-- 1. Fix private gallery image access
-- ============================================================
--
-- The original policy allowed every authenticated user to read
-- every object in the gallery-private bucket.
--
-- Gallery uploads already use this path structure:
--   <user_id>/<filename>
--
-- Remove the overly broad policy before creating the
-- owner-only policy. Storage policies are permissive by default,
-- so simply adding a stricter policy would not be sufficient.


DROP POLICY IF EXISTS "gallery_images_are_private"
ON storage.objects;


CREATE POLICY "gallery_images_are_private"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'gallery-private'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);


-- ============================================================
-- End of migration 006
-- ============================================================
