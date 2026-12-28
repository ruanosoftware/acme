// Slice templates: plantillas de artículos que crea el admin. Un template es un texto Liquid y una lista de campos (texto o imagen)
// que el usuario completa al crear un artículo. Los usuarios solo ven los activos; solo el admin escribe (RLS). Solo online.
import { supabase } from '#lib/shared/supabase.ts';
import { render } from '#lib/shared/liquid.ts';

export type TemplateField = {
	key: string; // nombre en el Liquid: {{ data.<key> }} (texto) o {{ data.<key>.url }} (imagen)
	label: string;
	type: 'text' | 'image';
	multiline: boolean; // solo texto: el formulario muestra un área más grande
	required: boolean;
	example: string; // solo texto: se usa en la vista previa del template y como ayuda en el formulario
};

export type Template = {
	id: string;
	name: string;
	description: string;
	liquid: string;
	fields: TemplateField[];
	active: boolean;
};

export type TemplateInput = Omit<Template, 'id'>;

const COLUMNS = 'id, name, description, liquid, fields, active';
const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

function check<T extends { error: { message: string } | null }>(res: T): T {
	if (res.error) throw new Error(res.error.message);
	return res;
}

/** Lista los templates por nombre; `activeOnly` deja solo los que se ofrecen al crear un artículo. */
export async function listTemplates({ activeOnly = false } = {}): Promise<Template[]> {
	let query = supabase.from('templates').select(COLUMNS).eq('_deleted', false);
	if (activeOnly) query = query.eq('active', true);
	const { data } = check(await query.order('name'));
	return data ?? [];
}

/** Un template, o null si no existe. */
export async function getTemplate(id: string): Promise<Template | null> {
	const { data } = check(
		await supabase
			.from('templates')
			.select(COLUMNS)
			.eq('id', id)
			.eq('_deleted', false)
			.maybeSingle()
	);
	return data;
}

export async function createTemplate(input: TemplateInput) {
	check(await supabase.from('templates').insert(input));
}

/** Actualiza los datos indicados. No cambia los artículos ya creados: cada uno tiene su propia copia. */
export async function updateTemplate(id: string, input: Partial<TemplateInput>) {
	// `single` hace que falle si RLS no permite modificar la fila (sin él no daría error).
	check(await supabase.from('templates').update(input).eq('id', id).select('id').single());
}

/** Borrado lógico: deja de aparecer, pero los artículos creados con él siguen funcionando. */
export async function removeTemplate(id: string) {
	check(
		await supabase.from('templates').update({ _deleted: true }).eq('id', id).select('id').single()
	);
}

/** Primer problema de la lista de campos, o null si es válida. */
export function validateFields(fields: TemplateField[]): string | null {
	const keys = new Set<string>();
	for (const { key, label } of fields) {
		if (!label.trim()) return 'Todos los campos deben tener etiqueta.';
		if (!KEY_PATTERN.test(key))
			return `La clave "${key}" no es válida: usa minúsculas, números y _, empezando por una letra.`;
		if (keys.has(key)) return `La clave "${key}" está repetida.`;
		keys.add(key);
	}
	return null;
}

/** Datos comunes de un artículo que el Liquid ve como `article`. */
export type ArticleInfo = {
	title: string;
	labels: string[];
	expires_at: number | null;
	created_at: string;
};

/** Renderiza el Liquid con `article` (datos comunes) y `data` (un valor por campo: texto, o `{ url }` si es imagen).
 * Los campos sin completar no se definen, así en el Liquid `{% if data.x %}` es falso (un texto vacío sería verdadero). */
export function renderTemplate(
	{ liquid, fields }: Pick<Template, 'liquid' | 'fields'>,
	article: ArticleInfo,
	texts: Record<string, string>,
	imageUrls: Record<string, string>
) {
	const data: Record<string, string | { url: string }> = {};
	for (const { key, type } of fields) {
		if (type === 'text' && texts[key]) data[key] = texts[key];
		if (type === 'image' && imageUrls[key]) data[key] = { url: imageUrls[key] };
	}
	const { title, labels, expires_at, created_at } = article;
	return render(liquid, { article: { title, labels, expires_at, created_at }, data });
}

/** Renderiza un template sin artículo: con los textos de ejemplo de sus campos y un recuadro gris por imagen. */
export function renderExample(template: Pick<Template, 'liquid' | 'fields'>) {
	const placeholder =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#ddd"/></svg>'
		);
	return renderTemplate(
		template,
		{
			title: 'Título de ejemplo',
			labels: ['ETIQUETA'],
			expires_at: null,
			created_at: new Date().toISOString()
		},
		Object.fromEntries(template.fields.map((f) => [f.key, f.example])),
		Object.fromEntries(template.fields.map((f) => [f.key, placeholder]))
	);
}
