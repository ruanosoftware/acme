-- Guarda en cada artículo una copia del nombre de su template (el "tipo de artículo"), igual que su Liquid y sus campos.

alter table public.articles add column template_name text not null default '';

-- Artículos existentes: toman el nombre actual de su template (antes de que el trigger proteja la columna).
update public.articles a set template_name = t.name
from public.templates t
where t.id = a.template_id;

create or replace function public.articles_snapshot_template() returns trigger
language plpgsql set search_path = public as $$
begin
	if tg_op = 'INSERT' then
		select t.name, t.liquid, t.fields into new.template_name, new.liquid, new.fields
		from public.templates t
		where t.id = new.template_id and t.active and not t._deleted;
		if not found then
			raise exception 'El template no existe o no está activo';
		end if;
	else
		new.template_id = old.template_id;
		new.template_name = old.template_name;
		new.liquid = old.liquid;
		new.fields = old.fields;
	end if;
	return new;
end;
$$;
