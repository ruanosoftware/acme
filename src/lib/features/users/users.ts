// Slice users: perfil de la cuenta (firstname, lastname, role) guardado en la tabla SQL `users`.
// RLS: cada usuario lee/edita el suyo; solo un admin ve a todos y cambia roles. Solo online.
import { supabase } from '#lib/shared/supabase.ts';

export type Role = 'user' | 'admin';

export type UserProfile = {
	id: string;
	firstname: string | null;
	lastname: string | null;
	role: Role;
};

const COLUMNS = 'id, firstname, lastname, role';

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

async function currentId() {
	const { data } = await supabase.auth.getUser();
	if (!data.user) throw new Error('Debes iniciar sesión.');
	return data.user.id;
}

/** Perfil del usuario con sesión. */
export async function getMyProfile(): Promise<UserProfile> {
	const { data } = check(
		await supabase
			.from('users')
			.select(COLUMNS)
			.eq('id', await currentId())
			.single()
	);
	return data as UserProfile;
}

/** Actualiza nombre y apellido propios (el rol no se puede cambiar desde aquí). */
export async function updateMyProfile(values: { firstname: string; lastname: string }) {
	check(
		await supabase
			.from('users')
			.update(values)
			.eq('id', await currentId())
	);
}

export const USERS_PAGE_SIZE = 20;

/** Solo admins: una página de usuarios (página base 0) y el total de usuarios. */
export async function listUsersPage(
	page: number
): Promise<{ users: UserProfile[]; total: number }> {
	const from = page * USERS_PAGE_SIZE;
	const { data, count } = check(
		await supabase
			.from('users')
			.select(COLUMNS, { count: 'exact' })
			.order('created_at')
			.order('id')
			.range(from, from + USERS_PAGE_SIZE - 1)
	);
	return { users: (data ?? []) as UserProfile[], total: count ?? 0 };
}

/** Nombre completo por id de usuario (RLS: solo un admin ve los de otros). Sin nombre ni apellido, "—". */
export async function getUserNames(ids: string[]): Promise<Record<string, string>> {
	if (!ids.length) return {};
	const { data } = check(await supabase.from('users').select(COLUMNS).in('id', ids));
	return Object.fromEntries(
		((data ?? []) as UserProfile[]).map((u) => [
			u.id,
			[u.firstname, u.lastname].filter(Boolean).join(' ') || '—'
		])
	);
}

/** Solo admins: cambia el rol de un usuario (la base rechaza a quien no lo sea). */
export async function setUserRole(id: string, role: Role) {
	check(await supabase.from('users').update({ role }).eq('id', id));
}
