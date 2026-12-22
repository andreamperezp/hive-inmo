/**
 * Saca de una base existente los datos de demostración que todavía dicen APIA.
 * Uso: npm run rebrand:db
 * - admin@apia.com pasa a admin@hive.test (misma contraseña).
 * - Textos de ejemplo con "APIA" pasan a "hive".
 * - Imágenes de ejemplo guardadas en el almacenamiento anterior: avatares y
 *   portadas quedan vacíos (se muestran iniciales) y el resto pasa a una
 *   imagen genérica de hive.
 */
import 'dotenv/config';
import { Sequelize } from 'sequelize';

const db = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
  logging: false,
});

const steps = [
  ["UPDATE users SET email = 'admin@hive.test' WHERE email = 'admin@apia.com' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@hive.test')", 'admin'],
  ["UPDATE users SET last_name = 'hive' WHERE last_name ILIKE 'apia'", 'apellido admin'],
  ["UPDATE users SET bio = regexp_replace(bio, 'APIA( Social Platform)?', 'hive', 'gi') WHERE bio ~* 'apia'", 'bios'],
  ["UPDATE posts SET content = regexp_replace(content, 'APIA( Social Platform)?', 'hive', 'gi') WHERE content ~* 'apia'", 'publicaciones'],
];

const OLD_STORAGE = '%apia-plataform%';
const FRONTEND = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
const GENERIC_IMAGE = `${FRONTEND}/images/email/imagen-generica.png`;

try {
  const [columns] = await db.query(`
    SELECT table_name, column_name, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND data_type IN ('character varying', 'text')
      AND (character_maximum_length IS NULL OR character_maximum_length >= 200)
  `);
  for (const { table_name: t, column_name: c, is_nullable: nullable } of columns) {
    const empty = /avatar|banner/i.test(c) && nullable === 'YES';
    const value = empty ? 'NULL' : `'${GENERIC_IMAGE}'`;
    try {
      const [, meta] = await db.query(
        `UPDATE "${t}" SET "${c}" = ${value} WHERE "${c}" ILIKE '${OLD_STORAGE}'`
      );
      if (meta?.rowCount) console.log(`✔ imágenes ${t}.${c}: ${meta.rowCount} filas`);
    } catch (e) {
      console.log(`- imágenes ${t}.${c}: omitido (${e.message})`);
    }
  }

  for (const [sql, label] of steps) {
    try {
      const [, meta] = await db.query(sql);
      console.log(`✔ ${label}: ${meta?.rowCount ?? 0} filas`);
    } catch (e) {
      console.log(`- ${label}: omitido (${e.message})`);
    }
  }
} finally {
  await db.close();
}
