-- Tablas `articles` y `article_files`: un artículo agrupa varios archivos de `files_index` (relación N a N).
-- Lectura pública (anónimos incluidos); crear, modificar y borrar solo lo hace su dueño.
-- Ejecutar en el SQL Editor de Supabase.
create table public.articles (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
	name text not null,
	expires_at bigint, -- fecha de expiración en milisegundos epoch; null = no expira
	labels text[] not null default '{}',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false
);

create index articles_user_id_idx on public.articles (user_id);
create index articles_labels_idx on public.articles using gin (labels);

-- Archivos de cada artículo. Se borra la fila si desaparece el artículo o el archivo.
create table public.article_files (
	article_id uuid not null references public.articles (id) on delete cascade,
	file_id uuid not null references public.files_index (id) on delete cascade,
	primary key (article_id, file_id)
);

create index article_files_file_id_idx on public.article_files (file_id);

-- Mantiene updated_at al día en cada modificación.
create function public.articles_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create trigger articles_touch before update on public.articles
for each row execute function public.articles_touch();

alter table public.articles enable row level security;
alter table public.article_files enable row level security;

create policy "articles: lectura pública" on public.articles
for select to anon, authenticated using (true);

create policy "articles: insertar los suyos" on public.articles
for insert to authenticated with check (user_id = auth.uid());

create policy "articles: actualizar los suyos" on public.articles
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "articles: borrar los suyos" on public.articles
for delete to authenticated using (user_id = auth.uid());

create policy "article_files: lectura pública" on public.article_files
for select to anon, authenticated using (true);

-- Solo el dueño del artículo vincula archivos, y únicamente archivos propios.
create policy "article_files: insertar en los suyos" on public.article_files
for insert to authenticated with check (
	exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
	and exists (select 1 from public.files_index f where f.id = file_id and f.user_id = auth.uid())
);

create policy "article_files: borrar de los suyos" on public.article_files
for delete to authenticated using (
	exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
);
