// Slice storage: subida, listado, URL pública y borrado de archivos en Supabase Storage (bucket público).
// Cada archivo subido se indexa en la tabla SQL `files_index`. Solo online. Cualquiera puede ver los archivos;
// solo usuarios registrados suben, cada uno en su carpeta `<userId>/...`; un admin puede subir a la de otro (lo exige RLS).
import { supabase } from '#lib/shared/supabase.ts';

export const BUCKET = 'files'; // nombre del bucket público creado en Supabase
const INDEX_TABLE = 'files_index';

// Mismos límites que el bucket (la seguridad real); aquí solo sirven para avisar antes de subir.
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

async function userId() {
	const { data } = await supabase.auth.getUser();
	if (!data.user) throw new Error('Debes iniciar sesión para gestionar archivos.');
	return data.user.id;
}

/** Sube una imagen a `<userId>/<uuid>-<nombre>`, lo indexa en `files_index` y devuelve su id y su ruta en el bucket.
 * `ownerId` es el dueño del archivo cuando no es el usuario con sesión (un admin editando un artículo ajeno). */
export async function uploadFile(
	file: File,
	ownerId?: string
): Promise<{ id: string; path: string }> {
	if (!IMAGE_TYPES.includes(file.type))
		throw new Error('Solo se aceptan imágenes JPEG, PNG, WebP, GIF o AVIF.');
	if (file.size > IMAGE_MAX_BYTES) throw new Error('La imagen no puede superar 5 MB.');
	const safeName = file.name.replace(/[^\w.\-]+/g, '_');
	const owner = ownerId ?? (await userId());
	const path = `${owner}/${crypto.randomUUID()}-${safeName}`;
	check(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type }));
	const { data, error } = await supabase
		.from(INDEX_TABLE)
		.insert({
			user_id: owner,
			path,
			name: file.name,
			mime_type: file.type || null,
			size: file.size
		})
		.select('id')
		.single();
	if (error) {
		// Evita dejar un archivo huérfano sin fila en el índice.
		await supabase.storage.from(BUCKET).remove([path]);
		throw new Error(error.message);
	}
	return { id: data.id as string, path };
}

/** URL pública y permanente del archivo (no requiere sesión). */
export function getFileUrl(path: string): string {
	return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export type FileRow = {
	id: string;
	path: string;
	name: string;
	mime_type: string | null;
	size: number | null;
	created_at: string;
};

/** Lista los archivos publicados (desde el índice), los más recientes primero. Funciona sin sesión. */
export async function listFiles(): Promise<FileRow[]> {
	const { data } = check(
		await supabase
			.from(INDEX_TABLE)
			.select('id, path, name, mime_type, size, created_at')
			.eq('_deleted', false)
			.order('created_at', { ascending: false })
	);
	return data ?? [];
}

/** Borra el archivo del bucket y su fila del índice. */
export async function removeFile(path: string) {
	const { data } = check(await supabase.storage.from(BUCKET).remove([path]));
	// Storage no da error si RLS impide el borrado: devuelve una lista vacía.
	if (!data?.length)
		throw new Error(
			`No se pudo borrar "${path}" del bucket (revisa las políticas de storage.objects).`
		);
	check(await supabase.from(INDEX_TABLE).delete().eq('path', path));
}
