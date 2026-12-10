# Bicicletería S.A. — Documentación técnica del proyecto

## 1. Descripción general

Bicicletería S.A. es un sistema web desarrollado para administrar una bicicletería y su taller de mantenimiento y reparación, ubicado en Soacha, Cundinamarca.

El sistema permite gestionar:

- Usuarios y roles.
- Clientes y empleados.
- Productos y categorías.
- Inventario..
- Proveedores y suministros.
- Ventas.
- Pedidos de productos.
- Órdenes de servicio del taller.
- Paneles administrativos y de empleados.

El proyecto está dividido en dos partes:

- **Frontend:** interfaz gráfica con la que interactúan los usuarios.
- **Backend:** API que procesa las solicitudes, valida los datos, controla los permisos y se comunica con la base de datos.

**Modalidad de compra:** los clientes pueden seleccionar productos y registrar pedidos desde la página. El pago se realiza presencialmente cuando recogen los productos en el establecimiento. No se implementan pagos en línea.

---

## 2. Tecnologías utilizadas

### Frontend

| Tecnología | Función |
|---|---|
| React 19 | Construcción de la interfaz mediante componentes. |
| Vite | Servidor de desarrollo y compilación del proyecto. |
| React Router DOM 7 | Navegación entre páginas y paneles. |
| Bootstrap 5 | Estilos y componentes visuales. |
| Bootstrap Icons | Iconos de la interfaz. |
| SweetAlert2 | Alertas y ventanas de confirmación. |
| react-data-table-component | Creación de tablas de datos. |
| JavaScript | Lenguaje utilizado para desarrollar la lógica. |

### Backend

| Tecnología | Función |
|---|---|
| Node.js | Entorno para ejecutar JavaScript en el servidor. |
| Express 5 | Framework para crear la API y sus rutas. |
| MariaDB | Sistema de gestión de la base de datos. |
| mysql2 | Conexión y ejecución de consultas SQL. |
| JWT (jsonwebtoken) | Generación y validación de tokens de autenticación. |
| Argon2 | Protección de contraseñas mediante hashes. |
| Zod 4 | Validación de los datos recibidos por la API. |
| dotenv | Lectura de variables de entorno. |
| cors | Control de solicitudes entre frontend y backend. |
| helmet | Protección mediante cabeceras HTTP de seguridad. |
| multer | Recepción y carga de imágenes y archivos desde el frontend. |
| express-rate-limit | Limitación de solicitudes para evitar abusos. |
| nodemailer | Envío de correos electrónicos, utilizado en la recuperación de contraseñas. |
| nodemon | Reinicio automático del servidor durante el desarrollo. |

**Importante:** las dependencias de Express, CORS, Helmet, JWT, Argon2, Multer y demás herramientas del backend se instalan dentro de la carpeta `backend`. No es necesario instalarlas en el frontend.

---

## 3. Estructura del proyecto

```text
BicicleteriaReact/
│
├── backend/
│   ├── scripts/
│   │   └── crear-usuario-interno.js
│   │
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   │
│   │   ├── config/
│   │   │   └── db.js
│   │   │
│   │   ├── auth/
│   │   ├── empleados/
│   │   ├── clientes/
│   │   ├── inventario/
│   │   ├── ventas/
│   │   ├── ordenes/
│   │   ├── pedidos/
│   │   ├── catalogo/
│   │   ├── proveedores/
│   │   ├── suministros/
│   │   ├── recuperacion/
│   │   ├── panel-empleado/
│   │   ├── middlewares/
│   │   └── utils/
│   │
│   ├── uploads/
│   ├── package.json
│   └── .env
│
└── Bicicleteria/
    ├── public/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   │
    │   ├── pages/
    │   │   ├── admin/
    │   │   ├── empleado/
    │   │   └── cliente/
    │   │
    │   ├── components/
    │   ├── services/
    │   └── utils/
    │
    ├── package.json
    └── .env
```

### Archivos principales

| Archivo | Función |
|---|---|
| `backend/src/server.js` | Inicia el servidor. |
| `backend/src/app.js` | Configura Express, seguridad, CORS y las rutas de la API. |
| `backend/src/config/db.js` | Configura la conexión con MariaDB. |
| `backend/src/auth/` | Maneja el registro, inicio de sesión y autenticación. |
| `backend/src/middlewares/verificarToken.js` | Verifica los tokens JWT. |
| `backend/src/middlewares/autorizarRoles.js` | Controla los permisos según el rol. |
| `backend/src/inventario/` | Gestiona productos y existencias. |
| `backend/src/pedidos/` | Gestiona los pedidos de los clientes. |
| `backend/src/ordenes/` | Gestiona las órdenes del taller. |
| `backend/src/ventas/` | Registra las ventas. |
| `backend/src/recuperacion/` | Gestiona la recuperación de contraseñas. |
| `Bicicleteria/src/App.jsx` | Controla las rutas y la navegación principal. |
| `Bicicleteria/src/services/api.js` | Centraliza las solicitudes HTTP al backend. |
| `Bicicleteria/src/components/` | Contiene los componentes reutilizables. |
| `Bicicleteria/src/pages/` | Contiene las páginas de cada tipo de usuario. |

