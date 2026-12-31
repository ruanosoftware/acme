-- Quita articles._deleted: los artículos se borran de verdad, así que la marca de borrado lógico no se usaba.
alter table public.articles drop column _deleted;
