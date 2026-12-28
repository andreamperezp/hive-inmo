#!/usr/bin/env node
// Antes de "npm run dev": crea la base del chat si no existe y aplica las migraciones.
// No hace nada en producción.
require('../src/database/localEnv');
const { execSync } = require('child_process');
const { Client } = require('pg');

(async () => {
  if (process.env.NODE_ENV === 'production') return;
  const name = process.env.DB_NAME;
  const client = new Client({
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT), database: 'postgres',
  });
  try {
    await client.connect();
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!rowCount) {
      await client.query(`CREATE DATABASE "${name.replace(/"/g, '')}"`);
      console.log(`✅ Base de datos del chat creada: ${name}`);
    }
  } catch (e) {
    console.error('❌ No pudimos preparar la base del chat:', e.message);
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
  try {
    execSync('npx sequelize-cli db:migrate', { stdio: 'inherit' });
  } catch {
    // Si la base ya tenía tablas creadas por el servidor, seguimos igual: al arrancar las completa.
    console.warn('⚠️  Algunas migraciones no se aplicaron (la base ya tenía tablas). El chat arranca igual.');
  }
})();
