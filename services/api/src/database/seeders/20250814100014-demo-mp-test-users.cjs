'use strict';

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los usuarios ya existen
    const existingUsers = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE id IN (\'550e8400-e29b-41d4-a716-446655440010\', \'550e8400-e29b-41d4-a716-446655440011\', \'550e8400-e29b-41d4-a716-446655440012\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Los usuarios de prueba MP ya existen, omitiendo creación');
      return;
    }

    // Obtener roles
    const roles = await queryInterface.sequelize.query(
      'SELECT id, key FROM roles;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const personaRole = roles.find(r => r.key === 'persona');
    const empresaRole = roles.find(r => r.key === 'empresa');
    const parqueRole = roles.find(r => r.key === 'parque_industrial');

    const users = [
      {
        id: '550e8400-e29b-41d4-a716-446655440010',
        email: 'test_user_7856951029923097413@testuser.com',
        password_hash: await bcrypt.hash('6D0A34FD#f3fa#4ae0#', 12),
        first_name: 'Test User',
        last_name: 'MP Persona',
        phone: '+5491123456789',
        province: 'Buenos Aires',
        city: 'CABA',
        industry: 'Tecnología',
        bio: 'Usuario de prueba MercadoPago - Persona',
        role_id: personaRole.id,
        plan_actual: 'free',
        plan_payment_date: new Date(),
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440011',
        email: 'test_user_7419422903140728872@testuser.com',
        password_hash: await bcrypt.hash('31326A6F#e3b9#4537#', 12),
        first_name: 'Test Empresa MP',
        phone: '+5491187654321',
        province: 'Córdoba',
        city: 'Córdoba Capital',
        industry: 'Manufactura',
        bio: 'Usuario de prueba MercadoPago - Empresa',
        role_id: empresaRole.id,
        plan_actual: 'free',
        plan_payment_date: new Date(),
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440012',
        email: 'test_user_882633088628209773@testuser.com',
        password_hash: await bcrypt.hash('NCmvBUaoOw', 12),
        first_name: 'Test Parque MP',
        phone: '+5491198765432',
        province: 'Santa Fe',
        city: 'Rosario',
        industry: 'Parques Industriales',
        bio: 'Usuario de prueba MercadoPago - Parque Industrial',
        role_id: parqueRole.id,
        plan_actual: 'free',
        plan_payment_date: new Date(),
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('users', users, {});
    console.log('✅ Creados 3 usuarios de prueba MercadoPago con plan FREE');
  },

  async down(queryInterface, Sequelize) {
    const userIds = [
      '550e8400-e29b-41d4-a716-446655440010',
      '550e8400-e29b-41d4-a716-446655440011',
      '550e8400-e29b-41d4-a716-446655440012'
    ];

    // Eliminar todas las referencias en orden correcto
    const cleanupTasks = [
      { table: 'reply_reactions', column: 'user_id' },
      { table: 'replies', column: 'user_id' },
      { table: 'reactions', column: 'user_id' },
      { table: 'comments', column: 'user_id' },
      { table: 'shares', column: 'user_id' },
      { table: 'posts', column: 'user_id' },
      { table: 'payments', column: 'user_id' },
      { table: 'ad_payments', column: 'user_id' },
      { table: 'user_subscriptions', column: 'user_id' },
      { table: 'contact_requests', columns: ['sender_id', 'receiver_id'] },
      { table: 'contacts', columns: ['user_id', 'contact_id'] },
      { table: 'refresh_tokens', column: 'user_id' },
      { table: 'user_tokens', column: 'user_id' },
      { table: 'business_profiles', column: 'user_id' }
    ];

    for (const task of cleanupTasks) {
      try {
        if (task.columns) {
          const conditions = task.columns.map(col => ({ [col]: { [Op.in]: userIds } }));
          await queryInterface.bulkDelete(task.table, {
            [Op.or]: conditions
          }, {});
        } else {
          await queryInterface.bulkDelete(task.table, {
            [task.column]: { [Op.in]: userIds }
          }, {});
        }
      } catch (error) {
        console.log(`⚠️  Error limpiando ${task.table}:`, error.message);
      }
    }

    // Finalmente eliminar usuarios
    await queryInterface.bulkDelete('users', {
      id: userIds
    }, {});
    
    console.log('✅ Usuarios de prueba MercadoPago eliminados');
  }
};
