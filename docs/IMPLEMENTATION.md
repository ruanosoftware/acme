# Implementacion

Como se cumplen los requerimientos de [REQUIREMENTS.md](REQUIREMENTS.md). Las secciones siguen el mismo orden.

## Generales
* PWA configurada con `@vite-pwa/sveltekit` en `vite.config.ts`
* La proteccion de paginas es de experiencia de usuario; la seguridad real de los datos la dan las politicas RLS
* Tema (Konsta): el color principal se ajusta en `src/routes/layout.css` (`--color-brand-primary`) y Konsta deriva el resto de la paleta; la paleta completa (`primary` naranja, `secondary` azul, `tertiary` violeta, neutros) esta como tokens `@theme` en el mismo archivo, segun `docs/paleta-colores.md`
* Header: componente propio `components/shared/Header.svelte` (no usa el Navbar de Konsta); fuentes Inter y Space Grotesk autoalojadas con `@fontsource`

## Autenticacion y usuarios
* Supabase Auth con EMAIL/PASSWORD
* La fila de `users` se crea automaticamente con un trigger en la base al registrarse
* El rol nunca se toma de los datos enviados por el cliente
* Los admins se asignan (y revocan) con `npm run set-admin -- <email> [--revoke]`, que usa la secret key local (`SUPABASE_SECRET_KEY` en `.env`, nunca en el cliente)

## Paginas
* Formulario de articulo (`features/articles/ArticleForm.svelte`): un solo formulario, generado a partir de `fields`
  * Las imagenes se indexan en `files_index` al subirse; al guardar o al salir sin guardar se borran (bucket y `files_index`) las que no quedaron vinculadas a un articulo. Si se cierra la pestaña quedan huerfanas para la [Limpieza](#limpieza)
  * La vista previa usa el mismo render que la vista publica
* Templates (`features/templates`): el Liquid se renderiza con los ejemplos antes de guardar, para no guardar errores de sintaxis
* Vista publica:
  * `liquid` se renderiza con dos variables: `article` (`title`, `labels`, `expires_at`, `created_at`) y `data`, con un valor por campo: `{{ data.precio }}` (texto) o `{{ data.foto1.url }}` (imagen)
  * Un campo sin completar no se define, asi `{% if data.precio %}` es falso
  * Los valores se escapan siempre; para respetar los saltos de linea de un texto usar `white-space: pre-line` en el CSS
  * El HTML resultante (incluidos `<style>`, `<script>` e `<iframe>`) se muestra en un iframe con sandbox sin `allow-same-origin` (`ArticleFrame`): no accede a la sesion ni al almacenamiento de la app
  * El boton "Editar" (autor o admin) esta en la pagina, no dentro de `ArticleFrame`
* `/admin/users`: paginacion en servidor

## Storage
* Supabase Storage, bucket publico `files`
* Cada usuario guarda sus archivos en su carpeta: `<userId>/<uuid>-<nombre>`
* El limite de tipos y tamaño se configura en el bucket (seguridad real) y se repite en el cliente (`accept` y validacion antes de subir)
* La URL publica del bucket es el link permanente
* Solo se suben imagenes de articulos
* Al subir se crea la fila en `files_index`; si falla, el archivo se elimina del bucket
* Al eliminar un archivo se borra del bucket y de `files_index` (borrado real)
* RLS de Storage: subir, ver (por API) y borrar solo en la carpeta propia (`<userId>/`); un admin puede subir, ver y borrar en cualquiera. Borrar requiere permiso de lectura ademas del de borrado

## Limpieza
* Script `npm run cleanup`, que usa la secret key local (como `set-admin`); se ejecuta a mano o desde un cron externo (servidor o CI)
* En cada ejecucion borra, en este orden:
  1. Articulos expirados (`expires_at` <= ahora), con todos sus archivos (igual que el boton "Borrar")
  2. Archivos huerfanos: filas de `files_index` sin ningun articulo vinculado y con mas de 24 h (bucket y `files_index`)
  3. Objetos del bucket sin fila en `files_index` y con mas de 24 h; cubre las carpetas de usuarios borrados (al borrar un usuario, sus filas se borran en cascada, pero sus archivos quedan en el bucket)

## Tablas

El esquema completo (tablas, RLS y Storage) esta en `supabase/migrations/20261228000000_esquema.sql` y los templates iniciales en `20261228010000_templates_iniciales.sql`; son para instalaciones desde cero y se ejecutan en ese orden en el SQL Editor. Los cambios posteriores van en migraciones nuevas, que se ejecutan despues en orden de nombre.

### Convenciones comunes
* Todas las tablas tienen `created_at`, `updated_at` y `_deleted` (marca de borrado logico; las consultas excluyen las filas marcadas, pero los borrados actuales son reales). Excepcion: `articles` no tiene `_deleted`
* `user_id` referencia al usuario dueño (`auth.users.id`, que es el mismo `users.id`)
* Salvo que se indique otra cosa, RLS: lectura publica (anonimos incluidos); crear, modificar y borrar solo el dueño

### `users`
La autenticacion vive en Supabase Auth; esta tabla guarda perfil y rol.

| Campo | Descripcion |
|---|---|
| `id` | Mismo id de Supabase Auth |
| `firstname` | Nombre |
| `lastname` | Apellido |
| `role` | `user` (por defecto) o `admin` |

* RLS (excepcion a la convencion): cada usuario ve y edita su propio perfil; solo un admin ve a todos y cambia roles

### `files_index`
Indice de los archivos del bucket `files`; la fila guarda los metadatos.

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `user_id` | Dueño |
| `path` | Ruta en el bucket, unica: `<userId>/<uuid>-<nombre>` |
| `name` | Nombre original |
| `mime_type` | Tipo MIME |
| `size` | Tamaño en bytes |

### `templates`

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `name` | Nombre |
| `description` | Descripcion (por defecto vacia) |
| `liquid` | Texto Liquid |
| `fields` | JSON, lista ordenada: `[{ key, label, type: 'text' \| 'image', multiline, required, example }]` |
| `active` | Si se ofrece al crear articulos (por defecto `false`) |

* RLS (excepcion a la convencion): los usuarios con sesion ven los activos no borrados; el admin ve todos, crea y modifica
* El borrado es logico (`_deleted`), porque los articulos siguen apuntando a su template

### `articles`

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `user_id` | Dueño |
| `title` | Titulo |
| `expires_at` | Expiracion en milisegundos epoch; `null` = no expira |
| `labels` | Array de strings (por defecto vacio) |
| `template_id` | Template con el que se creo |
| `template_name`, `liquid`, `fields` | Copia del nombre, Liquid y campos del template al crear el articulo |
| `data` | JSON con los textos por clave de campo: `{ "precio": "$ 10" }` |

* Copia del template: la hace el trigger `articles_snapshot_template` al insertar (exige que el template este activo) y al modificar conserva la original. Asi los cambios del template no afectan a los articulos y el dueño no puede escribir Liquid propio, ni siquiera por la API
* RLS: ademas del dueño, un admin puede modificar y borrar. `user_id` no cambia al modificar
* Los campos obligatorios se validan solo en el cliente

### `article_files`
Imagenes de cada articulo: `article_id`, `key` (clave del campo) y `file_id`.

* Clave primaria (`article_id`, `key`): una imagen por campo; `file_id` es unico: cada archivo en un solo articulo
* Solo se pueden vincular archivos del dueño del articulo
* Al eliminar un articulo se borran sus archivos (bucket y `files_index`) y sus filas de `article_files`
