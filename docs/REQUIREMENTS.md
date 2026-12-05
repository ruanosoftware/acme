# Requerimientos

## Autenticacion
* El sitio puede ser navegado anonimamente por defecto. Las paginas protegidas son explicitas.
* El sitio usa autenticación por EMAIL/PASSWORD

## Usuarios
* Existe una tabla SQL `users` con el perfil de cada cuenta: `id` (= id de Supabase Auth), `firstname`, `lastname`, `role`, `created_at`, `updated_at` y `_deleted`
* `role` puede ser `user` o `admin`; por defecto `user`
* La fila de `users` se crea automaticamente al registrarse (trigger en la base); el rol nunca se toma de los datos enviados por el cliente
* El registro pide nombre y apellido
* Cada usuario ve y edita su propio perfil; solo un admin ve a todos los usuarios y cambia roles
* Los admins se asignan (y revocan) con el script `npm run set-admin -- <email> [--revoke]`, que usa la secret key local (`SUPABASE_SECRET_KEY` en `.env`, nunca en el cliente)

## Administracion
* Existe la pagina `/admin`, accesible solo para usuarios con rol `admin`
* Sin sesion se redirige a `/login`; con sesion pero sin rol admin se redirige a `/`
* El enlace "Admin" aparece en el menu del header solo para admins
* La proteccion de la pagina es de experiencia de usuario; la seguridad real de los datos la dan las politicas RLS
* `/admin` muestra un enlace a `/admin/users`
* Existe la pagina `/admin/users` (misma proteccion que `/admin`) con una tabla de usuarios: nombre, apellido y rol
* La tabla se pagina en servidor, 20 usuarios por pagina, con botones Anterior/Siguiente y el total

## Generales
* El sitio es PWA
* El sitio es mobile first

## Storage
* Solo usuarios registrados pueden subir archivos (documentos e imagenes)
* Cualquier usuario, anonimo o registrado, puede ver los archivos subidos; basta con tener el link
* Existe una tabla SQL indice para los archivos subidos
* Los archivos se guardan en Supabase Storage, en un bucket publico llamado `files`
* La subida solo funciona online (no hay cola offline)
* Cada usuario guarda sus archivos en su propia carpeta: `<userId>/<uuid>-<nombre>`
* Los archivos se publican con una URL publica permanente (no caduca) que se puede compartir
* Politicas RLS: la lectura de archivos y de `files_index` es publica (anonimos incluidos); subir, modificar y borrar solo lo puede hacer su dueño (carpeta `<userId>/` y `user_id`)
* La tabla indice se llama `files_index` y tiene: `id`, `user_id`, `path` (unico), `name`, `mime_type`, `size`, `created_at`, `updated_at` y `_deleted`
* Al subir un archivo se crea su fila en `files_index`; si falla, el archivo se elimina del bucket
* Al eliminar un archivo se borra del bucket y de `files_index` (borrado real)

## Navegacion
* El header tiene un menu desplegable (visible solo con sesion iniciada) con los enlaces de navegacion y la opcion de cerrar sesion
* Sin sesion, el header muestra el enlace "Entrar"
* Existe la pagina `/article`, accesible solo con sesion iniciada (sin sesion se redirige a `/login`); muestra una tabla con los articulos del usuario (nombre, etiquetas, cantidad de archivos y expiracion; los expirados se marcan), con el boton "Crear Articulo" que navega a `/article/new` y enlace "Articulos" en el menu del header
* Existe la pagina `/article/new` (misma proteccion que `/article`) con el formulario para crear un articulo: nombre (obligatorio), expiracion opcional (fecha y hora), etiquetas separadas por comas y archivos que se suben en el momento (se indexan en `files_index` al subirse); al guardar vuelve a `/article`
* Existe la pagina `/article/<id>` (misma proteccion que `/article`; si el articulo no existe o no es del usuario vuelve a `/article`) para editar un articulo con el mismo formulario que `/article/new`, precargado; ambos formularios incluyen un campo de texto multilinea (textarea) llamado "Plantilla", muy alto (60% del alto de pantalla), vinculado al campo `template` del articulo; los archivos se pueden agregar y quitar, y al guardar los quitados se borran de verdad (bucket y `files_index`). Cada fila de la tabla de `/article` tiene un boton "Editar" que navega alli
* Existe una pagina temporal `/tmp` para probar la subida de archivos (se eliminara)


