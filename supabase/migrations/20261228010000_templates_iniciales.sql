-- Templates iniciales: "Producto" y "Aviso". Ejecutar una sola vez, después de 20261228000000_esquema.sql, solo en
-- instalaciones desde cero: repetirlo (o ejecutarlo en una base que ya los tiene) los duplica.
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

insert into public.templates (name, description, active, fields, liquid) values (
'Aviso',
'Aviso simple con título, descripción e imagen opcional.',
true,
$json$[
	{"key": "imagen", "label": "Imagen", "type": "image", "multiline": false, "required": false, "example": ""},
	{"key": "descripcion", "label": "Descripción", "type": "text", "multiline": true, "required": true, "example": "El sábado cerramos por reformas."}
]$json$,
$liquid$<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; color: #111; }
  .aviso { max-width: 640px; margin: 0 auto; padding: 16px; }
  .aviso img { width: 100%; border-radius: 12px; display: block; margin-bottom: 16px; }
  h1 { margin: 0 0 12px; font-size: 28px; overflow-wrap: anywhere; }
  p { margin: 0; line-height: 1.5; color: #444; white-space: pre-line; overflow-wrap: anywhere; }
</style>

<article class="aviso">
  {% if data.imagen %}<img src="{{ data.imagen.url }}" alt="{{ article.title }}">{% endif %}
  <h1>{{ article.title }}</h1>
  <p>{{ data.descripcion }}</p>
</article>
$liquid$
);
