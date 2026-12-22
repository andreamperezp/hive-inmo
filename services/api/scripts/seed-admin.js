#!/usr/bin/env node

import { sequelize } from '../src/database/connection.js';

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
            console.log('✅ Admin seeded successfully');
        } else {
            console.log('ℹ️  Admin already exists.');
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