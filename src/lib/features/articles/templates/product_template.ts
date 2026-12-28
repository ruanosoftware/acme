// Template Liquid inicial de todo producto (no se lee del artículo). Los `$` antes de `{{` van escapados por ser template literal.
export const PRODUCT_TEMPLATE = `{% assign price = 79.9 %}
{% assign compare_at = 99.9 %}
{% assign stock = 3 %}
{% assign rating = 4.6 %}
{% assign brand = "Acme Sport" %}
{% assign features = "Malla transpirable|Suela antideslizante|Peso: 240 g" | split: "|" %}
{% assign sizes = "38,40,42,44" | split: "," %}
{% assign sold_out_sizes = "42" | split: "," %}

<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; color: #111; }
  .pdp { display: grid; gap: 32px; max-width: 960px; margin: 0 auto; padding: 16px; }
  @media (min-width: 720px) { .pdp { grid-template-columns: 1fr 1fr; } }
  .gallery img { width: 100%; border-radius: 12px; display: block; }
  .thumbs { display: flex; gap: 8px; margin-top: 8px; }
  .thumbs img { width: 64px; height: 64px; object-fit: cover; border: 2px solid #ddd; border-radius: 8px; cursor: pointer; }
  .thumbs img.active { border-color: #111; }
  .brand { text-transform: uppercase; font-size: 12px; color: #666; letter-spacing: .05em; }
  h1 { margin: 4px 0 8px; font-size: 28px; }
  .price { font-size: 30px; font-weight: 600; }
  .price .old { font-size: 16px; color: #999; text-decoration: line-through; margin-left: 8px; }
  .price .off { font-size: 14px; color: #16a34a; margin-left: 8px; }
  .tags span { display: inline-block; background: #f1f5f9; border-radius: 999px; padding: 2px 10px; margin: 0 4px 4px 0; font-size: 12px; }
  .sizes { display: flex; gap: 8px; margin: 8px 0 16px; }
  .sizes span { border: 1px solid #111; border-radius: 6px; padding: 6px 14px; }
  .sizes span.off { color: #aaa; border-color: #ddd; text-decoration: line-through; }
  ul.features { padding-left: 20px; color: #444; }
  .stock { font-size: 14px; color: #15803d; }
  button { width: 100%; padding: 14px; border: 0; border-radius: 12px; background: #111; color: #fff; font-size: 16px; cursor: pointer; }
  button[disabled] { background: #ccc; color: #666; cursor: not-allowed; }
</style>

<article class="pdp">
  {% assign image1 = article.files | where_exp: "f", "f.name contains 'image1-'" | first %}
  {% assign image2 = article.files | where_exp: "f", "f.name contains 'image2-'" | first %}
  {% assign image3 = article.files | where_exp: "f", "f.name contains 'image3-'" | first %}
  <div class="gallery">
    <img id="main-img" src="{% if image1 %}{{ image1.url }}{% else %}https://placehold.co/600x600?text={{ article.name | url_encode }}{% endif %}" alt="{{ article.name }}">
    <div class="thumbs">
      <img class="active" onclick="document.getElementById('main-img').src=this.src;document.querySelectorAll('.thumbs img').forEach(function(i){i.classList.remove('active')});this.classList.add('active')" src="{% if image1 %}{{ image1.url }}{% else %}https://placehold.co/200x200?text=1{% endif %}" alt="Vista 1">
      <img onclick="document.getElementById('main-img').src=this.src;document.querySelectorAll('.thumbs img').forEach(function(i){i.classList.remove('active')});this.classList.add('active')" src="{% if image2 %}{{ image2.url }}{% else %}https://placehold.co/200x200?text=2{% endif %}" alt="Vista 2">
      <img onclick="document.getElementById('main-img').src=this.src;document.querySelectorAll('.thumbs img').forEach(function(i){i.classList.remove('active')});this.classList.add('active')" src="{% if image3 %}{{ image3.url }}{% else %}https://placehold.co/200x200?text=3{% endif %}" alt="Vista 3">
    </div>
  </div>

  <div>
    <p class="brand">{{ brand }}</p>
    <h1>{{ article.fields[0] | default: article.name }}</h1>
    <p>⭐ {{ rating }} · publicado el {{ article.created_at | date: "%d/%m/%Y" }}</p>

    <p class="price">
      {% if compare_at > price %}
        \${{ price | round: 2 }}
        <span class="old">\${{ compare_at | round: 2 }}</span>
        {% assign discount = compare_at | minus: price | times: 100 | divided_by: compare_at %}
        <span class="off">-{{ discount }}%</span>
      {% else %}
        \${{ price | round: 2 }}
      {% endif %}
    </p>

    {% if article.labels.size > 0 %}
      <div class="tags">
        {% for label in article.labels %}<span>{{ label }}</span>{% endfor %}
      </div>
    {% endif %}

    <p><strong>Talla</strong></p>
    <div class="sizes">
      {% for s in sizes %}
        {% if sold_out_sizes contains s %}<span class="off">{{ s }}</span>{% else %}<span>{{ s }}</span>{% endif %}
      {% endfor %}
    </div>

    <ul class="features">
      {% for f in features %}<li>{{ f }}</li>{% endfor %}
    </ul>

    {% if stock > 0 %}
      <p class="stock">En stock{% if stock < 5 %} · ¡solo quedan {{ stock }}!{% endif %}</p>
      <button type="button" onclick="this.textContent='¡Agregado!'">Agregar al carrito</button>
    {% else %}
      <button type="button" disabled>Agotado</button>
    {% endif %}
  </div>
</article>
`;