---

## 4. Usuarios y roles disponibles

El sistema cuenta con tres roles principales:

| Rol | Panel | Funciones |
|---|---|---|
| Administrador | `/admin` | Administración general del sistema, empleados, clientes, inventario, ventas, proveedores, suministros, pedidos y órdenes del taller. |
| Empleado | `/empleado` | Gestión de actividades del taller, inventario y ventas, según sus permisos. |
| Cliente | `/cliente` | Catálogo, carrito, pedidos, servicios del taller y perfil personal. |

### Cuentas de prueba

La contraseña temporal indicada para las cuentas de prueba es:

**Contraseña: `12345678`**

| Usuario | Correo | Contraseña |
|---|---|---|
| Administrador | Completar con el correo registrado en MariaDB. | `12345678` |
| Empleado | Completar con el correo registrado en MariaDB. | `12345678` |
| Cliente | Completar con el correo registrado en MariaDB. | `12345678` |

Para consultar los usuarios registrados:

```sql
USE bicicleteria_sa;

SELECT
    u.id_usuario,
    u.nombre,
    u.correo,
    r.nombre AS rol,
    u.activo
FROM usuario u
INNER JOIN rol r ON r.id_rol = u.id_rol
ORDER BY r.nombre, u.nombre;
```

Para consultar los cargos de los empleados:

```sql
SELECT
    e.id_empleado,
    u.nombre,
    u.correo,
    c.nombre AS cargo,
    e.activo
FROM empleado e
INNER JOIN usuario u ON u.id_usuario = e.id_usuario
INNER JOIN cargo c ON c.id_cargo = e.id_cargo;
```

### Cargos de empleados

Se contemplan cargos como:

- Auxiliar.
- Mecánico.

El cargo determina qué funcionalidades puede utilizar el empleado. Por ejemplo, el Auxiliar puede gestionar pedidos de clientes, mientras que el Mecánico se concentra en las órdenes del taller.

**Seguridad:** las contraseñas de prueba deben cambiarse antes de publicar el sistema. Argon2 almacena hashes de las contraseñas, no las contraseñas originales.

---

## 5. Base de datos

**Nombre de la base de datos: `bicicleteria_sa`**

Entre las tablas principales se encuentran:

| Tabla | Función |
|---|---|
| `usuario` | Información personal, correo, contraseña cifrada y rol. |
| `rol` | Roles disponibles en el sistema. |
| `cliente` | Información adicional del cliente. |
| `empleado` | Información laboral de los empleados. |
| `cargo` | Cargos del personal. |
| `producto` | Productos, precios, imágenes y existencias. |
| `categoria` | Categorías de los productos. |
| `proveedor` | Información de los proveedores. |
| `venta` | Registro de las ventas. |
| `detalle_venta` | Productos incluidos en cada venta. |
| `pedido` | Pedidos realizados por los clientes. |
| `detalle_pedido` | Productos y cantidades de cada pedido. |
| `orden_servicio` | Órdenes de reparación y mantenimiento. |
| `recuperacion_password` | Tokens de recuperación de contraseñas. |

### Reglas importantes

- Los productos deben pertenecer a una categoría existente.
- Los precios deben ser mayores que cero.
- No se deben permitir ventas que superen el inventario disponible.
- Los clientes solo pueden consultar sus propios pedidos.
- Los pedidos se registran sin generar una venta inmediatamente.
- El pago se realiza presencialmente al recoger los productos.
- Las contraseñas se almacenan mediante Argon2.
- Las operaciones importantes deben utilizar transacciones SQL.

**Precaución:** no ejecutar archivos SQL antiguos que eliminen y vuelvan a crear la base de datos. La base de trabajo actual es `bicicleteria_sa`; antes de cualquier modificación se debe realizar una copia de seguridad.

---

## 6. Configuración del proyecto

### Requisitos

- Node.js.
- npm.
- MariaDB o MySQL.
- Git.
- Navegador web moderno.

### Instalación de dependencias

Abrir una terminal para cada parte del proyecto.

**Backend:**

```bash
cd ~/Proyectos/BicicleteriaReact/backend
npm install
```

**Frontend:**

```bash
cd ~/Proyectos/BicicleteriaReact/Bicicleteria
npm install
```

### Variables de entorno del backend

Archivo: `backend/.env`

