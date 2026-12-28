DROP POLICY IF EXISTS "Signed-in users view training thumbnails" ON storage.objects;

CREATE POLICY "Signed-in users view training thumbnails"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'training-thumbnails'
    AND (select auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.trainings AS training
      WHERE training.is_published
        AND training.thumbnail_url = storage.objects.name
    )
  );