// Script de limpieza: borra artículos expirados con sus imágenes, archivos sin artículo y objetos del bucket sin índice.
// Uso: npm run cleanup [-- --dry-run]   (--dry-run solo muestra lo que borraría)
// Requiere en .env: PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY. La secret key salta RLS: nunca la expongas al navegador.
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'files';
const PAGE = 1000;
const CHUNK = 100;
const GRACE_MS = 24 * 60 * 60 * 1000; // no se tocan subidas recientes: su artículo puede no estar guardado aún

type FileRef = { id: string; path: string };

const args = process.argv.slice(2);
// Un argumento mal escrito (p. ej. --dryrun) no debe terminar en un borrado real.
if (args.some((a) => a !== '--dry-run')) fail('Uso: npm run cleanup [-- --dry-run]');
const dryRun = args.includes('--dry-run');

const url = process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url) fail('Falta PUBLIC_SUPABASE_URL en .env');
if (!key) fail('Falta SUPABASE_SECRET_KEY en .env (la clave sb_secret_..., no la publishable)');

const supabase = createClient(url, key, {
	auth: { persistSession: false, autoRefreshToken: false }
});
const bucket = supabase.storage.from(BUCKET);

const now = Date.now();
const cutoff = now - GRACE_MS;
const counts = { articles: 0, orphans: 0, loose: 0, errors: 0 };

function fail(message: string): never {
	console.error(message);
	process.exit(1);
}

/** Devuelve los datos o lanza el error. Una lectura fallida detiene el script. */
function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
	if (error) throw new Error(error.message);
	return data as NonNullable<T>;
}

/** Lee todas las páginas (Supabase limita las filas por respuesta). */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<T[]>) {
	const rows: T[] = [];
	for (;;) {
		const batch = await page(rows.length, rows.length + PAGE - 1);
		if (!batch.length) return rows;
		rows.push(...batch);
	}
}

function chunks<T>(list: T[]) {
	return Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) =>
		list.slice(i * CHUNK, (i + 1) * CHUNK)
	);
}

/** Borra del bucket y después de `files_index`. */
async function removeFiles(files: FileRef[]) {
	for (const batch of chunks(files)) {
		check(await bucket.remove(batch.map((f) => f.path)));
		check(
			await supabase
				.from('files_index')
				.delete()
				.in(
					'id',
					batch.map((f) => f.id)
				)
		);
	}
}

/** Ejecuta un borrado (salvo en simulación). Si falla, lo anota y sigue con el resto. */
async function remove(label: string, action: () => Promise<unknown>) {
	console.log(`${dryRun ? '[simulación] ' : ''}Borrar ${label}`);
	if (dryRun) return true;
	try {
		await action();
		return true;
	} catch (e) {
		counts.errors++;
		console.error(`  Error: ${(e as Error).message}`);
		return false;
	}
}

// 1. Artículos expirados, con sus imágenes
async function removeExpired() {
	const articles = await readAll(async (from, to) =>
		check(
			await supabase
				.from('articles')
				.select('id, title, article_files(files_index(id, path))')
				.lte('expires_at', now)
				.order('id')
				.range(from, to)
		)
	);
	for (const article of articles) {
		const links = article.article_files as unknown as { files_index: FileRef | null }[];
		const files = links.flatMap((l) => (l.files_index ? [l.files_index] : []));
		const label = `artículo expirado ${article.id} "${article.title}" (${files.length} imágenes)`;
		const ok = await remove(label, async () => {
			await removeFiles(files); // si falla, el artículo queda para la próxima ejecución
			check(await supabase.from('articles').delete().eq('id', article.id));
		});
		if (ok) counts.articles++;
	}
}

// 2. Filas de `files_index` sin ningún artículo vinculado
async function removeOrphans() {
	const rows = await readAll(async (from, to) =>
		check(
			await supabase
				.from('files_index')
				.select('id, path, article_files(article_id)')
				.lt('created_at', new Date(cutoff).toISOString())
				.order('id')
				.range(from, to)
		)
	);
	for (const row of rows) {
		const links = row.article_files as unknown; // objeto, lista o null según la relación
		if (Array.isArray(links) ? links.length : links) continue;
		if (await remove(`archivo sin artículo ${row.path}`, () => removeFiles([row])))
			counts.orphans++;
	}
}

/** Rutas de los objetos del bucket anteriores al margen, recorriendo las carpetas. */
async function listObjects(folder = ''): Promise<string[]> {
	const entries = await readAll(async (from) =>
		check(
			await bucket.list(folder, {
				limit: PAGE,
				offset: from,
				sortBy: { column: 'name', order: 'asc' }
			})
		)
	);
	const paths: string[] = [];
	for (const entry of entries) {
		const path = folder ? `${folder}/${entry.name}` : entry.name;
		if (!entry.id)
			paths.push(...(await listObjects(path))); // las carpetas no tienen id
		else if (
			entry.name !== '.emptyFolderPlaceholder' &&
			Date.parse(entry.created_at ?? '') < cutoff
		)
			paths.push(path);
	}
	return paths;
}

// 3. Objetos del bucket sin fila en `files_index`
async function removeLoose() {
	for (const batch of chunks(await listObjects())) {
		const rows = check(await supabase.from('files_index').select('path').in('path', batch));
		const indexed = new Set(rows.map((r: { path: string }) => r.path));
		for (const path of batch.filter((p) => !indexed.has(p))) {
			if (
				await remove(
					`objeto sin índice ${path}`,
					async () => void check(await bucket.remove([path]))
				)
			)
				counts.loose++;
		}
	}
}

try {
	await removeExpired();
	await removeOrphans();
	await removeLoose();
} catch (e) {
	fail(`Limpieza interrumpida: ${(e as Error).message}`);
}

console.log(
	`${dryRun ? 'Se borrarían' : 'Borrados'}: ${counts.articles} artículos expirados, ` +
		`${counts.orphans} archivos sin artículo, ${counts.loose} objetos sin índice. Errores: ${counts.errors}.`
);
if (counts.errors) process.exitCode = 1;
