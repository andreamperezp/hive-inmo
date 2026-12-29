# hive — Monorepo (refactor inmobiliario)

Código original de hive, consolidado en un solo repositorio.
La rama `main` parte del código **tal como fue entregado** (commit base).

## Estructura

| Carpeta | Qué es | Stack | Puerto |
|---|---|---|---|
| `apps/front` | Web pública/usuarios | Next.js 15 + React 19 + SCSS | 3000 |
| `apps/dashboard` | Panel super admin | Vite + React 19 + SCSS | 5173 |
| `services/api` | Backend principal (auth, posts, comunidades, pagos MP) | Express + Sequelize + PostgreSQL | 3001 |
| `services/ads` | Anuncios y créditos | Express + Sequelize + PostgreSQL + Socket.io | 3003 |
| `services/chat-notifications` | Chat y notificaciones | Express 5 + Socket.io + SendGrid | 4001 |
| `services/backup` | Backups de BD a S3 | Express + node-cron | 4000 |
| `services/ia` | Vacío (solo README de GitLab) | — | — |

## Servicios externos que usa
- PostgreSQL · AWS S3 (`sa-east-1`) · SendGrid · Google OAuth · MercadoPago

## Entornos
- `main` → producción futura
- `staging` → dominio de prueba del refactor

## Correr en local (computadora nueva)

Se necesita instalar una sola vez:
- **Git**: https://git-scm.com/download/win
- **Node.js 22 LTS**: https://nodejs.org
- **PostgreSQL 16 o más nuevo**: en Windows https://www.postgresql.org/download/windows/ (anotá la contraseña);
  en Mac https://postgresapp.com (usuario `postgres`, sin contraseña)
- En Mac, Git viene con `xcode-select --install`

Después, en una ventana de cmd:

```bash
cd /d C:\dev
git clone -b staging https://github.com/andreamperezp/hive-inmo.git
cd hive-inmo
node scripts/setup-local.mjs
```

El script instala las dependencias, crea los archivos de configuración local
(`.env` / `.env.local`, que no se suben al repo) y la base de datos.

Luego, una ventana por servicio, cada una con `npm run dev`:
`services\api` (primero) · `services\chat-notifications` · `apps\front` · `apps\dashboard`.

Con todo abierto, una sola vez en `services\api`: `npm run seed:local`.

- Web: http://localhost:3000 — `martina@hive.test` / `Hive2026!` (también `lucas@hive.test`)
- Panel: http://localhost:5173 — `admin@hive.test` / `Password123!`
