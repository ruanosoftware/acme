// Slice auth: estado de sesión de Supabase Auth (email + contraseña) y acciones de login,
// registro, cierre de sesión y recuperación de contraseña. Solo se usa en el navegador.
import { supabase } from '#lib/shared/supabase.ts';
import type { Session } from '@supabase/supabase-js';

export const auth = $state({
	session: null as Session | null,
	loading: true,
	recovering: false // true cuando el usuario llegó desde el enlace de recuperación
});

let started = false;

/** Carga la sesión actual y escucha sus cambios. Llamar una vez desde el layout (onMount). */
export async function initAuth() {
	if (started) return;
	started = true;
	supabase.auth.onAuthStateChange((event, session) => {
		auth.session = session;
		if (event === 'PASSWORD_RECOVERY') auth.recovering = true;
	});
	const { data } = await supabase.auth.getSession();
	auth.session = data.session;
	auth.loading = false;
}

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

export const signIn = (email: string, password: string) =>
	supabase.auth.signInWithPassword({ email, password }).then(check);

/** Devuelve true si Supabase exige confirmar el email antes de iniciar sesión. */
export async function signUp(email: string, password: string) {
	const { data } = check(await supabase.auth.signUp({ email, password }));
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
