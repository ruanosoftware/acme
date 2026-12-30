-- Permite que un admin edite artículos ajenos. Las imágenes que sube quedan a nombre del dueño del artículo (su carpeta y
-- su fila en `files_index`), para que el dueño pueda seguir editándolo. Ejecutar en el SQL Editor de Supabase.
begin;

-- articles
drop policy "articles: actualizar los suyos" on public.articles;
create policy "articles: actualizar los suyos o admin" on public.articles
for update to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

-- El dueño de un artículo no cambia (además de la copia del template, que ya se conservaba).
create or replace function public.articles_snapshot_template() returns trigger
language plpgsql set search_path = public as $$
begin
	if tg_op = 'INSERT' then
		select t.name, t.liquid, t.fields into new.template_name, new.liquid, new.fields
		from public.templates t
		where t.id = new.template_id and t.active and not t._deleted;
		if not found then
			raise exception 'El template no existe o no está activo';
		end if;
	else
		new.user_id = old.user_id;
		new.template_id = old.template_id;
		new.template_name = old.template_name;
		new.liquid = old.liquid;
		new.fields = old.fields;
	end if;
	return new;
end;
$$;

-- article_files: el archivo debe ser del dueño del artículo.
drop policy "article_files: insertar en los suyos" on public.article_files;
create policy "article_files: insertar en los suyos o admin" on public.article_files
for insert to authenticated with check (
	exists (
		select 1 from public.articles a
		join public.files_index f on f.user_id = a.user_id
		where a.id = article_id and f.id = file_id and (a.user_id = auth.uid() or public.is_admin())
	)
);

drop policy "article_files: modificar en los suyos" on public.article_files;
create policy "article_files: modificar en los suyos o admin" on public.article_files
for update to authenticated
using (
	exists (select 1 from public.articles a where a.id = article_id and (a.user_id = auth.uid() or public.is_admin()))
)
with check (
	exists (
		select 1 from public.articles a
		join public.files_index f on f.user_id = a.user_id
		where a.id = article_id and f.id = file_id and (a.user_id = auth.uid() or public.is_admin())
	)
);

-- files_index y Storage: un admin puede subir a nombre de otro usuario.
drop policy "files_index: insertar los suyos" on public.files_index;
create policy "files_index: insertar los suyos o admin" on public.files_index
for insert to authenticated with check (user_id = auth.uid() or public.is_admin());

drop policy "files: subir a su carpeta" on storage.objects;
create policy "files: subir a su carpeta o admin" on storage.objects
for insert to authenticated
with check (bucket_id = 'files' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

commit;
