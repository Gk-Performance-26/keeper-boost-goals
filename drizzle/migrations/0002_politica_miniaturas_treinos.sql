DROP POLICY IF EXISTS "Admins manage training thumbnails" ON storage.objects;
CREATE POLICY "Admins manage training thumbnails"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'training-thumbnails' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'training-thumbnails' AND public.has_role(auth.uid(), 'admin'::public.app_role));
