#!/usr/bin/env node
// Crea (o reactiva) el usuario de prueba de Hive, con email verificado.
// Uso: npm run seed:hive-user
// Credenciales por defecto (solo entornos de prueba):
//   HIVE_TEST_EMAIL=prueba@hive.test  HIVE_TEST_PASSWORD=Hive2026!
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { sequelize } from '../src/database/connection.js';

const email = process.env.HIVE_TEST_EMAIL || 'prueba@hive.test';
const password = process.env.HIVE_TEST_PASSWORD || 'Hive2026!';

const run = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.env.HIVE_TEST_PASSWORD) {
      throw new Error('En producción definí HIVE_TEST_PASSWORD explícitamente.');
    }
    await sequelize.authenticate();

    const [[role]] = await sequelize.query("SELECT id FROM roles WHERE key = 'persona' LIMIT 1");
    if (!role) throw new Error("No existe el rol 'persona'. Arrancá el servidor una vez para que se creen los datos base.");

    const passwordHash = await bcrypt.hash(password, 12);
    const [[existing]] = await sequelize.query('SELECT id FROM users WHERE email = :email', { replacements: { email } });

    if (existing) {
      await sequelize.query(
        `UPDATE users SET password_hash = :passwordHash, email_verified = true, is_active = true, updated_at = NOW()
         WHERE id = :id`,
        { replacements: { passwordHash, id: existing.id } }
      );
      console.log(`✅ Usuario existente actualizado y verificado: ${email}`);
    } else {
      await sequelize.query(
        `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, province, city, industry, company, bio,
                            role_id, plan_actual, plan_payment_date, email_verified, is_active, created_at, updated_at)
         VALUES (:id, :email, :passwordHash, 'Prueba', 'Hive', '+5491100000000', 'Buenos Aires', 'CABA', 'Inmobiliario',
                 'Hive', 'Usuario de prueba del entorno staging de Hive.', :roleId, 'free', NOW(), true, true, NOW(), NOW())`,
        { replacements: { id: randomUUID(), email, passwordHash, roleId: role.id } }
      );
      console.log(`✅ Usuario creado y verificado: ${email}`);
    }
  } catch (error) {
    console.error('❌ No se pudo crear el usuario de prueba:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

run();
