#!/usr/bin/env node

import { sequelize } from '../src/database/connection.js';

const seedPlans = async () => {
    try {
        console.log('🌱 Checking subscription plans...');
        
        await sequelize.authenticate();
        console.log('✅ Database connected');

        const queryInterface = sequelize.getQueryInterface();

        // Verificar si ya existen planes
        const [planResults] = await sequelize.query(
            "SELECT COUNT(*) as count FROM subscription_plans"
        );
        const planCount = parseInt(planResults[0].count);
        
        if (planCount === 0) {
            console.log('🌱 Seeding subscription plans...');
            const plansSeeder = await import('../src/database/seeders/20250128100001-demo-subscription-plans.cjs');
            await plansSeeder.default.up(queryInterface, sequelize.Sequelize);
            console.log('✅ Subscription plans seeded successfully');
        } else {
            console.log(`ℹ️  Subscription plans already exist (${planCount} plans found).`);
        }
        
    } catch (error) {
        console.error('❌ Error seeding plans:', error.message);
        process.exit(1);
    } finally {
        await sequelize.close();
        process.exit(0);
    }
};

seedPlans();
