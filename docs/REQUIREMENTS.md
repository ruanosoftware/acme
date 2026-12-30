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
| `/articles/<id>` | Publica | "Articulo no encontrado" si no existe o expiro | Articulo renderizado |
| `/user/<userId>/articles` | Sesion y ser `<userId>` o admin | sin sesion → `/login`; otro usuario sin rol `admin` → `/` | Gestion de los articulos de `<userId>` |
| `/user/<userId>/articles/new` | Sesion y ser `<userId>` | sin sesion → `/login`; otro usuario → `/` | Crear articulo |
| `/user/<userId>/articles/<id>` | Sesion y ser `<userId>` o admin; el articulo debe existir y ser de `<userId>` | sin sesion → `/login`; otro usuario sin rol `admin` → `/`; si el articulo no existe o no es de `<userId>` → `/user/<userId>/articles` | Editar articulo |
| `/admin` | Rol `admin` | sin sesion → `/login`; sin rol → `/` | Enlaces a `/admin/articles`, `/admin/users` y `/admin/templates` |
| `/admin/articles` | Igual que `/admin` | Igual que `/admin` | Tabla con los articulos de todos los usuarios |
| `/admin/users` | Igual que `/admin` | Igual que `/admin` | Tabla de usuarios |
| `/admin/templates` | Igual que `/admin` | Igual que `/admin` | Tabla de templates |
| `/admin/templates/<id>` | Igual que `/admin`; el template debe existir | si no existe → `/admin/templates` | Editar template (`new` = crear) |
| `/palette` | Publica (no hay enlaces a ella) | — | Muestra la paleta de colores |

### Header
* Diseño segun [header_req.md](header_req.md): fondo blanco, borde inferior, fijo arriba; icono y nombre de la app a la izquierda, buscador al centro; a la derecha, con sesion, el avatar y el boton de menu (hamburguesa)
* Menu, solo con sesion (desplegable en escritorio, panel lateral derecho en movil), con: "Mis artículos" (→ `/user/<userId>/articles`), "Admin" (→ `/admin`, solo admins) y "Salir" (cierra la sesion); el item de la pagina actual se marca
* Sin sesion muestra a la derecha el boton "Ingresar" (en movil, solo un icono), sin menu
* Con sesion muestra un avatar con las iniciales del usuario; al pulsarlo abre un dialogo modal con nombre y apellido, email, rol (consultados al abrir) y los botones "Cerrar" y "Cerrar sesion"
* Buscador de articulos: campo centrado en escritorio (atajo `Ctrl K` / `Cmd K`) e icono que abre una barra en movil; al enviar lleva a `/?q=<texto>`, donde el inicio lista los articulos vigentes cuyo titulo o etiquetas contienen el texto (sin distinguir mayusculas)
* Las notificaciones quedan fuera hasta que exista esa funcion

### Home (`/`)
* Lista de cards en forma vertical (una debajo de otra) con los articulos disponibles (vigentes, no expirados)
* Cada card muestra la primera imagen cargada del articulo (segun el orden de los campos de su template) y su titulo
* Si el articulo no tiene imagenes, la card muestra solo el titulo

