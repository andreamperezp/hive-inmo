#!/usr/bin/env node
// Crea (o reactiva) un usuario de prueba de Hive, con email verificado.
// Uso:
//   npm run seed:hive-user   → prueba@hive.test   (plan gratuito, con límites)
//   npm run seed:hive-full   → completo@hive.test (plan Partner, sin límites)
//   npm run seed:martina    → martina@hive.test  (plan Partner, sin límites)
// Otro usuario completo:
//   npm run seed:hive-full -- --email=nombre@hive.test --name=Nombre
// Contraseña por defecto: Hive2026! (solo entornos de prueba).
// También se puede cambiar con HIVE_TEST_EMAIL y HIVE_TEST_PASSWORD.
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { sequelize } from '../src/database/connection.js';

const arg = (name) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3).trim() : undefined;
};

const isFull = process.argv.includes('--full');
const plan = isFull ? 'full' : 'free';
const firstName = arg('name') || (isFull ? 'Completo' : 'Prueba');
const email = (arg('email') || process.env.HIVE_TEST_EMAIL || (isFull ? 'completo@hive.test' : 'prueba@hive.test')).toLowerCase();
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
        `UPDATE users SET password_hash = :passwordHash, email_verified = true, is_active = true,
                plan_actual = :plan, plan_payment_date = NOW(), updated_at = NOW()
         WHERE id = :id`,
        { replacements: { passwordHash, plan, id: existing.id } }
      );
      console.log(`✅ Usuario existente actualizado y verificado: ${email} (plan ${plan})`);
    } else {
      await sequelize.query(
        `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, province, city, industry, company, bio,
                            role_id, plan_actual, plan_payment_date, email_verified, is_active, created_at, updated_at)
         VALUES (:id, :email, :passwordHash, :firstName, 'Hive', '+5491100000000', 'Buenos Aires', 'CABA', 'Inmobiliario',
                 'Hive', 'Usuario de prueba del entorno staging de Hive.', :roleId, :plan, NOW(), true, true, NOW(), NOW())`,
        { replacements: { id: randomUUID(), email, passwordHash, firstName, plan, roleId: role.id } }
      );
      console.log(`✅ Usuario creado y verificado: ${email} (plan ${plan})`);
    }
  } catch (error) {
    console.error('❌ No se pudo crear el usuario de prueba:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

run();
