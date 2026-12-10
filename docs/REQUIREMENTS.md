# Requerimientos

## Generales
* El sitio es PWA y mobile first
* El sitio se navega anonimamente por defecto; las paginas protegidas se indican explicitamente (ver [Paginas](#paginas))
* La proteccion de paginas es de experiencia de usuario; la seguridad real de los datos la dan las politicas RLS
* Tema (Konsta): el color principal es `#3f20df`; se ajusta en `src/routes/layout.css` (`--color-brand-primary`) y Konsta deriva el resto de la paleta

## Autenticacion y usuarios
* Autenticacion por EMAIL/PASSWORD (Supabase Auth)
* El registro pide nombre y apellido; la fila de `users` se crea automaticamente (trigger en la base)
* El rol nunca se toma de los datos enviados por el cliente
* Los admins se asignan (y revocan) con `npm run set-admin -- <email> [--revoke]`, que usa la secret key local (`SUPABASE_SECRET_KEY` en `.env`, nunca en el cliente)

## Paginas

| Ruta | Acceso | Si no cumple | Contenido |
|---|---|---|---|
| `/` | Publica | — | Lista publica de articulos |
| `/login` | Publica | — | Entrar / registrarse |
| `/articles` | Publica | — | Lista publica de articulos vigentes (cards con el nombre) |
| `/articles/<id>` | Publica | "Articulo no encontrado" si no existe o expiro | Plantilla del articulo renderizada |
| `/user/<userId>/article` | Sesion y ser `<userId>` | sin sesion → `/login`; otro usuario → `/` | Gestion de los articulos propios |
| `/user/<userId>/article/new` | Igual que la anterior | Igual que la anterior | Crear articulo |
| `/user/<userId>/article/<id>` | Igual que la anterior; ademas el articulo debe existir y ser del usuario | si no → `/user/<userId>/article` | Editar articulo |
| `/admin` | Rol `admin` | sin sesion → `/login`; sin rol → `/` | Enlace a `/admin/users` |
| `/admin/users` | Igual que `/admin` | Igual que `/admin` | Tabla de usuarios |

### Header
* Fondo del color principal del tema (`--color-brand-primary`) y texto blanco
* Sin sesion muestra el enlace "Entrar"
* Con sesion muestra un menu desplegable con: "Administra Articulos" (→ `/user/<userId>/article`), "Admin" (solo admins) y cerrar sesion

### Gestion de articulos (`/user/<userId>/article`)
* Tabla con los articulos del usuario, incluidos los expirados (marcados): nombre, etiquetas, cantidad de archivos y expiracion
* Boton "Crear Articulo" → `/user/<userId>/article/new`
* Cada fila tiene:
  * "Editar" → `/user/<userId>/article/<id>`
  * "Borrar": pide confirmacion con un popup propio (no el nativo del navegador) y borra el articulo segun [Article](#article-articles)

### Formulario de articulo (crear y editar)
* El mismo formulario sirve para crear y para editar (precargado)
* Campos:
  * Nombre (obligatorio)
  * Tipo (opcional, texto libre; vacio se guarda como `null`)
  * Expiracion opcional (fecha y hora)
  * Etiquetas separadas por comas; al guardar se normalizan: se recortan espacios, se pasan a MAYUSCULAS, se descartan las vacias y se eliminan duplicados
  * Archivos: se suben en el momento (y se indexan en `files_index`); se pueden agregar y quitar
  * "Plantilla": textarea muy alta (60% del alto de pantalla) vinculada a `template`
  * Boton "Previsualizar" encima de la plantilla: abre un popup de pantalla completa con la plantilla renderizada (Liquid) usando los valores actuales del formulario (aunque no esten guardados), igual que la vista publica (iframe con sandbox); si la plantilla tiene un error, se muestra el mensaje
* Al guardar, los archivos quitados se borran de verdad (bucket y `files_index`) y se vuelve a `/user/<userId>/article`
* Al salir del formulario sin guardar, los archivos subidos en esa edicion se borran (bucket y `files_index`); ver tambien [Limpieza](#limpieza)

### Vista publica (`/articles/<id>`)
* Renderiza `template` como plantilla Liquid, con la variable `article` (sus campos y `article.files`, cada uno con su `url` publica)
* El HTML resultante (incluidos `<style>`, `<script>` e `<iframe>`) se muestra en un iframe con sandbox sin `allow-same-origin`: no accede a la sesion ni al almacenamiento de la app
* Si quien ve el articulo es su autor (sesion iniciada y dueño del articulo), se muestra un boton "Editar" sobre el articulo (en la pagina, no dentro de `ArticleFrame`) que lleva al formulario de edicion; los demas usuarios no lo ven

### Administracion de usuarios (`/admin/users`)
* Tabla con nombre, apellido y rol
* Paginada en servidor: 20 por pagina, botones Anterior/Siguiente y el total

## Storage
* Supabase Storage, bucket publico `files`
* Cada usuario guarda sus archivos en su carpeta: `<userId>/<uuid>-<nombre>`
* Solo usuarios registrados suben archivos; cualquiera (anonimo incluido) los ve con el link
* Solo se aceptan imagenes JPEG, PNG, WebP, GIF y AVIF (SVG no, porque puede contener scripts), de hasta 5 MB. El limite se configura en el bucket (seguridad real) y se repite en el cliente (`accept` y validacion antes de subir)
* Cada archivo tiene una URL publica permanente (no caduca) que se puede compartir
* La subida solo funciona online (no hay cola offline)
* Al subir se crea la fila en `files_index`; si falla, el archivo se elimina del bucket
* Al eliminar un archivo se borra del bucket y de `files_index` (borrado real) y se quita de los articulos
* Todo archivo debe pertenecer a algun articulo; los que no, se borran en la [Limpieza](#limpieza)

## Limpieza
* Script `npm run cleanup`, que usa la secret key local (como `set-admin`); se ejecuta a mano o desde un cron externo (servidor o CI)
* En cada ejecucion borra, en este orden:
  1. Articulos expirados (`expires_at` <= ahora), con todos sus archivos (igual que el boton "Borrar")
  2. Archivos huerfanos: filas de `files_index` sin ningun articulo vinculado y con mas de 24 h (bucket y `files_index`); cubre los casos que el formulario no puede limpiar (pestaña cerrada, sin conexion)
  3. Objetos del bucket sin fila en `files_index` y con mas de 24 h; incluye las carpetas de usuarios borrados (al borrar un usuario, sus filas se borran en cascada, pero sus archivos quedan en el bucket)

## Entities

### Convenciones comunes
* Todas las tablas tienen `created_at`, `updated_at` y `_deleted` (marca de borrado logico; las consultas excluyen las filas marcadas, pero los borrados actuales son reales)
* `user_id` referencia al usuario dueño (`auth.users.id`, que es el mismo `users.id`)
* Salvo que se indique otra cosa, RLS: lectura publica (anonimos incluidos); crear, modificar y borrar solo el dueño

### Usuario (`users`)
Perfil de una cuenta. La autenticacion vive en Supabase Auth; esta tabla guarda perfil y rol.

| Campo | Descripcion |
|---|---|
| `id` | Mismo id de Supabase Auth |
| `firstname` | Nombre (obligatorio en el registro) |
| `lastname` | Apellido (obligatorio en el registro) |
| `role` | `user` (por defecto) o `admin` |

* RLS (excepcion a la convencion): cada usuario ve y edita su propio perfil; solo un admin ve a todos y cambia roles

### FileIndex (`files_index`)
Indice de los archivos del bucket `files`; la fila guarda los metadatos (ver [Storage](#storage)).

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `user_id` | Dueño |
| `path` | Ruta en el bucket, unica: `<userId>/<uuid>-<nombre>` |
| `name` | Nombre original |
| `mime_type` | Tipo MIME (por ejemplo `image/png`, `application/pdf`) |
| `size` | Tamaño en bytes |

* RLS de Storage: subir, modificar y borrar solo en la carpeta propia (`<userId>/`)

### Article (`articles`)
Agrupa archivos bajo un nombre, con expiracion, etiquetas y plantilla.

| Campo | Descripcion |
|---|---|
| `id` | Identificador |
| `user_id` | Dueño |
| `name` | Nombre |
| `expires_at` | Expiracion en milisegundos epoch; `null` = no expira |
| `labels` | Array de strings en MAYUSCULAS, sin vacios ni duplicados (por defecto vacio) |
| `template` | Plantilla Liquid multilinea (por defecto vacia) |
| `type` | Texto libre opcional; `null` si no se indica |

* Relacion N a N con `FileIndex` mediante `article_files` (`article_id`, `file_id`, clave primaria compuesta)
* Solo se pueden vincular archivos propios
* Expirado = `expires_at` <= ahora: no aparece en las listas publicas ni en `/articles/<id>`; en la gestion del dueño se muestra marcado hasta que la [Limpieza](#limpieza) lo borra
* **Requisito obligatorio:** al eliminar un articulo se deben eliminar todos los archivos pertenecientes al articulo (bucket y `files_index`, borrado real), ademas de sus vinculos, aunque un archivo tambien estuviera vinculado a otro articulo. Aplica al boton "Borrar" y a la [Limpieza](#limpieza) de expirados
