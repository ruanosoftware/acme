-- Templates de artículos: el admin define la estructura (Liquid) y sus campos (texto o imagen); cada artículo guarda solo sus datos.
-- Al crear un artículo se copia el Liquid y los campos del template: los cambios posteriores del template no lo afectan.
-- ATENCIÓN: borra todos los artículos y el índice de archivos existentes (son de prueba). Los archivos del bucket `files`
-- no se borran desde SQL: vaciar el bucket desde el panel de Supabase. Ejecutar en el SQL Editor de Supabase.
begin;

delete from public.article_files;
delete from public.articles;
delete from public.files_index;

-- 1. Templates -------------------------------------------------------------------------------------------------------
create table public.templates (
	id uuid primary key default gen_random_uuid(),
	name text not null check (btrim(name) <> ''),
	description text not null default '',
	liquid text not null default '',
	-- Lista ordenada de campos: [{ key, label, type: 'text' | 'image', multiline, required, example }]
	fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array'),
	active boolean not null default false, -- solo los activos se ofrecen al crear un artículo
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	_deleted boolean not null default false -- borrado lógico: los artículos siguen apuntando a su template
);

create function public.templates_touch() returns trigger
language plpgsql as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create trigger templates_touch before update on public.templates
for each row execute function public.templates_touch();

alter table public.templates enable row level security;
grant select, insert, update on public.templates to authenticated;

create policy "templates: ver los activos o todos si admin" on public.templates
for select to authenticated using ((active and not _deleted) or public.is_admin());

create policy "templates: crear solo admin" on public.templates
for insert to authenticated with check (public.is_admin());

create policy "templates: modificar solo admin" on public.templates
for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 2. Artículos: título, datos y copia del template ---------------------------------------------------------------------
alter table public.articles
	drop column name,
	drop column template,
	drop column type,
	drop column fields;

alter table public.articles
	add column title text not null check (btrim(title) <> ''),
	add column template_id uuid not null references public.templates (id),
	add column liquid text not null default '', -- copia de templates.liquid al crear
	add column fields jsonb not null default '[]', -- copia de templates.fields al crear
	add column data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'); -- textos por clave de campo

-- La copia la hace siempre la base (nunca el cliente) y después no cambia: ni el dueño puede escribir Liquid propio.
create function public.articles_snapshot_template() returns trigger
language plpgsql set search_path = public as $$
begin
	if tg_op = 'INSERT' then
		select t.liquid, t.fields into new.liquid, new.fields
		from public.templates t
		where t.id = new.template_id and t.active and not t._deleted;
		if not found then
			raise exception 'El template no existe o no está activo';
		end if;
	else
		new.template_id = old.template_id;
		new.liquid = old.liquid;
		new.fields = old.fields;
	end if;
	return new;
end;
$$;

create trigger articles_snapshot_template before insert or update on public.articles
for each row execute function public.articles_snapshot_template();

-- 3. Imágenes: una por campo del artículo, y cada archivo en un solo artículo ----------------------------------------------
alter table public.article_files drop constraint article_files_pkey;
drop index public.article_files_file_id_idx;
alter table public.article_files
	add column key text not null, -- clave del campo de tipo imagen
	add primary key (article_id, key),
	add unique (file_id);

-- Reemplazar la imagen de un campo es un update del vínculo; mismas condiciones que al insertar.
create policy "article_files: modificar en los suyos" on public.article_files
for update to authenticated
using (exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid()))
with check (
	exists (select 1 from public.articles a where a.id = article_id and a.user_id = auth.uid())
	and exists (select 1 from public.files_index f where f.id = file_id and f.user_id = auth.uid())
);

