'use strict';

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las suscripciones ya existen
    const existingSubscriptions = await queryInterface.sequelize.query(
      'SELECT id FROM user_subscriptions WHERE id IN (\'550e8400-e29b-41d4-a716-446655440201\', \'550e8400-e29b-41d4-a716-446655440202\', \'550e8400-e29b-41d4-a716-446655440203\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingSubscriptions.length > 0) {
      console.log('⚠️  Las suscripciones ya existen, omitiendo creación');
      return;
    }

    // Obtener planes
    const plans = await queryInterface.sequelize.query(
      'SELECT id, key FROM subscription_plans WHERE key IN (\'free\', \'basic\', \'full\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (plans.length === 0) {
      console.log('⚠️  No se encontraron planes, ejecuta primero el seeder de planes');
      return;
    }

    const freePlan = plans.find(p => p.key === 'free');
    const basicPlan = plans.find(p => p.key === 'basic');
    const fullPlan = plans.find(p => p.key === 'full');

    const now = new Date();
    const oneYearFromNow = new Date(now);
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

    const oneDayFromNow = new Date(now);
    oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);

    const twoDaysFromNow = new Date(now);
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

    const threeDaysFromNow = new Date(now);
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const subscriptions = [
      {
        id: '550e8400-e29b-41d4-a716-446655440201',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // test@persona.com
        plan_id: freePlan.id,
        status: 'active',
        start_date: now,
        end_date: oneYearFromNow,
        auto_renew: true,
        created_at: now,
        updated_at: now
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440202',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // test@empresa.com
        plan_id: basicPlan.id,
        status: 'active',
        start_date: now,
        end_date: twoDaysFromNow,
        auto_renew: true,
        created_at: now,
        updated_at: now
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440203',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // test@parque.com
        plan_id: fullPlan.id,
        status: 'active',
        start_date: now,
        end_date: threeDaysFromNow,
        auto_renew: true,
        created_at: now,
        updated_at: now
      }
    ];

    await queryInterface.bulkInsert('user_subscriptions', subscriptions, {});
    console.log('✅ Creadas 3 suscripciones para usuarios de demostración (vencen en 1, 2 y 3 días)');
  },

  async down(queryInterface, Sequelize) {
    const subscriptionIds = [
      '550e8400-e29b-41d4-a716-446655440201',
      '550e8400-e29b-41d4-a716-446655440202',
      '550e8400-e29b-41d4-a716-446655440203'
    ];

    // Eliminar pagos relacionados primero
    try {
      await queryInterface.bulkDelete('payments', {
        reference_id: subscriptionIds
      }, {});
      console.log('✅ Pagos relacionados eliminados');
    } catch (error) {
      console.log('⚠️  Error eliminando pagos:', error.message);
    }

    // Eliminar suscripciones
    await queryInterface.bulkDelete('user_subscriptions', {
      id: subscriptionIds
    }, {});
    
    console.log('✅ Suscripciones de demostración eliminadas');
  }
};