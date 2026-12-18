#!/usr/bin/env node

import { sequelize } from '../src/database/connection.js';

const seedAll = async () => {
    try {
        console.log('🌱 Starting complete seeding process...\n');
        
        await sequelize.authenticate();
        console.log('✅ Database connected\n');

        const queryInterface = sequelize.getQueryInterface();

        // 1. Seed Roles
        console.log('📋 Step 1: Seeding roles...');
        const rolesSeeder = await import('../src/database/seeders/20250814100001-demo-roles.cjs');
        await rolesSeeder.default.up(queryInterface, sequelize.Sequelize);

        // 2. Seed Plans
        console.log('\n💳 Step 2: Seeding subscription plans...');
        const plansSeeder = await import('../src/database/seeders/20250128100001-demo-subscription-plans.cjs');
        await plansSeeder.default.up(queryInterface, sequelize.Sequelize);

        // 3. Seed Admin
        console.log('\n👤 Step 3: Seeding admin user...');
        const adminSeeder = await import('../src/database/seeders/20250814100002-demo-admin.cjs');
        await adminSeeder.default.up(queryInterface, sequelize.Sequelize);

        console.log('\n✅ All essential data seeded successfully!');
        
    } catch (error) {
        console.error('\n❌ Error during seeding:', error.message);
        process.exit(1);
    } finally {
        await sequelize.close();
        process.exit(0);
    }
};

seedAll();
