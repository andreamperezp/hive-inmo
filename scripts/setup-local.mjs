#!/usr/bin/env node
// Instala hive en una computadora nueva, para correrlo en local.
// Uso (desde la carpeta del proyecto):  node scripts/setup-local.mjs
//
// Qué hace:
//   1. Instala las dependencias de la API, el chat, la web y el panel.
//   2. Crea los archivos de configuración locales que faltan (.env y .env.local).
//      Nunca pisa uno que ya exista. Las claves que genera son solo para local.
//   3. Crea la base de datos hive_api en PostgreSQL si no existe.
//      (La base del chat se crea sola al abrir el chat.)
//
// Necesita: Node.js 20 o más nuevo y PostgreSQL instalado y prendido.
import { execSync } from 'child_process';
import { existsSync, writeFileSync } from 'fs';
import { randomBytes } from 'crypto';
import { createRequire } from 'module';
import { createInterface } from 'readline/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const ok = (m) => console.log(`✅ ${m}`);
const info = (m) => console.log(`\n▶ ${m}`);

const major = Number(process.versions.node.split('.')[0]);
if (major < 20) {
  console.error(`❌ Tenés Node ${process.versions.node}. Instalá Node 20 o más nuevo (LTS) desde nodejs.org.`);
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();
const ask = async (q) => { process.stdout.write(q); const { value } = await lines.next(); return (value || '').trim(); };
console.log('Instalación local de hive\n');
const dbUser = (await ask('Usuario de PostgreSQL [postgres]: ')) || 'postgres';
const dbPassword = await ask('Contraseña de PostgreSQL (Enter si no tiene, como en Postgres.app): ');
rl.close();

// 1. Dependencias
for (const dir of ['services/api', 'services/chat-notifications', 'apps/front', 'apps/dashboard']) {
  info(`Instalando dependencias de ${dir} (puede tardar unos minutos)…`);
  execSync('npm install --no-audit --no-fund', { cwd: at(dir), stdio: 'inherit', shell: true });
  ok(`${dir} listo`);
}

// 2. Archivos de configuración local
const secret = () => randomBytes(32).toString('hex');
const files = {
  'services/api/.env': `# Configuración local creada por scripts/setup-local.mjs (solo para local)
PORT=3001
NODE_ENV=development
VERSION=1
DB_USER=${dbUser}
DB_PASSWORD=${dbPassword}
DB_NAME=hive_api
DB_HOST=localhost
DB_PORT=5432
DB_SSL=false
CHAT_SECURITY_KEY=${secret()}
SECRET_JWT_KEY=${secret()}
ACCESS_TOKEN_SECRET=${secret()}
REFRESH_TOKEN_SECRET=${secret()}
# Valores de relleno: en local no se mandan mails ni se usa el ingreso con Google.
SENDGRID_API_KEY=SG.local-sin-envio-de-mails
GOOGLE_CLIENT_ID=local.apps.googleusercontent.com
FROM_EMAIL=dev@hive.local
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
# Imágenes guardadas en services/api/uploads (sin S3)
STORAGE_DRIVER=local
`,
  'apps/front/.env.local': `# Configuración local creada por scripts/setup-local.mjs
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
API_PROXY_TARGET=http://localhost:3001
NEXT_PUBLIC_ADMIN_URL=http://localhost:5173
`,
  'apps/dashboard/.env.local': `# Configuración local creada por scripts/setup-local.mjs
VITE_API_URL=http://localhost:3001/api/v1
VITE_APP_URL=http://localhost:3000
`,
};
info('Archivos de configuración local');
for (const [file, content] of Object.entries(files)) {
  if (existsSync(at(file))) {
    console.log(`•  ${file} ya existe: no se toca`);
  } else {
    writeFileSync(at(file), content);
    ok(`${file} creado`);
  }
}

// 3. Base de datos de la API
info('Base de datos');
const require = createRequire(at('services/api/package.json'));
const { Client } = require('pg');
const client = new Client({ user: dbUser, password: dbPassword, host: 'localhost', port: 5432, database: 'postgres' });
try {
  await client.connect();
  const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'hive_api'");
  if (rowCount) {
    console.log('•  La base hive_api ya existe');
  } else {
    await client.query('CREATE DATABASE hive_api');
    ok('Base hive_api creada');
  }
} catch (e) {
  console.error(`❌ No pudimos conectar con PostgreSQL: ${e.message}`);
  console.error('   Revisá que esté prendido y que el usuario y la contraseña sean correctos.');
  console.error('   Si ya existía services/api/.env, corregí ahí DB_USER y DB_PASSWORD.');
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}

console.log(`
🎉 Instalación lista. Siguientes pasos (ver README, sección "Correr en local"):
  1. services/api                 → npm run dev   (la primera vez crea las tablas)
  2. services/chat-notifications  → npm run dev
  3. apps/front                   → npm run dev
  4. apps/dashboard               → npm run dev
  5. Con todo abierto, en otra ventana en services/api:
       npm run seed:local
     (crea el admin del panel y las cuentas de prueba con una conversación)

  Web:   http://localhost:3000   martina@hive.test / Hive2026!
  Panel: http://localhost:5173   admin@hive.test / Password123!
`);
