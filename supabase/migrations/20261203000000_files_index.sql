-- Tabla índice de los archivos subidos a Supabase Storage (bucket `files`).
-- Cada usuario solo ve y modifica sus propias filas. Ejecutar en el SQL Editor de Supabase.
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

-- Mantiene updated_at al día en cada modificación.
create function public.files_index_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create trigger files_index_touch before update on public.files_index
for each row execute function public.files_index_touch();

alter table public.files_index enable row level security;

create policy "files_index: ver los suyos" on public.files_index
for select to authenticated using (user_id = auth.uid());

create policy "files_index: insertar los suyos" on public.files_index
for insert to authenticated with check (user_id = auth.uid());

create policy "files_index: actualizar los suyos" on public.files_index
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "files_index: borrar los suyos" on public.files_index
for delete to authenticated using (user_id = auth.uid());
