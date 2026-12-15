// Slice articles: un artículo (nombre, dueño, expiración en ms epoch, labels, fields, plantilla) que agrupa varios archivos de `files_index`
// mediante la tabla intermedia `article_files`. Lectura pública; crear/editar/borrar solo su dueño (RLS). Solo online.
import { supabase } from '#lib/shared/supabase.ts';
import { getFileUrl, removeFile, type FileRow } from '#lib/features/storage/storage.ts';
import { render } from '#lib/shared/liquid.ts';

export type Article = {
	id: string;
	user_id: string;
	name: string;
	expires_at: number | null; // milisegundos epoch; null = no expira
	labels: string[];
	fields: string[]; // valores dinámicos que usa la plantilla (`article.fields[0]`, …)
	template: string; // texto de la plantilla
	type: string | null; // texto libre opcional
	created_at: string;
	files: FileRow[];
};

export type ArticleInput = {
	name: string;
	expires_at?: number | null;
	labels?: string[];
	fields?: string[];
	template?: string;
	type?: string | null;
	fileIds?: string[];
};

const COLUMNS =
	'id, user_id, name, expires_at, labels, fields, template, type, created_at, article_files(files_index(id, path, name, mime_type, size, created_at))';

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

async function userId() {
	const { data } = await supabase.auth.getUser();
	if (!data.user) throw new Error('Debes iniciar sesión para gestionar artículos.');
	return data.user.id;
}

type Row = Omit<Article, 'files'> & { article_files: { files_index: FileRow | null }[] };

function toArticle({ article_files, ...rest }: Row): Article {
	return { ...rest, files: article_files.flatMap((l) => (l.files_index ? [l.files_index] : [])) };
}

/** Normaliza `fields`: recorta espacios en los extremos y descarta los vacíos (conserva orden, mayúsculas y repetidos). */
export function normalizeFields(fields: string[]) {
	return fields.map((f) => f.trim()).filter(Boolean);
}

/** ¿El artículo ya expiró? (`expires_at` en ms epoch). */
export function isExpired(article: Pick<Article, 'expires_at'>, now = Date.now()) {
	return article.expires_at !== null && article.expires_at <= now;
}

/** Renderiza la plantilla Liquid con la variable `article` (sus campos y `files`, cada uno con su `url` pública). Sirve también para borradores sin guardar. */
export function renderArticle<T extends { template: string; files: { path: string }[] }>(
	article: T
) {
	return render(article.template, {
		article: { ...article, files: article.files.map((f) => ({ ...f, url: getFileUrl(f.path) })) }
	});
}

/** Crea un artículo con sus archivos vinculados y devuelve su id. */
export async function createArticle(input: ArticleInput): Promise<string> {
	const { data } = check(
		await supabase
			.from('articles')
			.insert({
				user_id: await userId(),
				name: input.name,
				expires_at: input.expires_at ?? null,
				labels: input.labels ?? [],
				fields: normalizeFields(input.fields ?? []),
				template: input.template ?? '',
				type: input.type ?? null
			})
			.select('id')
			.single()
	);
	const id = data!.id as string;
	if (input.fileIds?.length) {
		const { error } = await supabase
			.from('article_files')
			.insert(input.fileIds.map((file_id) => ({ article_id: id, file_id })));
		if (error) {
			// Evita dejar un artículo a medias sin sus archivos.
			await supabase.from('articles').delete().eq('id', id);
			throw new Error(error.message);
		}
	}
	return id;
}

/** Actualiza los campos indicados; si se pasa `fileIds` reemplaza el conjunto completo de archivos.
 * Primero vincula los nuevos y después desvincula los que sobran: si algo falla a mitad, el artículo
 * nunca queda sin los archivos que ya tenía (a lo sumo queda con alguno de más). */
export async function updateArticle(id: string, input: Partial<ArticleInput>) {
	const { fileIds, ...columns } = input;
	if (columns.fields) columns.fields = normalizeFields(columns.fields);
	if (Object.keys(columns).length)
		check(await supabase.from('articles').update(columns).eq('id', id));
	if (fileIds) {
		if (fileIds.length) {
			check(
				await supabase.from('article_files').upsert(
					fileIds.map((file_id) => ({ article_id: id, file_id })),
					{ onConflict: 'article_id,file_id', ignoreDuplicates: true }
				)
			);
		}
		let unlink = supabase.from('article_files').delete().eq('article_id', id);
		if (fileIds.length) unlink = unlink.not('file_id', 'in', `(${fileIds.join(',')})`);
		check(await unlink);
	}
}

/** Lista los artículos (más recientes primero). Funciona sin sesión; `label` filtra por etiqueta y `userId` por dueño. */
export async function listArticles(
	options: { label?: string; userId?: string; includeExpired?: boolean } = {}
): Promise<Article[]> {
	let query = supabase.from('articles').select(COLUMNS).eq('_deleted', false);
	if (options.userId) query = query.eq('user_id', options.userId);
	if (options.label) query = query.contains('labels', [options.label]);
	if (!options.includeExpired) query = query.or(`expires_at.is.null,expires_at.gt.${Date.now()}`);
	const { data } = check(await query.order('created_at', { ascending: false }));
	return ((data ?? []) as unknown as Row[]).map(toArticle);
}

/** Un artículo con sus archivos, o null si no existe. */
export async function getArticle(id: string): Promise<Article | null> {
	const { data } = check(
		await supabase.from('articles').select(COLUMNS).eq('id', id).maybeSingle()
	);
	return data ? toArticle(data as unknown as Row) : null;
}

/** Borra el artículo y toda su información: sus vínculos (en cascada) y sus archivos (del bucket y de `files_index`).
 * Primero el artículo y después los archivos: si falla el borrado de alguno, queda huérfano y lo borra la Limpieza. */
export async function removeArticle(id: string) {
	const article = await getArticle(id);
	if (!article) return;
	check(await supabase.from('articles').delete().eq('id', id));
	const failed: string[] = [];
	for (const file of article.files) {
		try {
			await removeFile(file.path);
		} catch {
			failed.push(file.name);
		}
	}
	if (failed.length)
		throw new Error(
			`El artículo se borró, pero no se pudieron borrar estos archivos: ${failed.join(', ')}. Se borrarán en la limpieza.`
		);
}