```env
PORT=3000

DB_HOST=localhost
DB_USER=TU_USUARIO
DB_PASSWORD=TU_CONTRASEÑA_MARIADB
DB_NAME=bicicleteria_sa
DB_PORT=3306

FRONTEND_URL=http://localhost:5173

JWT_SECRET=CAMBIAR_POR_UN_SECRETO_ALEATORIO_LARGO
JWT_EXPIRES_IN=1d

SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

Las variables SMTP son necesarias para enviar los correos de recuperación de contraseña.

### Variables de entorno del frontend

Archivo: `Bicicleteria/.env`

```env
VITE_API_URL=http://localhost:3000/api
```

---

## 7. Cómo iniciar el proyecto

### Iniciar el backend

```bash
cd ~/Proyectos/BicicleteriaReact/backend
npm run dev
```

El servidor debe iniciar en:

```text
http://localhost:3000
```

### Iniciar el frontend

En otra terminal:

```bash
cd ~/Proyectos/BicicleteriaReact/Bicicleteria
npm run dev
```

Vite normalmente muestra:

```text
http://localhost:5173
```

Abrir esa dirección en el navegador.

### Comprobar la conexión

La API puede probarse desde:

```text
http://localhost:3000/api
```

Y la conexión con la base de datos desde:

```text
http://localhost:3000/api/test-db
```

La respuesta debe confirmar que el servidor se comunica correctamente con MariaDB.

---

## 8. Funcionamiento de la autenticación

El proceso de inicio de sesión funciona de la siguiente manera:

1. El usuario ingresa su correo y contraseña.
2. El frontend envía los datos al backend.
3. Zod valida la información recibida.
4. El backend consulta el usuario en MariaDB.
5. Argon2 comprueba la contraseña.
6. Si los datos son correctos, se genera un token JWT.
7. El frontend conserva el token en `sessionStorage`.
8. Las solicitudes protegidas envían el token mediante la cabecera `Authorization`.

### ¿Qué es JWT?

JWT significa JSON Web Token.

Es un mecanismo que permite identificar una sesión de usuario mediante un token firmado por el servidor.

Permite:

- Identificar al usuario.
- Reconocer su rol.
- Proteger rutas.
- Evitar enviar el correo y la contraseña en cada solicitud.

El token no cifra automáticamente su contenido. Por eso no se deben almacenar contraseñas ni información secreta dentro de él.

---

## 9. Funcionamiento de las imágenes

Para agregar imágenes a los productos se utiliza **Multer** en el backend.

El funcionamiento es:

1. El usuario selecciona una imagen desde el formulario del frontend.
2. El frontend envía el archivo mediante `FormData`.
3. Multer recibe el archivo en el backend.
4. El archivo se almacena en `backend/uploads/`.
5. MariaDB guarda la ruta de la imagen en el campo `producto.imagen`.
6. Express permite acceder al archivo mediante la ruta estática `/uploads`.

Las imágenes no se guardan directamente dentro de MariaDB, sino que se almacenan como archivos en el servidor.

---

## 10. Módulos del sistema

### Administrador

- Resumen general.
- Gestión de empleados.
- Gestión de clientes.
- Gestión de inventario.
- Gestión de productos.
- Gestión de proveedores.
- Gestión de suministros.
- Consulta de ventas.
- Gestión de pedidos.
- Gestión de órdenes del taller.

### Empleado

- Resumen de actividades.
- Gestión de órdenes del taller.
- Consulta y gestión autorizada del inventario.
- Registro de ventas.
- Gestión de pedidos de clientes según el cargo.

### Cliente

- Registro e inicio de sesión.
- Consulta del catálogo.
- Carrito de compras.
- Registro de pedidos.
- Consulta de pedidos anteriores.
- Cancelación de pedidos pendientes.
- Solicitud de servicios del taller.
- Consulta de perfil.

---

## 11. Códigos HTTP utilizados

| Código | Significado | Ejemplo |
|---|---|---|
| 200 | OK | Consulta o actualización exitosa. |
| 201 | Created | Registro de un nuevo recurso. |
| 400 | Bad Request | Datos incorrectos. |
| 401 | Unauthorized | Token ausente o inválido. |
| 403 | Forbidden | El usuario no tiene permisos. |
| 404 | Not Found | Recurso no encontrado. |
| 409 | Conflict | Conflicto de stock o registro duplicado. |
| 500 | Internal Server Error | Error interno del servidor. |

---

## 12. Rutas principales de la API

| Ruta | Función |
|---|---|
| `/api/auth` | Registro e inicio de sesión. |
| `/api/empleados` | Gestión de empleados. |
| `/api/clientes` | Gestión de clientes. |
| `/api/inventario` | Productos e inventario. |
| `/api/ventas` | Registro de ventas. |
| `/api/ordenes` | Órdenes del taller. |
| `/api/pedidos` | Pedidos de clientes. |
| `/api/catalogo` | Catálogo de productos. |
| `/api/proveedores` | Proveedores. |
| `/api/suministros` | Suministros. |
| `/api/panel-empleado` | Información del empleado. |
| `/api/recuperacion` | Recuperación de contraseña. |

---

## 13. Estado actual y aspectos pendientes

El proyecto ya cuenta con una estructura de frontend y backend, autenticación, conexión con MariaDB y módulos de administración, inventario, pedidos y taller.

Sin embargo, se deben completar o verificar los siguientes puntos.

### Prioridad alta: funcionamiento

1. Completar la entrega de pedidos: registrar el método de pago, crear la venta asociada y descontar el inventario al entregar el producto.
2. Probar todos los módulos con cada rol.
3. Verificar que los permisos de Auxiliar y Mecánico sean correctos.
4. Probar las operaciones de inventario y las validaciones de stock.
5. Verificar el flujo completo de las órdenes del taller.
6. Probar la recuperación de contraseña con un correo real.
7. Realizar pruebas de seguridad y validación de datos.
8. Documentar copias de seguridad y restauración de la base de datos.

### Prioridad media: presencia comercial

Agregar información oficial del negocio:

- Dirección del establecimiento.
- Horarios de atención.
- Teléfono de contacto.
- Correo electrónico.
- Enlace de WhatsApp Business.
- Fotografías del establecimiento.
- Información sobre servicios y mantenimiento.

### Redes sociales

Crear o vincular las cuentas oficiales del negocio:

- Instagram.
- Facebook.
- TikTok.
- WhatsApp Business.
- Google Business Profile.

Los enlaces deben agregarse al pie de página y a la sección de contacto de la página web.

También se recomienda:

- Botón directo de WhatsApp.
- Iconos de redes sociales.
- Fotografías de productos y servicios.
- Publicaciones de promociones.
- Información de horarios y ubicación.

Las redes sociales no son necesarias para que el sistema funcione técnicamente, pero sí ayudan a fortalecer la presencia comercial de la bicicletería.

### Publicación en internet

Para que el sistema pueda utilizarse desde otros dispositivos fuera de la red local, será necesario:

1. Contratar un servicio de alojamiento para el frontend.
2. Desplegar el backend Node.js.
3. Configurar una base de datos MariaDB/MySQL en un servidor.
4. Comprar o configurar un dominio.
5. Activar HTTPS.
6. Configurar las variables de entorno de producción.
7. Configurar almacenamiento persistente para las imágenes.
8. Configurar copias de seguridad automáticas.
9. Ajustar CORS para permitir únicamente el dominio autorizado.

---

## 14. Comprobaciones antes de entregar

- [ ] El servidor MariaDB inicia correctamente.
- [ ] La base de datos activa es `bicicleteria_sa`.
- [ ] El backend conecta correctamente con MariaDB.
- [ ] El frontend se conecta con la API.
- [ ] El inicio de sesión funciona para cada rol.
- [ ] Los permisos están correctamente configurados.
- [ ] Se pueden registrar y actualizar productos.
- [ ] Las imágenes se cargan y visualizan correctamente.
- [ ] El inventario actualiza las existencias correctamente.
- [ ] Los clientes pueden crear y consultar sus pedidos.
- [ ] Los empleados autorizados pueden gestionar pedidos.
- [ ] Las órdenes del taller funcionan correctamente.
- [ ] Las ventas quedan registradas en la base de datos.
- [ ] La recuperación de contraseña funciona.
- [ ] El frontend compila sin errores.
- [ ] No existen errores importantes en la consola del navegador ni en el backend.

### Comprobar compilación del frontend

```bash
cd ~/Proyectos/BicicleteriaReact/Bicicleteria
npm run build
```

### Comprobar sintaxis del backend

```bash
cd ~/Proyectos/BicicleteriaReact/backend

node --check src/server.js
node --check src/app.js
```

---

## 15. Información que debe actualizarse

Antes de presentar o publicar el proyecto, completar:

- Correos reales de las cuentas de prueba.
- Confirmación de las contraseñas temporales.
- Dirección y horarios del establecimiento.
- Número de contacto.
- Correo comercial.
- Enlaces oficiales de redes sociales.
- Dominio del sistema cuando se publique.
- Confirmación de que el flujo de entrega y pago de pedidos está terminado.

**Recomendación:** no guardar contraseñas reales, secretos JWT ni credenciales de correo dentro de este documento o en el repositorio público de GitHub. Mantener las credenciales en archivos `.env` excluidos del control de versiones.

---

**Fin de la documentación del proyecto Bicicletería S.A.**
