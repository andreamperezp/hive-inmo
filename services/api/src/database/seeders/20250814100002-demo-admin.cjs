'use strict';

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si el admin ya existe
    const existingAdmin = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE id = \'550e8400-e29b-41d4-a716-446655440000\';',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingAdmin.length > 0) {
      console.log('⚠️  El usuario admin ya existe en el sistema, omitiendo creación');
      return;
    }

    // Obtener rol de super_admin
    const roles = await queryInterface.sequelize.query(
      'SELECT id, key FROM roles WHERE key = \'super_admin\';',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const adminRole = roles.find(r => r.key === 'super_admin');

    if (!adminRole) {
      console.log('⚠️  Rol super_admin no encontrado, omitiendo creación de admin');
      return;
    }

    // Verificar que el plan full existe (corresponde a premium en el usuario)
    const plans = await queryInterface.sequelize.query(
      'SELECT key FROM subscription_plans WHERE key = \'full\';',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (plans.length === 0) {
      console.log('⚠️  Plan full no encontrado, omitiendo creación de admin');
      return;
    }

    const admin = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      email: 'admin@apia.com',
      password_hash: await bcrypt.hash('Password123!', 12),
      first_name: 'Admin',
      last_name: 'Apia',
      phone: '+5491155555555',
      province: 'CABA',
      city: 'Buenos Aires',
      industry: 'Administración',
      bio: 'Administrador del sistema APIA Social Platform',
      avatar_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/00000000-0000-0000-0000-000000000000-avatar-1759776503787.png',
      banner_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/banners/00000000-0000-0000-0000-000000000000-banner-1759776513689.png',
      role_id: adminRole.id,
      plan_actual: 'full',
      plan_payment_date: new Date(),
      email_verified: true,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    };

    await queryInterface.bulkInsert('users', [admin], {});
    console.log('✅ Usuario administrador creado');
  },

  async down(queryInterface, Sequelize) {
    const adminId = '550e8400-e29b-41d4-a716-446655440000';

    // Eliminar referencias del admin
    try {
      await queryInterface.bulkDelete('moderation_actions', {
        admin_id: adminId
      }, {});
    } catch (error) {
      console.log('⚠️  Error limpiando moderation_actions del admin:', error.message);
    }

    try {
      await queryInterface.bulkDelete('refresh_tokens', {
        user_id: adminId
      }, {});
    } catch (error) {
      console.log('⚠️  Error limpiando refresh_tokens del admin:', error.message);
    }

    try {
      await queryInterface.bulkDelete('user_tokens', {
        user_id: adminId
      }, {});
    } catch (error) {
      console.log('⚠️  Error limpiando user_tokens del admin:', error.message);
    }

    // Eliminar admin
    await queryInterface.bulkDelete('users', {
      id: [adminId]
    }, {});
    
    console.log('✅ Usuario administrador eliminado');
  }
};