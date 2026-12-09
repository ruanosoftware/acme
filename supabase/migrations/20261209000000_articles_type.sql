-- Agrega a `articles` el campo opcional `type` (texto libre, nullable).

alter table public.articles add column type text;