### Gestion de articulos (`/user/<userId>/articles`)
* Tabla con los articulos de `<userId>`, incluidos los expirados (marcados): titulo, etiquetas, cantidad de imagenes y expiracion
* Boton "Crear Articulo" → `/user/<userId>/articles/new` (solo lo ve el dueño)
* Cada fila tiene:
  * "Editar" → `/user/<userId>/articles/<id>`
  * "Borrar": pide confirmacion con un popup propio (no el nativo del navegador) y borra el articulo segun [Articulo](#articulo)

### Lista completa de articulos (`/admin/articles`)
* La misma tabla de la gestion de articulos, con los de todos los usuarios, incluidos los expirados, mas una columna con el autor (nombre y apellido); permite editar y borrar, no crear

### Formulario de articulo (crear y editar)
* Al crear se elige un template activo en un dropdown; al cambiarlo se empieza un formulario nuevo. Despues de crear el articulo no se puede cambiar
* El mismo formulario sirve para crear y para editar (precargado), y se arma con los campos del template
* Campos comunes a todos los articulos:
  * Titulo (obligatorio)
  * Etiquetas separadas por comas; se recortan espacios, se pasan a MAYUSCULAS, se descartan las vacias y se eliminan duplicados
  * Expiracion opcional (fecha y hora)
* Campos del template: un input por campo de texto (o un area mas grande si es de varias lineas) y una imagen por campo de imagen, que se sube en el momento y se puede modificar o quitar
* Solo se valida que los campos obligatorios esten completos; los textos no tienen formato (precios, telefonos, etc. son texto)
* Vista previa del articulo con los valores actuales del formulario (aunque no esten guardados), igual que en la vista publica
* El usuario no ve ni edita el Liquid
* Al guardar se publica (no hay borradores), las imagenes quitadas o reemplazadas se borran definitivamente y se vuelve a `/user/<userId>/articles`
* Al salir del formulario sin guardar, las imagenes subidas en esa edicion se borran; ver tambien [Limpieza](#limpieza)

### Vista publica (`/articles/<id>`)
* Muestra el articulo renderizado: el Liquid copiado de su template con los datos del articulo
* El Liquid puede incluir estilos, scripts y contenido embebido, pero nunca puede acceder a la sesion ni a los datos de la app
* Si quien ve el articulo es su autor o un admin, se muestran sobre el articulo los botones "Editar" (lleva al formulario de edicion) y "Borrar"; los demas usuarios no los ven

### Administracion de templates (`/admin/templates`)
* Tabla con nombre, descripcion, cantidad de campos y si esta activo; botones crear, editar, activar/desactivar y borrar (con confirmacion)
* Formulario: nombre (obligatorio), descripcion, activo, lista de campos (agregar, quitar y ordenar) y Liquid
* Boton "Previsualizar": popup de pantalla completa con el template renderizado con los textos de ejemplo y un recuadro gris por imagen; si el Liquid tiene un error, se muestra el mensaje
* No se guarda un template con errores de Liquid o con claves de campo repetidas o invalidas

### Administracion de usuarios (`/admin/users`)
* Tabla con nombre, apellido y rol
* Paginada: 20 por pagina, botones Anterior/Siguiente y el total

## Archivos
* Solo usuarios registrados suben archivos; cualquiera (anonimo incluido) los ve con el link
* Solo se aceptan imagenes JPEG, PNG, WebP, GIF y AVIF (SVG no, porque puede contener scripts), de hasta 5 MB
* Cada archivo tiene un link publico permanente (no caduca) que se puede compartir
* La subida solo funciona con conexion (no hay cola offline)
* Un usuario solo puede manejar sus propios archivos; un admin tambien los de otros al editar o borrar sus articulos (lo que sube queda a nombre del dueño del articulo)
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

### Template
Estructura de un tipo de articulo. Lo crea el admin.

| Campo | Descripcion |
|---|---|
| Nombre | Obligatorio |
| Descripcion | Opcional; se muestra al elegirlo |
| Liquid | Estructura de la pagina |
| Campos | Lista ordenada de los datos que completa el usuario |
| Activo | Solo los activos se ofrecen al crear un articulo |

Cada campo tiene: clave (nombre en el Liquid: minusculas, numeros y `_`), etiqueta, tipo (texto o imagen), si es obligatorio y, si es texto, si es de varias lineas y un ejemplo.

* Excepcion: no pertenece a un usuario; solo los admins los crean, modifican y borran, y los usuarios con sesion ven solo los activos
* **Modificar, desactivar o borrar un template no cambia los articulos ya creados**

### Articulo
Pagina publica creada desde un template, con sus propios datos.

| Campo | Descripcion |
|---|---|
| Titulo | Obligatorio |
| Expiracion | Fecha y hora; vacia = no expira |
| Etiquetas | Lista en MAYUSCULAS, sin vacias ni duplicados (por defecto vacia) |
| Template | Aquel con el que se creo; no cambia. El articulo guarda una copia de su nombre (tipo de articulo, visible sin poder editarlo al editar), de su Liquid y de sus campos |
| Datos | Un texto por campo de texto y una imagen por campo de imagen |

* Un articulo tiene como maximo una imagen por campo, y cada imagen pertenece a un solo articulo
* Solo se pueden vincular archivos del dueño del articulo
* Un admin puede editar y borrar articulos ajenos (no crearlos a nombre de otro); el articulo sigue siendo de su dueño
* Expirado = su expiracion ya paso: no aparece en las listas publicas ni en `/articles/<id>`; en la gestion del dueño se muestra marcado hasta que la [Limpieza](#limpieza) lo borra
* **Requisito obligatorio:** al eliminar un articulo se eliminan definitivamente todas sus imagenes. Aplica al boton "Borrar" y a la [Limpieza](#limpieza) de expirados
