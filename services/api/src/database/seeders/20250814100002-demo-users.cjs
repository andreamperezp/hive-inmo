'use strict';

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los usuarios ya existen
    const existingUsers = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE id IN (\'550e8400-e29b-41d4-a716-446655440001\', \'550e8400-e29b-41d4-a716-446655440002\', \'550e8400-e29b-41d4-a716-446655440003\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Los usuarios ya existen en el sistema, omitiendo creación');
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
        id: '550e8400-e29b-41d4-a716-446655440001',
        email: 'test@persona.com',
        password_hash: await bcrypt.hash('Password123!', 12),
        first_name: 'Persona',
        last_name: 'Test',
        phone: '+5491123456789',
        province: 'Buenos Aires',
        city: 'La Plata',
        industry: 'Tecnología',
        company: 'Tech Solutions SA',
        bio: 'Desarrollador Full Stack con 5 años de experiencia en React y Node.js',
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        role_id: personaRole.id,
        plan_actual: 'free',
        plan_payment_date: new Date(),
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440002',
        email: 'test@empresa.com',
        password_hash: await bcrypt.hash('Password123!', 12),
        first_name: 'Empresa Test',
        phone: '+5491187654321',
        province: 'Córdoba',
        city: 'Córdoba Capital',
        industry: 'Manufactura',
        bio: 'Empresa líder en soluciones industriales innovadoras con más de 20 años de experiencia',
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        role_id: empresaRole.id,
        plan_actual: 'basic',
        plan_payment_date: new Date(),
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440003',
        email: 'test@parque.com',
        password_hash: await bcrypt.hash('Password123!', 12),
        first_name: 'Parque Test',
        phone: '+5491198765432',
        province: 'Santa Fe',
        city: 'Rosario',
        industry: 'Parques Industriales',
        bio: 'Parque industrial moderno con infraestructura de última generación para empresas tecnológicas',
        avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/550e8400-e29b-41d4-a716-446655440004-avatar-1759163355570.png',
        role_id: parqueRole.id,
        plan_actual: 'full',
        plan_payment_date: new Date(),
        email_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('users', users, {});
    console.log('✅ Creados 3 usuarios de demostración');
  },

  async down(queryInterface, Sequelize) {
    const userIds = [
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440002',
      '550e8400-e29b-41d4-a716-446655440003'
    ];

    // Eliminar todas las referencias en orden correcto (CASCADE)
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
          // Para tablas con múltiples columnas de referencia
          const conditions = task.columns.map(col => ({ [col]: { [Op.in]: userIds } }));
          await queryInterface.bulkDelete(task.table, {
            [Op.or]: conditions
          }, {});
        } else {
          // Para tablas con una sola columna de referencia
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
    
    console.log('✅ Usuarios de demostración eliminados');
  }
};