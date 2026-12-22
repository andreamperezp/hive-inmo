# Hive — contexto del proyecto

Red social B2B para el sector inmobiliario. Se está refactorizando un código heredado
(red para parques industriales) hacia la marca **Hive**. No debe quedar ninguna referencia a la marca anterior:
ni nombre, ni logo, ni colores, ni textos. Todo el trabajo y la comunicación son en español.

## Ramas
- `main`: código original entregado (no tocar).
- `staging`: refactor Hive. Todo cambio va aquí.

## Estructura
- `apps/front` — web de usuarios (Next.js 15, SCSS modules). Se corre con `npm run dev` → http://localhost:3000
- `apps/dashboard` — panel super admin (Vite + React)
- `services/api`, `services/ads`, `services/chat-notifications`, `services/backup` — backends Express + Sequelize + PostgreSQL
- `services/ia` — vacío

## Identidad Hive (Manual v2.2) — ya aplicada en el front
- Tokens en `apps/front/src/styles/_variables.scss`:
  Crema `#FAF7F2` (fondos) · Carbón `#22262A` (texto, botón primario) · Ámbar `#F5A623` (CTA, texto siempre Carbón encima)
  · Oro `#C47B10` (acentos, subtítulos) · Acero `#6E747A` (solo metadatos).
- Los nombres viejos (`$blue-*`, `$white-*`, `$dark-blue`, `$font-roboto`…) son **alias** que apuntan a los tokens Hive.
  Al tocar un componente, migrar a `$hive-*`.
- Prohibido: texto ámbar sobre blanco, azules/verdes/marrones ajenos, hexágonos o abejas literales.
  - Única excepción (decisión del CEO, etapa 2): la insignia de cuenta verificada es una abeja ámbar y carbón (`components/ui/VerifiedBadge`). No usar la abeja en ningún otro lugar ni "corregir" esta insignia.
- Tipografías (app/layout.js): Plus Jakarta Sans (títulos, `$font-titulos`), Inter (texto/UI, `$font-texto`), JetBrains Mono (datos, `$font-datos`).
- Radio de tarjetas/botones/inputs: 14px. Easing: `$ease-hive`.
- Logos en `apps/front/public/images/brand/` (horizontal, isotipo, versiones negativas para fondo oscuro, PNG para PDFs).
- Botones: `variant="accent"` (ámbar, CTA principal), `default` (carbón), `outline-light` (secundario sobre fondo carbón).
- Tono de voz: directo y sin humo, sobrio, entre pares. Voseo ("Ingresá"). Títulos en minúscula, nada de MAYÚSCULAS gritadas.

## Correr la web contra un entorno de prueba
- Copiar `apps/front/.env.test.example` como `apps/front/.env.local` y reiniciar `npm run dev`.
- `API_PROXY_TARGET` activa el proxy de `next.config.mjs`: el navegador habla con localhost y Next reenvía al servidor de prueba
  (evita CORS y deja las cookies SameSite=Strict en localhost). No hace falta backend local.
- Las claves de chat y anuncios están en el `.env` del servidor de prueba: no se suben al repo.
- Sin `API_PROXY_TARGET` la web usa `NEXT_PUBLIC_API_URL` directo (backend local en :3001).

## Hecho
- Login, crear cuenta y recuperar contraseña con la marca Hive (capturas en `docs/rediseno/`).

## Pendiente
- Revisar páginas internas (feed, perfil, comunidades, mensajes, planes) con la nueva marca.
- Tipos de cuenta siguen siendo Persona / Empresa / Parque Industrial → definir los inmobiliarios.
- Textos del modelo anterior (industrial) en otras pantallas.
- Dashboard admin sin rediseñar.
- Backend de prueba (base de datos y hosting) sin publicar.
