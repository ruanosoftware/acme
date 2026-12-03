// Script de administración: convierte a un usuario en admin (o lo vuelve a `user` con --revoke).
// Uso: npm run set-admin -- correo@ejemplo.com [--revoke]
// Requiere en .env: PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY (Dashboard > Project Settings > API Keys).
// La secret key salta RLS: úsala solo desde tu máquina, nunca la expongas al navegador ni con prefijo PUBLIC_.
import { createClient } from '@supabase/supabase-js';

const args = process.argv.slice(2);
const revoke = args.includes('--revoke');
const email = args.find((a) => !a.startsWith('--'))?.toLowerCase();
const role = revoke ? 'user' : 'admin';

const url = process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!email) fail('Uso: npm run set-admin -- correo@ejemplo.com [--revoke]');
if (!url) fail('Falta PUBLIC_SUPABASE_URL en .env');
if (!key) fail('Falta SUPABASE_SECRET_KEY en .env (la clave sb_secret_..., no la publishable)');

const supabase = createClient(url, key, {
	auth: { persistSession: false, autoRefreshToken: false }
});

/** Busca la cuenta por email recorriendo las páginas de Supabase Auth. */
async function findUserId(email: string) {
	const perPage = 200;
	for (let page = 1; ; page++) {
		const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
		if (error) fail(error.message);
		const user = data.users.find((u) => u.email?.toLowerCase() === email);
		if (user) return user.id;
		if (data.users.length < perPage) return null;
	}
}

const id = await findUserId(email);
if (!id) fail(`No existe ningún usuario con el email ${email}`);

// Con la secret key auth.uid() es null, y el trigger de la base permite cambiar el rol.
const { data, error } = await supabase.from('users').update({ role }).eq('id', id).select('id');
if (error) fail(error.message);
if (!data.length)
	fail('El usuario existe en Auth pero no tiene fila en `users` (¿se ejecutó la migración?)');

console.log(`${email} ahora tiene el rol "${role}".`);

function fail(message: string): never {
	console.error(message);
	process.exit(1);
}
