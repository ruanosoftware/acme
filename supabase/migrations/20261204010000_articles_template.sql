-- Agrega a `articles` el campo `template` (texto multilínea de la plantilla del artículo).
-- Ejecutar en el SQL Editor de Supabase.
alter table public.articles add column template text not null default '';
