'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las reacciones de reply ya existen
    const existingReplyReactions = await queryInterface.sequelize.query(
      'SELECT id FROM reply_reactions WHERE id IN (\'ff0e8400-e29b-41d4-a716-446655440001\', \'ff0e8400-e29b-41d4-a716-446655440002\', \'ff0e8400-e29b-41d4-a716-446655440003\', \'ff0e8400-e29b-41d4-a716-446655440004\', \'ff0e8400-e29b-41d4-a716-446655440005\', \'ff0e8400-e29b-41d4-a716-446655440006\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingReplyReactions.length > 0) {
      console.log('⚠️  Las reacciones de reply ya existen en el sistema, omitiendo creación');
      return;
    }

    const replyReactions = [
      // Reacciones en replies
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440001',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440001', // Reply de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa reacciona
        type: 'like',
        created_at: new Date(Date.now() - 1.9 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.9 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440002',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440002', // Reply del Parque
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'love',
        created_at: new Date(Date.now() - 1.7 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.7 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440003',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440003', // Reply de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'love',
        created_at: new Date(Date.now() - 23 * 60 * 60 * 1000), // 23 horas atrás
        updated_at: new Date(Date.now() - 23 * 60 * 60 * 1000)
      },
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440004',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440004', // Reply del Parque
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin reacciona
        type: 'like',
        created_at: new Date(Date.now() - 15 * 60 * 60 * 1000), // 15 horas atrás
        updated_at: new Date(Date.now() - 15 * 60 * 60 * 1000)
      },
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440005',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440005', // Reply del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona reacciona
        type: 'love',
        created_at: new Date(Date.now() - 19 * 60 * 60 * 1000), // 19 horas atrás
        updated_at: new Date(Date.now() - 19 * 60 * 60 * 1000)
      },
      {
        id: 'ff0e8400-e29b-41d4-a716-446655440006',
        reply_id: 'dd0e8400-e29b-41d4-a716-446655440005', // Reply del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa reacciona
        type: 'like',
        created_at: new Date(Date.now() - 18 * 60 * 60 * 1000), // 18 horas atrás
        updated_at: new Date(Date.now() - 18 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('reply_reactions', replyReactions, {});
    console.log('✅ Creadas 6 reacciones de reply de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('reply_reactions', {
      id: [
        'ff0e8400-e29b-41d4-a716-446655440001',
        'ff0e8400-e29b-41d4-a716-446655440002',
        'ff0e8400-e29b-41d4-a716-446655440003',
        'ff0e8400-e29b-41d4-a716-446655440004',
        'ff0e8400-e29b-41d4-a716-446655440005',
        'ff0e8400-e29b-41d4-a716-446655440006'
      ]
    }, {});
    console.log('✅ Reacciones de reply de demostración eliminadas');
  }
};