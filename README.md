# GasControl – Sprint 4: Calidad y Despliegue

## Descripción del proyecto

GasControl es una aplicación web diseñada para optimizar la gestión comercial y operativa de una distribuidora de gas, permitiendo administrar clientes, productos, inventario, ventas, créditos y préstamos de envases desde una plataforma centralizada.

El sistema ha sido desarrollado mediante una metodología ágil, aplicando cuatro sprints de desarrollo incremental.

## Aplicación desplegada

- **Frontend:** https://gas-control-final.vercel.app
- **Backend:** https://gascontrol-final.onrender.com
- **Repositorio:** https://github.com/garayrosasalex-alt/GasControl-Final

## Tecnologías utilizadas

| Tecnología | Función |
|---|---|
| React | Desarrollo de interfaces |
| Vite | Entorno de desarrollo y compilación |
| JavaScript | Lógica de programación |
| React Router | Navegación y rutas protegidas |
| Node.js | Ejecución del backend |
| JSON Server | API REST y almacenamiento JSON |
| JWT | Autenticación de usuarios |
| bcrypt | Protección de contraseñas mediante hash |
| Recharts | Gráficos estadísticos |
| ExcelJS | Exportación de reportes Excel |
| jsPDF | Generación de reportes PDF |
| Git y GitHub | Control de versiones |
| Vercel | Despliegue del frontend |
| Render | Despliegue del backend |

## Funcionalidades principales

- Inicio y cierre de sesión.
- Dashboard con indicadores y gráficos estadísticos.
- Registro, búsqueda, edición y eliminación de clientes.
- Gestión de productos e inventario.
- Registro de ventas al contado y al crédito.
- Descuento automático del stock.
- Control de créditos y registro de abonos.
- Gestión de préstamos y devoluciones de envases.
- Reportes con filtros por fechas.
- Exportación de reportes en Excel y PDF.
- Validación de formularios y manejo de errores.
- Control de acceso mediante roles.
- Diseño adaptable a diferentes tamaños de pantalla.

## Roles de usuario

| Funcionalidad | Administrador | Operador |
|---|---|---|
| Dashboard | Sí | Sí |
| Gestión de clientes | Sí | Sí |
| Gestión de productos | Sí | Solo consulta |
| Registro de ventas | Sí | Sí |
| Créditos y abonos | Sí | Sí |
| Gestión de envases | Sí | Sí |
| Módulo de reportes | Sí | No |
| Exportación de reportes | Sí | No |

Las credenciales de acceso se configuran mediante variables de entorno y no se publican en el repositorio.

## Instalación y ejecución local

### Requisitos

- Node.js 22.12 o superior de una versión compatible con Vite 8.
- npm.
- Git.

### Instalación de dependencias

```bash
npm ci
```

### Configuración del backend

Crear un archivo `.env.server` en la carpeta principal del proyecto con las siguientes variables:

```env
PORT=3001
JWT_SECRET=
ADMIN_PASSWORD=
OPERADOR_PASSWORD=
```

La clave JWT debe ser aleatoria y tener como mínimo 32 caracteres. Las contraseñas deben ser diferentes, tener como mínimo 12 caracteres y no superar los 72 bytes.

Inicializar la base de datos:

```bash
npm run init-db
```

### Ejecutar el proyecto

```bash
npm start
```

También es posible ejecutar ambos servicios por separado.

Backend:

```bash
npm run api
```

Frontend:

```bash
npm run dev
```

Direcciones locales:

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### Compilación para producción

```bash
npm run build
```

## Estructura del proyecto

```text
GasControl-Final/
├── server/
│   ├── auth.cjs
│   ├── index.cjs
│   ├── init-db.cjs
│   └── hash-passwords.cjs
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── db.example.json
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── vercel.json
└── vite.config.js
```

## Arquitectura del sistema

El sistema utiliza una arquitectura cliente-servidor.

```text
Usuario
   |
Frontend React - Vercel
   |
API REST - HTTPS
   |
Backend Node.js - Render
   |
JSON Server - db.json
```

El frontend consume los servicios del backend mediante `fetch()`. El servidor procesa las solicitudes, verifica los permisos, valida las operaciones financieras y administra los registros de la base de datos JSON.

## Desarrollo por sprints

### Sprint 1 – Producto mínimo viable

- Configuración del proyecto React.
- Integración con GitHub.
- Diseño inicial de la aplicación.
- Navegación entre vistas.
- Inicio de sesión y rutas protegidas.
- Primer flujo funcional de registro y consulta de clientes.

### Sprint 2 – Gestión del negocio

- Implementación del CRUD principal.
- Validación de formularios.
- Persistencia mediante JSON Server.
- Consumo de servicios REST mediante fetch().

### Sprint 3 – Integración y optimización

- Integración de los módulos del negocio.
- Gestión de productos, ventas, créditos y envases.
- Dashboard con indicadores y gráficos.
- Mejoras de navegación y experiencia de usuario.
- Manejo de errores.

### Sprint 4 – Calidad y despliegue

- Corrección de errores.
- Refactorización y optimización del código.
- Carga diferida de componentes.
- Implementación de autenticación JWT.
- Protección de contraseñas mediante bcrypt.
- Control de permisos por roles.
- Validación de ventas y abonos desde el servidor.
- Reportes estadísticos y exportación de documentos.
- Configuración de variables de entorno.
- Despliegue del frontend en Vercel.
- Despliegue del backend en Render.
- Pruebas funcionales de la aplicación desplegada.

## Seguridad

GasControl incorpora las siguientes medidas de seguridad:

- Contraseñas almacenadas mediante hash bcrypt.
- Autenticación mediante tokens JWT.
- Protección de rutas y recursos de la API.
- Control de permisos por roles.
- Limitación de intentos de inicio de sesión.
- Restricción de orígenes mediante CORS.
- Exclusión de archivos privados del repositorio.
- Validación de operaciones financieras desde el backend.

Estas medidas refuerzan la seguridad del prototipo académico, pero no sustituyen una auditoría de seguridad para un entorno comercial.

## Limitaciones del alojamiento gratuito

El frontend se encuentra alojado en Vercel y el backend en Render, utilizando sus planes gratuitos.

El servidor de Render puede suspenderse por inactividad y tardar en responder al recibir una nueva solicitud. Asimismo, los datos almacenados en el archivo JSON pueden perderse después de reinicios o nuevos despliegues.

Por este motivo, el sistema está orientado a demostraciones académicas con datos ficticios.

## Estado del proyecto

- Sprint 1: implementado.
- Sprint 2: implementado.
- Sprint 3: implementado.
- Sprint 4: desarrollo técnico y despliegue completados.

## Finalidad académica

Proyecto desarrollado para el curso de JavaScript Avanzado, aplicando conocimientos de desarrollo web, arquitectura cliente-servidor, servicios REST, seguridad, metodologías ágiles y despliegue de aplicaciones.
