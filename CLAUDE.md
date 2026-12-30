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

## Identidad Hive (Manual de Marca, edición 2026)
Fuente oficial: `docs/marca/manual-de-marca-hive-2026.pdf`. Ante cualquier duda de marca, manda el manual.

### Colores
- Tokens en `apps/front/src/styles/_variables.scss`:
  Crema Algodón `#FAF7F2` (fondos) · Carbón Pizarra `#22262A` (texto, botón primario) · Ámbar Miel `#F5A623` (CTA, texto siempre Carbón encima)
  · Oro Profundo `#C47B10` (acentos) · Gris Acero `#6E747A` (íconos, bordes y texto desde 24 px).
- Texto secundario chico (fechas, cargos, metadatos de menos de 24 px): `$hive-acero-texto` `#62676D` (5.3:1 sobre crema, AA en todos los fondos).
  No es un color de marca nuevo: es la variante del Acero para texto chico. Nunca usar `#6E747A` como color de texto chico.
- Proporción: 60% Crema, 25% Carbón, 10% Ámbar, 3% Oro, 2% Acero.
- Contraste: Carbón/Crema 14.2:1 · Carbón sobre Ámbar 7.5:1 · Acero sobre Crema 4.4:1 (solo AA texto grande) · Ámbar como texto sobre fondo claro: **prohibido**.
- Los nombres viejos (`$blue-*`, `$white-*`, `$dark-blue`, `$font-roboto`…) son **alias** que apuntan a los tokens Hive.
  Al tocar un componente, migrar a `$hive-*`.
- Prohibido: azules, verdes musgo, marrones o colores ajenos; hexágonos literales; siluetas de abejas.

### Logo
- Imagotipo vertical (portadas, splash), horizontal (headers web, firmas) e isotipo (favicon, avatar).
- Isotipo: 4 bandas redondeadas, 2 Ámbar arriba y 2 Carbón abajo. La base es cerrada: nunca puerta, arco ni apertura. No alterar el orden de las capas.
- Margen de seguridad: 2X en imagotipos, 1X en el isotipo (X = alto de una banda).
- Tamaño mínimo digital: vertical 96 px · horizontal 120 px · isotipo 24 × 24 px.
- Prohibido: cambiar la tipografía del lettering, escribirlo en mayúsculas, deformar, contornos, sombras o biseles.
- Archivos en `apps/front/public/images/brand/`: `hive-vertical`, `hive-horiz` e `hive-iso`, cada uno a color (`.svg`), negativo para fondo carbón (`-negativo`),
  monocromático carbón (`-mono`) y monocromático crema (`-mono-negativo`). PNG del vertical y del horizontal para PDFs.

### Tipografía
| Uso | Familia | Peso | Web | Interlineado | Tracking |
|---|---|---|---|---|---|
| Titulares H1 | Plus Jakarta Sans (`$font-titulos`) | 700 | 36–48 px | 115% | -0.02em |
| Subtítulos H2/H3 | Plus Jakarta Sans | 600 | 20–28 px | 125% | -0.01em |
| Cuerpo | Inter (`$font-texto`) | 400 | 15–16 px | 150% | 0 |
| UI, botones, tags | Inter | 500 | 13–14 px | 120% | +0.02em |
| Datos, métricas | JetBrains Mono (`$font-datos`) | 500 | 12–13 px | 130% | +0.04em |

### Interfaz
- Tarjetas: fondo Crema, radio 14 px, título en Plus Jakarta Sans Bold; isotipo arriba a la derecha desde 24 px cuando aplique.
- Botones: primario Crema sobre Carbón (`default`), destacado Carbón sobre Ámbar (`variant="accent"`), `outline-light` como secundario sobre fondo carbón. Texto Inter Medium 13–14 px.
- Radio de tarjetas, botones e inputs: 14 px.
- Íconos: lineales (outline), sin rellenos; grilla 24 × 24, trazo 1.75 px, extremos redondeados; Carbón (Crema en modo oscuro).
- Movimiento: `$ease-hive` = cubic-bezier(0.22, 1, 0.36, 1). Splash del isotipo: 1150 ms, una vez; carga en loop: 1400 ms.
- Insignia de cuenta verificada: sello ámbar con tilde carbón (`components/ui/VerifiedBadge`). Usar siempre ese componente.
- Gráficos de marca: bandas redondeadas (estiradas al corte, en baja saturación como fondo, o como máscara de fotos).
- Tarjetas con números o resúmenes (widgets): siempre son un acceso directo clicable a la lista filtrada u ordenada que resumen.

### Tono de voz
- Directo y sin humo, arquitectónico y sobrio, cercano entre pares. Voseo ("Ingresá").
- Así sí: "Recibido. Ya revisamos tu cuenta y quedó habilitada; cualquier ajuste, avisanos."
- Así no: signos de exclamación vendedores, promesas vacías, "¡Estimado usuario!".
- Títulos con mayúscula inicial y el resto en minúscula ("Nuevo anuncio"), nada de MAYÚSCULAS gritadas.
- Frase de marca: "La red donde el sector inmobiliario trabaja en serio."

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
