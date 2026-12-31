# Entidades

## Articulo
Un article (artículo), es una entidad que guarda informacion de una publicación o panfleto. 

atributos:
- id: uuid de la tabla
- user_id: referencia al creador/user del artículo
- title: título del artículo 
- liquid: copia del Liquid del template con la que se dibuja cada artículo
- fields: copia de la lista de campos del template (key, label, type, required, etc.), hecha al crear el artículo
- data: guarda los textos que escribió el usuario, uno por cada clave de fields
- labels: etiquetas del articulo. Se usa para filtrar las busquedas.
- expires_at: los artículos pueden tener una fecha de expiración. Luego de esa fecha deben ser borrados.
- created_at: fecha de creación
- updated_at: fecha de actualización
- template_name: es una copia del nombre del template hecha al crear el artículo
- template_id: referencia al template usado para crear el artículo; no cambia después


## Imagen de artículo
Relaciona un artículo con sus imágenes. Se guarda en la tabla "article_files".

atributos:
- article_id: referencia al artículo. Si se borra el artículo, se borra la relación
- file_id: referencia al archivo en "files_index". Cada archivo pertenece a un solo artículo
- key: clave del campo de tipo imagen (definido en fields del artículo)