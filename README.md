# APIA — Monorepo (refactor inmobiliario)

Código original de APIA Social, consolidado en un solo repositorio.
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
