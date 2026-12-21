-- Permite a los admins borrar artículos ajenos junto con sus vínculos y archivos (además del dueño, que ya podía).
-- Ejecutar en el SQL Editor de Supabase.
drop policy if exists "articles: borrar los suyos" on public.articles;
create policy "articles: borrar los suyos o admin" on public.articles
for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "article_files: borrar de los suyos" on public.article_files;
create policy "article_files: borrar de los suyos o admin" on public.article_files
for delete to authenticated using (
	public.is_admin()
	or exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
);

drop policy if exists "files_index: borrar los suyos" on public.files_index;
create policy "files_index: borrar los suyos o admin" on public.files_index
for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "files: borrar los suyos" on storage.objects;
create policy "files: borrar los suyos o admin" on storage.objects
for delete to authenticated
using (
	bucket_id = 'files'
	and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);
