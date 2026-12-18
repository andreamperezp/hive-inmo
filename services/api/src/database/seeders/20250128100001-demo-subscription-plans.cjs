module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si los planes ya existen
        const existingPlans = await queryInterface.sequelize.query(
            'SELECT id FROM subscription_plans WHERE id IN (\'550e8400-e29b-41d4-a716-446655440099\', \'550e8400-e29b-41d4-a716-446655440100\', \'550e8400-e29b-41d4-a716-446655440102\');',
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingPlans.length > 0) {
            console.log('⚠️  Los planes de suscripción ya existen en el sistema, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('subscription_plans', [
            {
                id: '550e8400-e29b-41d4-a716-446655440099',
                name: 'Gratuito',
                key: 'free',
                price: 0.00,
                previous_price: null,
                currency: 'ARS',
                duration_days: 365,
                priority: 0,
                features: JSON.stringify({
                    maxMessages: 10,
                    basicProfile: true,
                    basicContacts: true,
                    basicEvents: true,
                    basicConsultancy: true,
                    maxAds: 0
                }),
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440100',
                name: 'Socio',
                key: 'basic',
                price: 1200.00,
                previous_price: 1500.00,
                currency: 'ARS',
                duration_days: 30,
                priority: 1,
                features: JSON.stringify({
                    unlimitedMessages: true,
                    fullProfile: true,
                    accessCommunities: true,
                    premiumEvents: true,
                    basicConsultancy: true,
                    maxAds: 3,
                    adDuration: 7
                }),
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440101',
                name: 'Partner',
                key: 'full',
                price: 5200.00,
                previous_price: 6000.00,
                currency: 'ARS',
                duration_days: 30,
                priority: 2,
                features: JSON.stringify({
                    unlimitedMessages: true,
                    fullProfile: true,
                    accessCommunities: true,
                    premiumEvents: true,
                    eventDiscounts: true,
                    bonusConsultancy: true,
                    advancedTools: true,
                    premiumAds: true,
                    networkingReports: true,
                    accessPersonalInfo: true,
                    unlimitedFiles: true,
                    fileVersioning: true,
                    maxAds: -1,
                    adDuration: 90
                }),
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Creados 3 planes de suscripción de demostración');
    },

    async down(queryInterface, Sequelize) {
        // Verificar si hay suscripciones activas
        const activeSubscriptions = await queryInterface.sequelize.query(
            `SELECT COUNT(*) as count FROM user_subscriptions 
             WHERE plan_id IN (
                 '550e8400-e29b-41d4-a716-446655440099',
                 '550e8400-e29b-41d4-a716-446655440100', 
                 '550e8400-e29b-41d4-a716-446655440101'
             ) AND status = 'active';`,
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (parseInt(activeSubscriptions[0].count) > 0) {
            console.log('⚠️  No se pueden eliminar los planes: existen suscripciones activas');
            console.log(`   Suscripciones activas encontradas: ${activeSubscriptions[0].count}`);
            return;
        }

        await queryInterface.bulkDelete('subscription_plans', {
            id: [
                '550e8400-e29b-41d4-a716-446655440099',
                '550e8400-e29b-41d4-a716-446655440100',
                '550e8400-e29b-41d4-a716-446655440101'
            ]
        }, {});
        
        console.log('✅ Planes de suscripción de demostración eliminados');
    }
};
