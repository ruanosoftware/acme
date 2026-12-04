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
* Existe una pagina temporal `/tmp` para probar la subida de archivos (se eliminara)


## Entities

