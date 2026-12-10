-- Política de borrado en storage.objects (bucket `files`): cada usuario solo borra archivos de su carpeta `<user_id>/...`.
-- Sin ella, remove() no da error pero devuelve una lista vacía y los archivos no se borran. Ejecutar en el SQL Editor de Supabase.
drop policy if exists "files: borrar los suyos" on storage.objects;
create policy "files: borrar los suyos" on storage.objects
for delete to authenticated
using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
