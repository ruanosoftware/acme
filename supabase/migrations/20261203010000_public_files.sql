-- Archivos públicos: cualquiera (anónimo o registrado) puede ver los archivos y el índice con solo tener el link.
-- Subir, modificar y borrar sigue siendo solo del dueño. Ejecutar en el SQL Editor de Supabase.

-- El bucket pasa a público: las URLs públicas se sirven sin pasar por RLS.
update storage.buckets set public = true where id = 'files';

-- Ya no hace falta leer storage.objects por API (el listado sale de files_index).
drop policy if exists "files: ver los suyos" on storage.objects;

-- El índice es de lectura pública.
drop policy if exists "files_index: ver los suyos" on public.files_index;
create policy "files_index: lectura pública" on public.files_index
for select to anon, authenticated using (true);