-- 4. Template inicial ------------------------------------------------------------------------------------------------
insert into public.templates (name, description, active, fields, liquid) values (
'Producto',
'Artículo en venta con fotos, precio, características y contacto.',
true,
$json$[
	{"key": "marca", "label": "Marca", "type": "text", "multiline": false, "required": false, "example": "Acme Sport"},
	{"key": "precio", "label": "Precio", "type": "text", "multiline": false, "required": true, "example": "$ 79,90"},
	{"key": "precio_anterior", "label": "Precio anterior", "type": "text", "multiline": false, "required": false, "example": "$ 99,90"},
	{"key": "descripcion", "label": "Descripción", "type": "text", "multiline": true, "required": false, "example": "Zapatillas livianas para correr todos los días."},
	{"key": "tallas", "label": "Tallas (separadas por comas)", "type": "text", "multiline": false, "required": false, "example": "38, 40, 42, 44"},
	{"key": "caracteristicas", "label": "Características (una por línea)", "type": "text", "multiline": true, "required": false, "example": "Malla transpirable\nSuela antideslizante\nPeso: 240 g"},
	{"key": "contacto", "label": "Contacto", "type": "text", "multiline": true, "required": true, "example": "Ana\n555 123 456"},
	{"key": "foto1", "label": "Foto principal", "type": "image", "multiline": false, "required": true, "example": ""},
	{"key": "foto2", "label": "Foto 2", "type": "image", "multiline": false, "required": false, "example": ""},
	{"key": "foto3", "label": "Foto 3", "type": "image", "multiline": false, "required": false, "example": ""}
]$json$,
$liquid$<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; color: #111; }
  .pdp { display: grid; gap: 32px; max-width: 960px; margin: 0 auto; padding: 16px; }
  @media (min-width: 720px) { .pdp { grid-template-columns: 1fr 1fr; } }
  .main { width: 100%; border-radius: 12px; display: block; }
  .thumbs { display: flex; gap: 8px; margin-top: 8px; }
  .thumbs img { width: 64px; height: 64px; object-fit: cover; border: 2px solid #ddd; border-radius: 8px; cursor: pointer; }
  .brand { text-transform: uppercase; font-size: 12px; color: #666; letter-spacing: .05em; margin: 0; }
  h1 { margin: 4px 0 8px; font-size: 28px; }
  h2 { margin: 20px 0 8px; font-size: 16px; }
  .price { font-size: 30px; font-weight: 600; margin: 8px 0; }
  .price .old { font-size: 16px; font-weight: 400; color: #999; text-decoration: line-through; margin-left: 8px; }
  .text { white-space: pre-line; color: #444; }
  .pills { display: flex; flex-wrap: wrap; gap: 8px; }
  .tag { background: #f1f5f9; border-radius: 999px; padding: 2px 10px; font-size: 12px; }
  .size { border: 1px solid #111; border-radius: 6px; padding: 6px 14px; }
  ul { padding-left: 20px; margin: 0; color: #444; }
  .contact { white-space: pre-line; background: #f1f5f9; border-radius: 12px; padding: 14px; }
</style>

<article class="pdp">
  <div>
    {% if data.foto1 %}<img id="main" class="main" src="{{ data.foto1.url }}" alt="{{ article.title }}">{% endif %}
    {% if data.foto2 or data.foto3 %}
      {% assign claves = "foto1,foto2,foto3" | split: "," %}
      <div class="thumbs">
        {% for clave in claves %}
          {% assign foto = data[clave] %}
          {% if foto %}<img src="{{ foto.url }}" alt="" onclick="document.getElementById('main').src = this.src">{% endif %}
        {% endfor %}
      </div>
    {% endif %}
  </div>

  <div>
    {% if data.marca %}<p class="brand">{{ data.marca }}</p>{% endif %}
    <h1>{{ article.title }}</h1>
    <p class="price">
      {{ data.precio }}
      {% if data.precio_anterior %}<span class="old">{{ data.precio_anterior }}</span>{% endif %}
    </p>

    {% if article.labels.size > 0 %}
      <div class="pills">{% for label in article.labels %}<span class="tag">{{ label }}</span>{% endfor %}</div>
    {% endif %}

    {% if data.descripcion %}<p class="text">{{ data.descripcion }}</p>{% endif %}

    {% if data.tallas %}
      {% assign tallas = data.tallas | split: "," %}
      <h2>Talla</h2>
      <div class="pills">{% for talla in tallas %}<span class="size">{{ talla | strip }}</span>{% endfor %}</div>
    {% endif %}

    {% if data.caracteristicas %}
      {% assign lineas = data.caracteristicas | newline_to_br | split: "<br />" %}
      <h2>Características</h2>
      <ul>{% for linea in lineas %}<li>{{ linea | strip }}</li>{% endfor %}</ul>
    {% endif %}

    {% if data.contacto %}
      <h2>Contacto</h2>
      <div class="contact">{{ data.contacto }}</div>
    {% endif %}
  </div>
</article>
$liquid$
);

commit;
