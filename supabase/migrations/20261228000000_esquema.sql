-- Esquema completo de la base: tablas, funciones, triggers, permisos (RLS) y Storage.
-- Solo para instalaciones desde cero, en el SQL Editor de Supabase. NO ejecutar sobre una base que ya tenga estas tablas
-- (falla en la primera y no cambia nada). Después ejecutar 20261228010000_templates_iniciales.sql.
begin;

-- Funciones comunes --------------------------------------------------------------------------------------------------
create function public.files_index_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create function public.articles_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create function public.templates_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

-- users: perfil y rol de cada cuenta de Supabase Auth ----------------------------------------------------------------
create table public.users (
	id uuid primary key references auth.users (id) on delete cascade,
	firstname text,
	lastname text,
	role text not null default 'user' check (role in ('user', 'admin')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false
);

-- ¿El usuario actual es admin? security definer evita la recursión de RLS al consultar la propia tabla.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
	select exists (select 1 from public.users where id = auth.uid() and role = 'admin' and not _deleted);
$$;

-- Al crear una cuenta, crea su perfil. El rol NUNCA se toma de los metadatos (los controla el cliente).
create function public.users_handle_new_auth() returns trigger
language plpgsql security definer set search_path = public as $$
begin
	insert into public.users (id, firstname, lastname)
	values (new.id, new.raw_user_meta_data ->> 'firstname', new.raw_user_meta_data ->> 'lastname');
	return new;
end;
$$;

create trigger users_on_auth_created after insert on auth.users
for each row execute function public.users_handle_new_auth();

-- Mantiene updated_at y bloquea cambios de rol a quien no sea admin.
-- Si auth.uid() es null (SQL Editor / service role) se permite: así se asigna el primer admin.
create function public.users_guard() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
		raise exception 'Solo un admin puede cambiar el rol';
	end if;
	return new;
end;
$$;

create trigger users_guard before update on public.users
for each row execute function public.users_guard();

alter table public.users enable row level security;

create policy "users: ver el suyo o todos si admin" on public.users
for select to authenticated using (id = auth.uid() or public.is_admin());

create policy "users: editar el suyo o todos si admin" on public.users
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

-- Sin políticas de insert/delete: las filas las crea el trigger y se borran en cascada con la cuenta.

-- Perfiles para las cuentas que ya existan en el proyecto.
insert into public.users (id, firstname, lastname)
select id, raw_user_meta_data ->> 'firstname', raw_user_meta_data ->> 'lastname' from auth.users
on conflict (id) do nothing;

-- files_index: índice de los archivos del bucket `files` --------------------------------------------------------------
create table public.files_index (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
	path text not null unique, -- ruta dentro del bucket: <user_id>/<uuid>-<nombre>
	name text not null, -- nombre original del archivo
	mime_type text,
	size bigint,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false
);

create index files_index_user_id_idx on public.files_index (user_id);

create trigger files_index_touch before update on public.files_index
for each row execute function public.files_index_touch();

alter table public.files_index enable row level security;

create policy "files_index: lectura pública" on public.files_index
for select to anon, authenticated using (true);

create policy "files_index: insertar los suyos" on public.files_index
for insert to authenticated with check (user_id = auth.uid());

create policy "files_index: actualizar los suyos" on public.files_index
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "files_index: borrar los suyos o admin" on public.files_index
for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- templates: estructura (Liquid) y campos de cada tipo de artículo ----------------------------------------------------
create table public.templates (
	id uuid primary key default gen_random_uuid(),
	name text not null check (btrim(name) <> ''),
	description text not null default '',
	liquid text not null default '',
	-- Lista ordenada de campos: [{ key, label, type: 'text' | 'image', multiline, required, example }]
	fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array'),
	active boolean not null default false, -- solo los activos se ofrecen al crear un artículo
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false -- borrado lógico: los artículos siguen apuntando a su template
);

create trigger templates_touch before update on public.templates
for each row execute function public.templates_touch();

alter table public.templates enable row level security;
grant select, insert, update on public.templates to authenticated;

create policy "templates: ver los activos o todos si admin" on public.templates
for select to authenticated using ((active and not _deleted) or public.is_admin());

create policy "templates: crear solo admin" on public.templates
for insert to authenticated with check (public.is_admin());

create policy "templates: modificar solo admin" on public.templates
for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- articles: datos de cada artículo y copia de su template -------------------------------------------------------------
create table public.articles (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
	title text not null check (btrim(title) <> ''),
	expires_at bigint, -- fecha de expiración en milisegundos epoch; null = no expira
	labels text[] not null default '{}',
	template_id uuid not null references public.templates (id),
	liquid text not null default '', -- copia de templates.liquid al crear
	fields jsonb not null default '[]', -- copia de templates.fields al crear
	data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'), -- textos por clave de campo
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false
);

create index articles_user_id_idx on public.articles (user_id);
create index articles_labels_idx on public.articles using gin (labels);

create trigger articles_touch before update on public.articles
for each row execute function public.articles_touch();

-- La copia la hace siempre la base (nunca el cliente) y después no cambia: ni el dueño puede escribir Liquid propio.
create function public.articles_snapshot_template() returns trigger
language plpgsql set search_path = public as $$
begin
	if tg_op = 'INSERT' then
		select t.liquid, t.fields into new.liquid, new.fields
		from public.templates t
		where t.id = new.template_id and t.active and not t._deleted;
		if not found then
			raise exception 'El template no existe o no está activo';
		end if;
	else
		new.template_id = old.template_id;
		new.liquid = old.liquid;
		new.fields = old.fields;
	end if;
	return new;
end;
$$;

create trigger articles_snapshot_template before insert or update on public.articles
for each row execute function public.articles_snapshot_template();

alter table public.articles enable row level security;

create policy "articles: lectura pública" on public.articles
for select to anon, authenticated using (true);

create policy "articles: insertar los suyos" on public.articles
for insert to authenticated with check (user_id = auth.uid());

create policy "articles: actualizar los suyos" on public.articles
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "articles: borrar los suyos o admin" on public.articles
for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- article_files: imágenes de cada artículo, una por campo y cada archivo en un solo artículo --------------------------
create table public.article_files (
	article_id uuid not null references public.articles (id) on delete cascade,
	file_id uuid not null unique references public.files_index (id) on delete cascade,
	key text not null, -- clave del campo de tipo imagen
	primary key (article_id, key)
);

alter table public.article_files enable row level security;

create policy "article_files: lectura pública" on public.article_files
for select to anon, authenticated using (true);

-- Solo el dueño del artículo vincula archivos, y únicamente archivos propios.
create policy "article_files: insertar en los suyos" on public.article_files
for insert to authenticated with check (
	exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
	and exists (select 1 from public.files_index f where f.id = file_id and f.user_id = auth.uid())
);

create policy "article_files: modificar en los suyos" on public.article_files
for update to authenticated
using (exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid()))
with check (
	exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
	and exists (select 1 from public.files_index f where f.id = file_id and f.user_id = auth.uid())
);

create policy "article_files: borrar de los suyos o admin" on public.article_files
for delete to authenticated using (
	public.is_admin()
	or exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
);

-- Storage: bucket público `files`, solo imágenes de hasta 5 MB --------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('files', 'files', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update set
	public = excluded.public,
	file_size_limit = excluded.file_size_limit,
	allowed_mime_types = excluded.allowed_mime_types;

-- Cada usuario trabaja en su carpeta `<user_id>/...`; las URLs públicas no pasan por estas políticas.
create policy "files: subir a su carpeta" on storage.objects
for insert to authenticated
with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

-- remove() necesita poder ver el objeto además de borrarlo.
create policy "files: ver los suyos o admin" on storage.objects
for select to authenticated
using (bucket_id = 'files' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "files: borrar los suyos o admin" on storage.objects
for delete to authenticated
using (bucket_id = 'files' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

commit;
