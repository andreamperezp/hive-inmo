// Valores por defecto para correr el chat en local sin configurar nada.
// Solo aplican fuera de producción: en producción todas estas variables
// tienen que venir del .env real del servidor.
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Sin NODE_ENV se asume desarrollo (local).
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'development';

if (process.env.NODE_ENV !== 'production') {
  // Reusa los datos de conexión de la API (services/api/.env) si el chat no tiene los suyos.
  const apiEnv = path.join(__dirname, '../../../api/.env');
  if (!process.env.DB_USER && fs.existsSync(apiEnv)) {
    const parsed = require('dotenv').parse(fs.readFileSync(apiEnv));
    for (const k of ['DB_USER', 'DB_PASSWORD', 'DB_HOST', 'DB_PORT', 'DB_SSL']) {
      if (parsed[k] !== undefined && process.env[k] === undefined) process.env[k] = parsed[k];
    }
  }
  const defaults = {
    PORT: '4001',
    DB_NAME: 'hive_chat',
    DB_HOST: 'localhost',
    DB_PORT: '5432',
    // Clave solo para local: tiene que coincidir con la de la web, el panel y la API.
    API_KEY: 'hive-local-chat',
    MAIN_API_URL: 'http://localhost:3001/api/v1',
  };
  for (const [k, v] of Object.entries(defaults)) {
    if (!process.env[k]) process.env[k] = v;
  }
}