## Entities

### Usuario (`users`)
Perfil de una cuenta registrada. Complementa a Supabase Auth: la autenticacion (email/password) vive en Auth y esta tabla guarda los datos de perfil y el rol.

| Campo | Descripcion |
|---|---|
| `id` | Identificador del usuario; es el mismo id de Supabase Auth |
| `firstname` | Nombre (obligatorio en el registro) |
| `lastname` | Apellido (obligatorio en el registro) |
| `role` | `user` (por defecto) o `admin`; nunca se toma de los datos enviados por el cliente |
| `created_at` | Fecha de creacion |
| `updated_at` | Fecha de ultima modificacion |
| `_deleted` | Marca de borrado logico |

* La fila se crea automaticamente al registrarse (trigger en la base)
* Cada usuario ve y edita su propio perfil; solo un admin ve a todos los usuarios y cambia roles
* Un usuario es dueño de sus archivos (relacion 1 a N con `FileIndex` mediante `user_id`)

### FileIndex (`files_index`)
Indice SQL de los archivos (documentos e imagenes) subidos a Supabase Storage, bucket publico `files`. Cada fila representa un archivo; el contenido esta en el bucket y la fila guarda sus metadatos.

| Campo | Descripcion |
|---|---|
| `id` | Identificador de la fila |
| `user_id` | Usuario dueño del archivo (referencia a `users.id`) |
| `path` | Ruta en el bucket, unica: `<userId>/<uuid>-<nombre>` |
| `name` | Nombre original del archivo |
| `mime_type` | Tipo MIME (por ejemplo `image/png`, `application/pdf`) |
| `size` | Tamaño en bytes |
| `created_at` | Fecha de creacion |
| `updated_at` | Fecha de ultima modificacion |
| `_deleted` | Marca de borrado logico |

* Se crea la fila al subir el archivo; si falla, el archivo se elimina del bucket
* Al eliminar un archivo se borra del bucket y de `files_index` (borrado real)
* Lectura publica (anonimos incluidos); crear, modificar y borrar solo lo puede hacer su dueño
* La URL publica del archivo es permanente y se puede compartir

### Article (`articles`)
Agrupa varios archivos (`FileIndex`) bajo un nombre, con fecha de expiracion y etiquetas.

| Campo | Descripcion |
|---|---|
| `id` | Identificador del articulo |
| `user_id` | Usuario dueño del articulo (referencia a `users.id`) |
| `name` | Nombre del articulo |
| `expires_at` | Fecha de expiracion en milisegundos epoch; `null` = no expira |
| `labels` | Etiquetas: array de strings (por defecto vacio) |
| `template` | Texto multilinea de la plantilla del articulo (por defecto vacio) |
| `created_at` | Fecha de creacion |
| `updated_at` | Fecha de ultima modificacion |
| `_deleted` | Marca de borrado logico |

* Un articulo apunta a varios `FileIndex` mediante la tabla intermedia `article_files` (`article_id`, `file_id`, clave primaria compuesta); un archivo puede estar en varios articulos
* Al borrar un articulo se borran sus vinculos, pero los archivos permanecen; al borrar un archivo se quita de los articulos
* Politicas RLS: lectura publica (anonimos incluidos); crear, modificar y borrar solo lo puede hacer su dueño; solo se pueden vincular archivos propios
* Cada articulo de la tabla de `/article` tiene un boton "Borrar" que pide confirmacion con un popup propio (no el nativo del navegador); al borrar un articulo se borra toda su informacion, incluidos sus archivos (del bucket y de `files_index`, borrado real), aunque el archivo tambien estuviera vinculado a otro articulo
* Un articulo expirado (`expires_at` <= ahora) deja de listarse por defecto

