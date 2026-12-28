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
* Formulario de articulo:
  * Las plantillas disponibles estan en `lib/features/articles/templates/index.ts` (`type`, nombre visible y formulario); el dropdown de crear y la eleccion de formulario al editar usan esa lista
  * Tipo vacio se guarda como `null`
  * La plantilla es un textarea vinculado a `template`
  * Los archivos se indexan en `files_index` al subirse; al quitarlos (guardando) o al salir sin guardar se borran del bucket y de `files_index`
  * "Previsualizar" usa el mismo render que la vista publica
* Vista publica:
  * `template` se renderiza como plantilla Liquid, con la variable `article` (sus campos y `article.files`, cada uno con su `url` publica)
  * El HTML resultante (incluidos `<style>`, `<script>` e `<iframe>`) se muestra en un iframe con sandbox sin `allow-same-origin` (`ArticleFrame`): no accede a la sesion ni al almacenamiento de la app
  * El boton "Editar" del autor esta en la pagina, no dentro de `ArticleFrame`
* `/admin/users`: paginacion en servidor

## Storage
* Supabase Storage, bucket publico `files`
* Cada usuario guarda sus archivos en su carpeta: `<userId>/<uuid>-<nombre>`
* El limite de tipos y tamaño se configura en el bucket (seguridad real) y se repite en el cliente (`accept` y validacion antes de subir)
* La URL publica del bucket es el link permanente
* Al subir se crea la fila en `files_index`; si falla, el archivo se elimina del bucket
* Al eliminar un archivo se borra del bucket y de `files_index` (borrado real)
* RLS de Storage: subir, modificar y borrar solo en la carpeta propia (`<userId>/`)

## Limpieza
* Script `npm run cleanup`, que usa la secret key local (como `set-admin`); se ejecuta a mano o desde un cron externo (servidor o CI)
* En cada ejecucion borra, en este orden:
  1. Articulos expirados (`expires_at` <= ahora), con todos sus archivos (igual que el boton "Borrar")
  2. Archivos huerfanos: filas de `files_index` sin ningun articulo vinculado y con mas de 24 h (bucket y `files_index`)
  3. Objetos del bucket sin fila en `files_index` y con mas de 24 h; cubre las carpetas de usuarios borrados (al borrar un usuario, sus filas se borran en cascada, pero sus archivos quedan en el bucket)

## Tablas

### Convenciones comunes
* Todas las tablas tienen `created_at`, `updated_at` y `_deleted` (marca de borrado logico; las consultas excluyen las filas marcadas, pero los borrados actuales son reales)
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

### `articles`

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `user_id` | Dueño |
| `name` | Nombre |
| `expires_at` | Expiracion en milisegundos epoch; `null` = no expira |
| `labels` | Array de strings (por defecto vacio) |
| `fields` | Array de strings (por defecto vacio); en la plantilla Liquid es `article.fields` (por ejemplo `{{ article.fields[0] }}`) |
| `template` | Plantilla Liquid (por defecto vacia) |
| `type` | Plantilla elegida (`product`) o texto libre; `null` si no se indica |

* Relacion N a N con `files_index` mediante `article_files` (`article_id`, `file_id`, clave primaria compuesta)
* Solo se pueden vincular archivos propios
* Al eliminar un articulo se borran sus archivos (bucket y `files_index`) y sus filas de `article_files`, aunque un archivo tambien estuviera vinculado a otro articulo
