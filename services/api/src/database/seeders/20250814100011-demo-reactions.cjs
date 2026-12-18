'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las reacciones ya existen
    const existingReactions = await queryInterface.sequelize.query(
      'SELECT id FROM reactions WHERE id IN (\'ee0e8400-e29b-41d4-a716-446655440001\', \'ee0e8400-e29b-41d4-a716-446655440002\', \'ee0e8400-e29b-41d4-a716-446655440003\', \'ee0e8400-e29b-41d4-a716-446655440004\', \'ee0e8400-e29b-41d4-a716-446655440005\', \'ee0e8400-e29b-41d4-a716-446655440006\', \'ee0e8400-e29b-41d4-a716-446655440007\', \'ee0e8400-e29b-41d4-a716-446655440008\', \'ee0e8400-e29b-41d4-a716-446655440009\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingReactions.length > 0) {
      console.log('⚠️  Las reacciones ya existen en el sistema, omitiendo creación');
      return;
    }

    const reactions = [
      // Reacciones en posts
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440001',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa reacciona
        type: 'like',
        created_at: new Date(Date.now() - 2.8 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.8 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440002',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque reacciona
        type: 'love',
        created_at: new Date(Date.now() - 2.7 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.7 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440003',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440002', // Post de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'like',
        created_at: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440004',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440002', // Post de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin reacciona
        type: 'love',
        created_at: new Date(Date.now() - 1.2 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.2 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440005',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440004', // Post del Parque
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'like',
        created_at: new Date(Date.now() - 22 * 60 * 60 * 1000), // 22 horas atrás
        updated_at: new Date(Date.now() - 22 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440006',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440005', // Post del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa reacciona
        type: 'love',
        created_at: new Date(Date.now() - 4.8 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 4.8 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440007',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440005', // Post del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque reacciona
        type: 'like',
        created_at: new Date(Date.now() - 4.7 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 4.7 * 24 * 60 * 60 * 1000)
      },
      // Reacciones en comentarios
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440008',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440001', // Comentario de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'like',
        created_at: new Date(Date.now() - 2.3 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.3 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ee0e8400-e29b-41d4-a716-446655440009',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440003', // Comentario de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque reacciona
        type: 'love',
        created_at: new Date(Date.now() - 1.3 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.3 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('reactions', reactions, {});
    console.log('✅ Creadas 9 reacciones de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('reactions', {
      id: [
        'ee0e8400-e29b-41d4-a716-446655440001',
        'ee0e8400-e29b-41d4-a716-446655440002',
        'ee0e8400-e29b-41d4-a716-446655440003',
        'ee0e8400-e29b-41d4-a716-446655440004',
        'ee0e8400-e29b-41d4-a716-446655440005',
        'ee0e8400-e29b-41d4-a716-446655440006',
        'ee0e8400-e29b-41d4-a716-446655440007',
        'ee0e8400-e29b-41d4-a716-446655440008',
        'ee0e8400-e29b-41d4-a716-446655440009'
      ]
    }, {});
    console.log('✅ Reacciones de demostración eliminadas');
  }
};