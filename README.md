# BildyApp API

API REST para la gestión de albaranes (partes de horas o materiales) entre clientes y proveedores.

Desarrollado con **Node.js 22+**, **Express 5**, **Mongoose** y **Zod**.

## Requisitos

- **Node.js** ≥ 22
- **MongoDB** (local o Atlas)
- **npm** ≥ 10

## Instalación

```bash
# Clonar el repositorio
git clone <url-del-repo>
cd bildyapp-api

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus valores reales
```

## Variables de entorno

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `3000` |
| `MONGODB_URI` | URI de MongoDB | `mongodb+srv://...` |
| `JWT_ACCESS_SECRET` | Secreto para access tokens | `mi_secreto` |
| `JWT_REFRESH_SECRET` | Secreto para refresh tokens | `mi_secreto_refresh` |
| `JWT_ACCESS_EXPIRES` | Expiración del access token | `15m` |
| `JWT_REFRESH_EXPIRES` | Expiración del refresh token | `7d` |
| `SMTP_HOST` | Host del servidor SMTP | `smtp.mailtrap.io` |
| `SMTP_PORT` | Puerto SMTP | `2525` |
| `SMTP_USER` | Usuario SMTP | — |
| `SMTP_PASS` | Contraseña SMTP | — |
| `SMTP_FROM` | Remitente de emails | `BildyApp <noreply@bildyapp.com>` |
| `SLACK_WEBHOOK_URL` | Webhook para errores 5XX | `https://hooks.slack.com/...` |

## Ejecución

### Desarrollo local

```bash
npm run dev
```

El servidor arranca en `http://localhost:3000`.

### Con Docker

```bash
docker compose up --build
```

Levanta la API y MongoDB automáticamente.

## Documentación API (Swagger)

Una vez en ejecución, accede a la documentación interactiva en:

```
http://localhost:3000/api-docs
```

## Testing

```bash
# Ejecutar tests
npm test

# Ejecutar tests con cobertura
npm run test:coverage

# Ejecutar tests en modo watch
npm run test:watch
```

Los tests utilizan **Jest**, **Supertest** y **mongodb-memory-server** (base de datos en memoria, no necesita MongoDB externo).

## Estructura del proyecto

```
src/
├── config/         # Configuración (JWT, Swagger)
├── controllers/    # Controladores (lógica de negocio)
├── middleware/      # Auth, validación, errores, upload
├── models/         # Modelos Mongoose (User, Company, Client, Project, DeliveryNote)
├── routes/         # Definición de rutas Express
├── services/       # Servicios (email, PDF, logging, notificaciones)
├── tests/          # Tests de integración
├── utils/          # Utilidades (AppError)
└── validators/     # Esquemas Zod
```

## Endpoints principales

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/health` | Estado del servicio |
| `POST` | `/api/user/register` | Registro |
| `PUT` | `/api/user/validation` | Validar email |
| `POST` | `/api/user/login` | Login |
| `PUT` | `/api/user/register` | Datos personales |
| `PATCH` | `/api/user/company` | Crear/unirse a compañía |
| `PATCH` | `/api/user/logo` | Subir logo |
| `GET` | `/api/user` | Usuario autenticado |
| `POST` | `/api/user/refresh` | Renovar tokens |
| `POST` | `/api/user/logout` | Cerrar sesión |
| `DELETE` | `/api/user` | Eliminar usuario |
| `PUT` | `/api/user/password` | Cambiar contraseña |
| `POST` | `/api/user/invite` | Invitar compañero |
| `GET/POST` | `/api/client` | Listar/crear clientes |
| `GET/PUT/DELETE` | `/api/client/:id` | CRUD cliente |
| `GET` | `/api/client/archived` | Clientes archivados |
| `PATCH` | `/api/client/:id/restore` | Restaurar cliente |
| `GET/POST` | `/api/project` | Listar/crear proyectos |
| `GET/PUT/DELETE` | `/api/project/:id` | CRUD proyecto |
| `GET` | `/api/project/archived` | Proyectos archivados |
| `PATCH` | `/api/project/:id/restore` | Restaurar proyecto |
| `GET/POST` | `/api/deliverynote` | Listar/crear albaranes |
| `GET/DELETE` | `/api/deliverynote/:id` | Obtener/borrar albarán |
| `GET` | `/api/deliverynote/pdf/:id` | Descargar PDF |

## Tecnologías

- **Express 5** — Framework HTTP
- **Mongoose** — ODM para MongoDB
- **Zod** — Validación de datos
- **JWT** — Autenticación (access + refresh tokens)
- **bcryptjs** — Hashing de contraseñas
- **Helmet** — Cabeceras de seguridad
- **express-rate-limit** — Limitación de peticiones
- **express-mongo-sanitize** — Protección NoSQL injection
- **Multer** — Subida de archivos
- **PDFKit** — Generación de PDFs
- **Nodemailer** — Envío de emails
- **Swagger UI** — Documentación API
- **Jest + Supertest** — Testing
- **Docker** — Contenedorización
