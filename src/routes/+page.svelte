<!-- Home: página de prueba temporal que renderiza un template Liquid de ejemplo de PDP (detalle de producto) con LiquidView. -->
<script lang="ts">
	import LiquidView from '../lib/components/shared/LiquidView.svelte';

	const template = `
<article class="mx-auto grid max-w-4xl gap-6 p-4 md:grid-cols-2">
  <div>
    <img class="w-full rounded-xl" src="{{ product.images[0] }}" alt="{{ product.title }}" />
    <div class="mt-2 flex gap-2">
      {% for img in product.images %}
        <img class="h-16 w-16 rounded-lg border object-cover" src="{{ img }}" alt="{{ product.title }} {{ forloop.index }}" />
      {% endfor %}
    </div>
  </div>

  <div class="space-y-4">
    <p class="text-sm uppercase text-gray-500">{{ product.brand }}</p>
    <h1 class="text-2xl font-bold">{{ product.title }}</h1>

    <p class="text-sm">⭐ {{ product.rating }} ({{ product.reviews.size }} reseñas)</p>

    <p class="text-3xl font-semibold">
      {% if product.compare_at_price > product.price %}
        <span class="text-red-600">\${{ product.price | round: 2 }}</span>
        <span class="text-base text-gray-400 line-through">\${{ product.compare_at_price | round: 2 }}</span>
        {% assign discount = product.compare_at_price | minus: product.price | times: 100 | divided_by: product.compare_at_price %}
        <span class="text-sm text-green-600">-{{ discount }}%</span>
      {% else %}
        \${{ product.price | round: 2 }}
      {% endif %}
    </p>

    <p>{{ product.description }}</p>

    <div>
      <p class="font-medium">Talla</p>
      <div class="mt-1 flex gap-2">
        {% for v in product.variants %}
          <span class="rounded border px-3 py-1 {% unless v.available %}text-gray-400 line-through{% endunless %}">{{ v.size }}</span>
        {% endfor %}
      </div>
    </div>

    <ul class="list-disc pl-5 text-sm">
      {% for f in product.features %}<li>{{ f }}</li>{% endfor %}
    </ul>

    {% if product.stock > 0 %}
      <p class="text-sm text-green-700">En stock{% if product.stock < 5 %} · ¡solo quedan {{ product.stock }}!{% endif %}</p>
      <button class="w-full rounded-xl bg-black py-3 text-white">Agregar al carrito</button>
    {% else %}
      <button class="w-full rounded-xl bg-gray-300 py-3" disabled>Agotado</button>
    {% endif %}

    <section>
      <h2 class="font-semibold">Reseñas</h2>
      {% for r in product.reviews %}
        <blockquote class="mt-2 border-l-4 pl-3 text-sm">
          <strong>{{ r.author }}</strong> · {{ r.stars }}/5<br />{{ r.text }}
        </blockquote>
      {% endfor %}
    </section>
  </div>
</article>
`;

	const data = {
		product: {
			title: 'Zapatillas Runner Pro',
			brand: 'Acme Sport',
			price: 79.9,
			compare_at_price: 99.9,
			rating: 4.6,
			stock: 3,
			description: 'Zapatillas ligeras con amortiguación reactiva, ideales para correr a diario.',
			images: [
				'https://placehold.co/600x600?text=Runner+Pro',
				'https://placehold.co/600x600?text=Lateral',
				'https://placehold.co/600x600?text=Suela'
			],
			variants: [
				{ size: '38', available: true },
				{ size: '40', available: true },
				{ size: '42', available: false }
			],
			features: ['Malla transpirable', 'Suela de goma antideslizante', 'Peso: 240 g'],
			reviews: [
				{ author: 'Ana', stars: 5, text: 'Muy cómodas, las uso todos los días.' },
				{ author: 'Luis', stars: 4, text: 'Buenas, aunque la talla viene algo justa.' }
			]
		}
	};
</script>

<LiquidView {template} {data} />
