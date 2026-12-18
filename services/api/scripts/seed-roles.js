#!/usr/bin/env node

import { sequelize } from '../src/database/connection.js';

const seedRoles = async () => {
    try {
        console.log('🌱 Checking roles...');
        
        await sequelize.authenticate();
        console.log('✅ Database connected');

        const queryInterface = sequelize.getQueryInterface();

        // Verificar si ya existen roles
        const [results] = await sequelize.query('SELECT COUNT(*) as count FROM roles');
        const roleCount = parseInt(results[0].count);
        
        if (roleCount === 0) {
            console.log('🌱 Seeding roles...');
            const roleSeeder = await import('../src/database/seeders/20250814100001-demo-roles.cjs');
            await roleSeeder.default.up(queryInterface, sequelize.Sequelize);
            console.log('✅ Roles seeded successfully');
        } else {
            console.log(`ℹ️  Roles already exist (${roleCount} found).`);
        }

        
        
    } catch (error) {
        console.error('❌ Error seeding roles:', error.message);
        process.exit(1);
    } finally {
        await sequelize.close();
        process.exit(0);
    }
};

seedRoles();