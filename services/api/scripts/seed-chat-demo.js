#!/usr/bin/env node
// Deja lista una conversación de prueba entre dos cuentas, para probar Mensajes.
// Uso (con la API y el chat corriendo):  npm run seed:chat-demo
//   - Crea o reactiva martina@hive.test y lucas@hive.test (contraseña Hive2026!).
//   - Las conecta como contactos.
//   - Crea el chat entre las dos y le carga unos mensajes de ejemplo.
// Solo para entornos de prueba.
import { execFileSync } from 'child_process';
import { randomUUID } from 'crypto';
import { sequelize } from '../src/database/connection.js';
import { chatServiceUrl, chatServiceKey } from '../src/app/utils/chatServiceConfig.js';

const USERS = [
  { email: 'martina@hive.test', name: 'Martina' },
  { email: 'lucas@hive.test', name: 'Lucas' },
];

const MESSAGES = [
  [0, '¡Hola Lucas! Vi tu publicación del PH en Palermo. ¿Sigue disponible para compartir?'],
  [1, 'Hola Martina, sí. Lo tengo en exclusiva hasta fin de mes. ¿Tenés algún cliente buscando?'],
  [0, 'Tengo una pareja que busca 3 ambientes con patio, hasta USD 180.000.'],
  [1, 'Entra justo. Te paso la ficha y coordinamos una visita esta semana.'],
  [0, 'Perfecto, ¿te queda bien el jueves a las 17?'],
];

const call = async (path, body, method = 'POST') => {
  const res = await fetch(`${chatServiceUrl()}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chatServiceKey()}` },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} respondió ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return text; }
};

const run = async () => {
  try {
    if (process.env.NODE_ENV === 'production') throw new Error('Este script es solo para entornos de prueba.');

    for (const u of USERS) {
      execFileSync(process.execPath, ['scripts/seed-hive-user.js', '--full', `--email=${u.email}`, `--name=${u.name}`], { stdio: 'inherit' });
    }

    const [rows] = await sequelize.query('SELECT id, email FROM users WHERE email IN (:emails)', {
      replacements: { emails: USERS.map((u) => u.email) },
    });
    const ids = USERS.map((u) => rows.find((r) => r.email === u.email)?.id);
    if (ids.some((id) => !id)) throw new Error('No se encontraron las dos cuentas de prueba.');
    const [a, b] = ids;

    // Contactos
    const [[contact]] = await sequelize.query(
      `SELECT id FROM contacts WHERE (user_id = :a AND contact_id = :b) OR (user_id = :b AND contact_id = :a) LIMIT 1`,
      { replacements: { a, b } }
    );
    if (contact) {
      await sequelize.query('UPDATE contacts SET is_deleted = false, updated_at = NOW() WHERE id = :id', { replacements: { id: contact.id } });
    } else {
      await sequelize.query(
        `INSERT INTO contacts (id, user_id, contact_id, connected_at, is_deleted, created_at, updated_at)
         VALUES (:id, :a, :b, NOW(), false, NOW(), NOW())`,
        { replacements: { id: randomUUID(), a, b } }
      );
    }
    console.log('✅ Martina y Lucas son contactos.');

    // Chat
    await call('/chat/create', { user1: a, user2: b, isWithAdmin: false, isAdminConsultant: false });
    const rooms = await fetch(`${chatServiceUrl()}/chat/get-rooms?userId=${a}&page=1&pageSize=50`, {
      headers: { Authorization: `Bearer ${chatServiceKey()}` },
    }).then((r) => r.json());
    const room = (rooms.rows || []).find((c) => [c.user1, c.user2].includes(b));
    if (!room) throw new Error('No se pudo encontrar el chat recién creado.');

    if (!room.messages || room.messages.length === 0) {
      for (const [who, message] of MESSAGES) {
        await call('/chat/send-message', { chatId: room.id, userId: ids[who], message });
      }
      console.log(`✅ Conversación cargada con ${MESSAGES.length} mensajes.`);
    } else {
      console.log('ℹ️  El chat ya tenía mensajes: no se agregaron más.');
    }

    console.log('\nListo. Entrá con martina@hive.test en una ventana y con lucas@hive.test en otra (incógnito).');
    console.log('Contraseña de las dos: Hive2026!');
  } catch (error) {
    const msg = error.cause?.code === 'ECONNREFUSED'
      ? `No encontramos el chat en ${chatServiceUrl()}. ¿Está abierta la ventana de services\\chat-notifications con npm run dev?`
      : error.message;
    console.error('❌ No se pudo preparar la conversación de prueba:', msg);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

run();
