-- Agrega a `articles` el campo `fields`: lista ordenada de textos que la plantilla Liquid usa como datos dinámicos (`article.fields`).

alter table public.articles add column fields text[] not null default '{}';
