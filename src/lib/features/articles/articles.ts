// Slice articles: un artículo es una copia del template con el que se creó (Liquid y campos) más sus datos: título, expiración,
// etiquetas, textos (`data`) e imágenes (tabla `article_files`, una por campo). Lectura pública; crear solo su dueño, editar y borrar su dueño o un admin (RLS). Solo online.
import { supabase } from '#lib/shared/supabase.ts';
import { getFileUrl, removeFile, type FileRow } from '#lib/features/storage/storage.ts';
import { renderTemplate, type TemplateField } from '#lib/features/templates/templates.ts';

/** Imágenes del artículo por clave de campo. */
export type ArticleImages = Record<string, Pick<FileRow, 'id' | 'path'>>;

/** Lo necesario para las listas (sin el Liquid ni los textos). */
export type ArticleSummary = {
	id: string;
	user_id: string;
	title: string;
	expires_at: number | null; // milisegundos epoch; null = no expira
	labels: string[];
	fields: TemplateField[]; // copia de los campos del template
	created_at: string;
	images: ArticleImages;
};

export type Article = ArticleSummary & {
	template_name: string; // copia del nombre del template (tipo de artículo)
	liquid: string; // copia del Liquid del template
	data: Record<string, string>; // textos por clave de campo
};

export type ArticleInput = {
	title: string;
	expires_at: number | null;
	labels: string[];
	data: Record<string, string>;
	images: ArticleImages;
};

const SUMMARY_COLUMNS =
	'id, user_id, title, expires_at, labels, fields, created_at, article_files(key, files_index(id, path))';

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

async function userId() {
	const { data } = await supabase.auth.getUser();
	if (!data.user) throw new Error('Debes iniciar sesión para gestionar artículos.');
	return data.user.id;
}

type Row<T> = Omit<T, 'images'> & {
	article_files: { key: string; files_index: ArticleImages[string] | null }[];
};

function withImages<T extends ArticleSummary>({ article_files, ...rest }: Row<T>): T {
	const images = Object.fromEntries(
		article_files.flatMap((l) => (l.files_index ? [[l.key, l.files_index]] : []))
	);
	return { ...rest, images } as unknown as T;
}

/** ¿El artículo ya expiró? (`expires_at` en ms epoch). */
export function isExpired(article: Pick<Article, 'expires_at'>, now = Date.now()) {
	return article.expires_at !== null && article.expires_at <= now;
}

/** URL de la imagen de portada: la primera cargada según el orden de los campos. */
export function coverUrl({ fields, images }: Pick<ArticleSummary, 'fields' | 'images'>) {
	const field = fields.find((f) => f.type === 'image' && images[f.key]);
	return field && getFileUrl(images[field.key].path);
}

/** HTML del artículo. Sirve también para borradores sin guardar. */
export function renderArticle(article: Omit<Article, 'id' | 'user_id' | 'template_name'>) {
	const urls = Object.entries(article.images).map(([key, { path }]) => [key, getFileUrl(path)]);
	return renderTemplate(
		article,
		article,
		article.data,
		Object.fromEntries(urls) as Record<string, string>
	);
}

const imageLinks = (article_id: string, images: ArticleImages) =>
	Object.entries(images).map(([key, { id: file_id }]) => ({ article_id, key, file_id }));

/** Crea un artículo desde un template activo; la base copia el Liquid y los campos del template. */
export async function createArticle(template_id: string, { images, ...columns }: ArticleInput) {
	const { data } = check(
		await supabase
			.from('articles')
			.insert({ ...columns, template_id, user_id: await userId() })
			.select('id')
			.single()
	);
	const id = data!.id as string;
	const links = imageLinks(id, images);
	if (!links.length) return;
	const { error } = await supabase.from('article_files').insert(links);
	if (error) {
		// Evita dejar un artículo a medias sin sus imágenes.
		await supabase.from('articles').delete().eq('id', id);
		throw new Error(error.message);
	}
}

/** Actualiza los datos y reemplaza el conjunto completo de imágenes. Primero vincula las nuevas y después desvincula las que
 * sobran: si algo falla a mitad, el artículo no pierde las que ya tenía. No borra los archivos desvinculados. */
export async function updateArticle(id: string, { images, ...columns }: ArticleInput) {
	check(await supabase.from('articles').update(columns).eq('id', id).select('id').single());
	const links = imageLinks(id, images);
	if (links.length)
		check(await supabase.from('article_files').upsert(links, { onConflict: 'article_id,key' }));
	let unlink = supabase.from('article_files').delete().eq('article_id', id);
	if (links.length) unlink = unlink.not('key', 'in', `(${links.map((l) => l.key).join(',')})`);
	check(await unlink);
}

/** Borra los archivos indicados que no estén vinculados a ningún artículo. Si alguno falla, queda huérfano para la Limpieza. */
export async function removeUnlinkedFiles(files: ArticleImages[string][]) {
	if (!files.length) return;
	const { data } = check(
		await supabase
			.from('article_files')
			.select('file_id')
			.in(
				'file_id',
				files.map((f) => f.id)
			)
	);
	const linked = new Set((data ?? []).map((l) => l.file_id as string));
	await Promise.allSettled(files.filter((f) => !linked.has(f.id)).map((f) => removeFile(f.path)));
}

/** Lista los artículos (más recientes primero). Funciona sin sesión; `userId` filtra por dueño. */
export async function listArticles(
	options: { userId?: string; includeExpired?: boolean } = {}
): Promise<ArticleSummary[]> {
	let query = supabase.from('articles').select(SUMMARY_COLUMNS).eq('_deleted', false);
	if (options.userId) query = query.eq('user_id', options.userId);
	if (!options.includeExpired) query = query.or(`expires_at.is.null,expires_at.gt.${Date.now()}`);
	const { data } = check(await query.order('created_at', { ascending: false }));
	return ((data ?? []) as unknown as Row<ArticleSummary>[]).map(withImages);
}

/** Un artículo con sus imágenes, o null si no existe. */
export async function getArticle(id: string): Promise<Article | null> {
	const { data } = check(
		await supabase
			.from('articles')
			.select(`${SUMMARY_COLUMNS}, template_name, liquid, data`)
			.eq('id', id)
			.eq('_deleted', false)
			.maybeSingle()
	);
	return data ? withImages(data as unknown as Row<Article>) : null;
}

/** Borra el artículo y toda su información: sus vínculos (en cascada) y sus imágenes (del bucket y de `files_index`).
 * Primero el artículo y después los archivos: si falla el borrado de alguno, queda huérfano y lo borra la Limpieza. */
export async function removeArticle(id: string) {
	const article = await getArticle(id);
	if (!article) return;
	check(await supabase.from('articles').delete().eq('id', id));
	const results = await Promise.allSettled(
		Object.values(article.images).map((image) => removeFile(image.path))
	);
	const failed = results.filter((r) => r.status === 'rejected').length;
	if (failed)
		throw new Error(
			`El artículo se borró, pero no se pudieron borrar ${failed} de sus imágenes. Se borrarán en la limpieza.`
		);
}
