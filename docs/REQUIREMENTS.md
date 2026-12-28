# Requerimientos de negocio

Que hace el sistema, sin detalles tecnicos. El "como" esta en [IMPLEMENTATION.md](IMPLEMENTATION.md).

## Generales
* El sitio es instalable (PWA) y pensado primero para movil
* El sitio se navega anonimamente por defecto; las paginas protegidas se indican explicitamente (ver [Paginas](#paginas))
* La paleta de colores (naranja primario `#ff7a1a`, azul secundario, violeta terciario y neutros) esta en [paleta-colores.md](paleta-colores.md)

## Autenticacion y usuarios
* Se entra con email y contraseña
* El registro pide nombre y apellido
* Hay dos roles: `user` (por defecto) y `admin`
* El rol nunca lo elige el usuario: los admins los asigna (y revoca) un operador del sistema

## Paginas

| Ruta | Acceso | Si no cumple | Contenido |
|---|---|---|---|
| `/` | Publica | — | Lista vertical de cards con los articulos disponibles (ver [Home](#home)) |
| `/login` | Publica | — | Entrar / registrarse |
| `/articles` | Publica | — | Lista publica de articulos vigentes (cards con el nombre) |
| `/articles/<id>` | Publica | "Articulo no encontrado" si no existe o expiro | Plantilla del articulo renderizada |
| `/user/<userId>/article` | Sesion y ser `<userId>` | sin sesion → `/login`; otro usuario → `/` | Gestion de los articulos propios |
| `/user/<userId>/article/new` | Igual que la anterior | Igual que la anterior | Crear articulo |
| `/user/<userId>/article/<id>` | Igual que la anterior; ademas el articulo debe existir y ser del usuario | si no → `/user/<userId>/article` | Editar articulo |
| `/admin` | Rol `admin` | sin sesion → `/login`; sin rol → `/` | Enlace a `/admin/users` |
| `/admin/users` | Igual que `/admin` | Igual que `/admin` | Tabla de usuarios |

### Header
* Estilos segun [header-spec.md](header-spec.md): fondo blanco, borde inferior, fijo arriba; boton de menu (hamburguesa), icono y nombre de la app
* Menu (desplegable en escritorio, panel lateral en movil) con: "Inicio", "Articulos" y, con sesion, "Administra Articulos" (→ `/user/<userId>/article`), "Admin" (solo admins) y cerrar sesion; el item de la pagina actual se marca
* Sin sesion muestra el boton "Entrar"
* Con sesion muestra un avatar con las iniciales del usuario; al pulsarlo abre un dialogo modal con nombre y apellido, email, rol (consultados al abrir) y los botones "Cerrar" y "Cerrar sesion"
* Buscador de articulos: campo centrado en escritorio (atajo `Ctrl K` / `Cmd K`) e icono que abre una barra en movil; al enviar lleva a `/articles?q=<texto>`, que lista los articulos vigentes cuyo nombre o etiquetas contienen el texto (sin distinguir mayusculas)
* Las notificaciones de la spec quedan fuera hasta que exista esa funcion

### Home (`/`)
* Lista de cards en forma vertical (una debajo de otra) con los articulos disponibles (vigentes, no expirados)
* Cada card muestra la primera imagen del articulo (`image1`) y su titulo
* Si el articulo no tiene imagenes, la card muestra solo el titulo

### Gestion de articulos (`/user/<userId>/article`)
* Tabla con los articulos del usuario, incluidos los expirados (marcados): nombre, etiquetas, cantidad de archivos y expiracion
* Boton "Crear Articulo" → `/user/<userId>/article/new`
* Cada fila tiene:
  * "Editar" → `/user/<userId>/article/<id>`
  * "Borrar": pide confirmacion con un popup propio (no el nativo del navegador) y borra el articulo segun [Articulo](#articulo)

### Formulario de articulo (crear y editar)
* Al crear se elige la plantilla del articulo en un dropdown (por ahora solo "Producto"), que determina el formulario y el tipo del articulo
* El formulario de cada plantilla sirve para crear y para editar (precargado); los articulos sin plantilla usan el formulario generico al editar
* Campos:
  * Nombre (obligatorio)
  * Tipo (solo en el formulario generico; opcional, texto libre; vacio = sin tipo)
  * Expiracion opcional (fecha y hora)
  * Etiquetas separadas por comas; al guardar se normalizan: se recortan espacios, se pasan a MAYUSCULAS, se descartan las vacias y se eliminan duplicados
  * Campos: lista ordenada de valores de texto, un input por valor, con botones para agregar y quitar; al guardar se recortan espacios y se descartan los vacios (se conservan orden, mayusculas y repetidos)
  * Archivos: se suben en el momento; se pueden agregar y quitar
  * "Plantilla": area de texto muy alta (60% del alto de pantalla)
  * Boton "Previsualizar" encima de la plantilla: abre un popup de pantalla completa con la plantilla renderizada usando los valores actuales del formulario (aunque no esten guardados), igual que en la vista publica; si la plantilla tiene un error, se muestra el mensaje
* Al guardar, los archivos quitados se borran definitivamente y se vuelve a `/user/<userId>/article`
* Al salir del formulario sin guardar, los archivos subidos en esa edicion se borran; ver tambien [Limpieza](#limpieza)

### Vista publica (`/articles/<id>`)
* Muestra la plantilla del articulo renderizada, con acceso a los datos del articulo y a sus archivos (cada uno con su link publico), identificados como `image1`, `image2`, etc.
* La plantilla puede incluir estilos, scripts y contenido embebido, pero nunca puede acceder a la sesion ni a los datos de la app
* Si quien ve el articulo es su autor, se muestra un boton "Editar" sobre el articulo que lleva al formulario de edicion; los demas usuarios no lo ven

### Administracion de usuarios (`/admin/users`)
* Tabla con nombre, apellido y rol
* Paginada: 20 por pagina, botones Anterior/Siguiente y el total

## Archivos
* Solo usuarios registrados suben archivos; cualquiera (anonimo incluido) los ve con el link
* Solo se aceptan imagenes JPEG, PNG, WebP, GIF y AVIF (SVG no, porque puede contener scripts), de hasta 5 MB
* Cada archivo tiene un link publico permanente (no caduca) que se puede compartir
* La subida solo funciona con conexion (no hay cola offline)
* Un usuario solo puede manejar sus propios archivos
* Al eliminar un archivo se borra definitivamente y se quita de los articulos
* Todo archivo debe pertenecer a algun articulo; los que no, se borran en la [Limpieza](#limpieza)

## Limpieza
* Se ejecuta periodicamente y borra:
  1. Articulos expirados, con todos sus archivos (igual que el boton "Borrar")
  2. Archivos que no pertenecen a ningun articulo y tienen mas de 24 h (por ejemplo, si se cerro la pestaña o se perdio la conexion durante una edicion)
  3. Archivos de usuarios borrados

## Entidades
* Cada entidad pertenece a un usuario (su dueño)
* Salvo que se indique otra cosa: cualquiera (anonimo incluido) puede verla; solo el dueño la crea, modifica y borra

### Usuario
Perfil de una cuenta.

| Campo | Descripcion |
|---|---|
| Nombre | Obligatorio en el registro |
| Apellido | Obligatorio en el registro |
| Rol | `user` (por defecto) o `admin` |

* Excepcion: cada usuario ve y edita solo su propio perfil; solo un admin ve a todos y cambia roles

### Archivo
Imagen subida por un usuario.

| Campo | Descripcion |
|---|---|
| Nombre | Nombre original |
| Tipo | Tipo de imagen (por ejemplo `image/png`) |
| Tamaño | En bytes |
| Link | Link publico permanente |

### Articulo
Agrupa archivos bajo un nombre, con expiracion, etiquetas y plantilla.

| Campo | Descripcion |
|---|---|
| Nombre | Obligatorio |
| Expiracion | Fecha y hora; vacia = no expira |
| Etiquetas | Lista en MAYUSCULAS, sin vacias ni duplicados (por defecto vacia) |
| Campos | Lista ordenada de textos sin vacios (por defecto vacia); hacen dinamicos los datos del articulo: la plantilla los usa para que el usuario cambie ciertas partes sin editar el Liquid |
| Plantilla | Texto multilinea (por defecto vacio) |
| Tipo | Opcional; lo fija la plantilla elegida al crear (`product`) |

* Un articulo tiene varios archivos y un archivo puede estar en varios articulos
* Los archivos de un articulo son imagenes y la plantilla se refiere a ellos con un prefijo seguido de su numero de orden: `image1`, `image2`, etc.
* Solo se pueden vincular archivos propios
* Expirado = su expiracion ya paso: no aparece en las listas publicas ni en `/articles/<id>`; en la gestion del dueño se muestra marcado hasta que la [Limpieza](#limpieza) lo borra
* **Requisito obligatorio:** al eliminar un articulo se eliminan definitivamente todos sus archivos, aunque un archivo tambien estuviera en otro articulo. Aplica al boton "Borrar" y a la [Limpieza](#limpieza) de expirados
