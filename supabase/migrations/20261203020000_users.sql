-- Tabla `users`: perfil de cada cuenta de Supabase Auth (nombre, apellido y rol).
-- La fila se crea sola al registrarse (trigger). Cada usuario ve y edita la suya, pero solo un admin cambia roles.
-- Ejecutar en el SQL Editor de Supabase.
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

-- Perfiles para las cuentas que ya existen.
insert into public.users (id, firstname, lastname)
select id, raw_user_meta_data ->> 'firstname', raw_user_meta_data ->> 'lastname' from auth.users
on conflict (id) do nothing;

-- Primer admin (ejecutar a mano cambiando el email):
-- update public.users set role = 'admin' where id = (select id from auth.users where email = 'tu@email.com');
