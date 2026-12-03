// Slice auth: estado de sesión de Supabase Auth (email + contraseña) y acciones de login,
// registro, cierre de sesión y recuperación de contraseña. Solo se usa en el navegador.
import { supabase } from '#lib/shared/supabase.ts';
import { getMyProfile, type Role } from '#lib/features/users/users.ts';
import type { Session } from '@supabase/supabase-js';

export const auth = $state({
	session: null as Session | null,
	loading: true,
	role: null as Role | null, // rol del usuario (tabla `users`); null si no hay sesión
	roleLoading: true, // true mientras se consulta el rol
	recovering: false // true cuando el usuario llegó desde el enlace de recuperación
});

let started = false;
let roleUserId: string | undefined;

/** Carga el rol cuando cambia el usuario de la sesión (no en cada refresco de token). */
function syncRole(session: Session | null) {
	if (session?.user.id === roleUserId) return;
	roleUserId = session?.user.id;
	if (!session) {
		auth.role = null;
		auth.roleLoading = false;
		return;
	}
	auth.roleLoading = true;
	// setTimeout: no se debe llamar a Supabase dentro del callback de onAuthStateChange (puede bloquearse).
	setTimeout(() => {
		getMyProfile()
			.then((p) => (auth.role = p.role))
			.catch(() => (auth.role = null))
			.finally(() => (auth.roleLoading = false));
	}, 0);
}

/** Carga la sesión actual y escucha sus cambios. Llamar una vez desde el layout (onMount). */
export async function initAuth() {
	if (started) return;
	started = true;
	supabase.auth.onAuthStateChange((event, session) => {
		auth.session = session;
		syncRole(session);
		if (event === 'PASSWORD_RECOVERY') auth.recovering = true;
	});
	const { data } = await supabase.auth.getSession();
	auth.session = data.session;
	syncRole(data.session);
	auth.loading = false;
}

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

export const signIn = (email: string, password: string) =>
	supabase.auth.signInWithPassword({ email, password }).then(check);

/** Devuelve true si Supabase exige confirmar el email antes de iniciar sesión. */
export async function signUp(
	email: string,
	password: string,
	profile: { firstname: string; lastname: string }
) {
	// El trigger de la base copia firstname/lastname de estos metadatos a la tabla `users`.
	const { data } = check(
		await supabase.auth.signUp({ email, password, options: { data: profile } })
	);
	return !data.session;
}

export const signOut = () => supabase.auth.signOut().then(check);

export const sendPasswordReset = (email: string) =>
	supabase.auth
		.resetPasswordForEmail(email, { redirectTo: `${location.origin}/login` })
		.then(check);

export async function updatePassword(password: string) {
	check(await supabase.auth.updateUser({ password }));
	auth.recovering = false;
}
