-- As fotos das listas ficam numa pasta privada: qualquer pessoa com conta as pode ver, só os admins as mudam.
DROP POLICY IF EXISTS "Signed-in users view training thumbnails" ON storage.objects;
CREATE POLICY "Signed-in users view training thumbnails"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'training-thumbnails');
