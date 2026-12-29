#!/usr/bin/env node

import bcrypt from 'bcrypt';
import { sequelize } from '../src/database/connection.js';

// Uso: npm run seed:admin            -> crea admin@hive.test si no existe
//      npm run seed:admin -- --reset -> además vuelve su contraseña a Password123!
const RESET = process.argv.includes('--reset');

const seedAdmin = async () => {
    try {
        console.log('🌱 Checking admin...');
        
        await sequelize.authenticate();
        console.log('✅ Database connected');

        const queryInterface = sequelize.getQueryInterface();

        // Verificar si ya existe admin
        const [adminResults] = await sequelize.query(
            "SELECT COUNT(*) as count FROM users WHERE email = 'admin@hive.test'"
        );
        const adminCount = parseInt(adminResults[0].count);
        
        if (adminCount === 0) {
            console.log('🌱 Seeding admin...');
            const adminSeeder = await import('../src/database/seeders/20250814100002-demo-admin.cjs');
            await adminSeeder.default.up(queryInterface, sequelize.Sequelize);
            const [[check]] = await sequelize.query("SELECT COUNT(*) as count FROM users WHERE email = 'admin@hive.test'");
            if (parseInt(check.count) === 0) {
                throw new Error('No se creó el admin: faltan los roles o los planes. Corré npm run seed:local');
            }
            console.log('✅ Admin seeded successfully');
        } else if (RESET) {
            const hash = await bcrypt.hash('Password123!', 12);
            await sequelize.query(
                "UPDATE users SET password_hash = :hash, email_verified = true, is_active = true WHERE email = 'admin@hive.test'",
                { replacements: { hash } }
            );
            console.log('✅ Contraseña de admin@hive.test restablecida a Password123!');
        } else {
            console.log('ℹ️  Admin already exists. Si no podés entrar, corré: npm run seed:admin -- --reset');
        }
        
    } catch (error) {
        console.error('❌ Error seeding admin:', error.message);
        process.exit(1);
    } finally {
        await sequelize.close();
        process.exit(0);
    }
};

seedAdmin();