// Slice articles: plantillas disponibles al crear un artículo. `type` se guarda en `articles.type` y decide qué formulario
// se usa al editar. Para agregar una plantilla, sumar una entrada con su formulario.
import type { Component } from 'svelte';
import type { Article } from '../articles.ts';
import ProductArticleForm from '../ProductArticleForm.svelte';

export const ARTICLE_TEMPLATES: {
	type: string;
	label: string;
	form: Component<{ article?: Article }>;
}[] = [{ type: 'product', label: 'Producto', form: ProductArticleForm }];
