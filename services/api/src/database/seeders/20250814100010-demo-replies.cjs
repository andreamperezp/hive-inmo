'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los replies ya existen
    const existingReplies = await queryInterface.sequelize.query(
      'SELECT id FROM replies WHERE id IN (\'dd0e8400-e29b-41d4-a716-446655440001\', \'dd0e8400-e29b-41d4-a716-446655440002\', \'dd0e8400-e29b-41d4-a716-446655440003\', \'dd0e8400-e29b-41d4-a716-446655440004\', \'dd0e8400-e29b-41d4-a716-446655440005\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingReplies.length > 0) {
      console.log('⚠️  Los replies ya existen en el sistema, omitiendo creación');
      return;
    }

    const replies = [
      // Replies al comentario de Empresa en post de Persona
      {
        id: 'dd0e8400-e29b-41d4-a716-446655440001',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440001', // Comentario de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona responde
        content: '¡Muchas gracias! Definitivamente voy a revisar las oportunidades. Me encantaría saber más sobre la cultura de trabajo.',
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'dd0e8400-e29b-41d4-a716-446655440002',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440001', // Comentario de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque también responde
        content: 'Innovación Industrial es una excelente empresa. Tenemos varias colaboraciones con ellos en nuestro parque.',
        created_at: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000)
      },
      // Reply al comentario de Persona en post de Empresa
      {
        id: 'dd0e8400-e29b-41d4-a716-446655440003',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440003', // Comentario de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa responde
        content: 'Perfecto Juan Carlos! Trabajamos con microservicios, React y PostgreSQL. Te enviaré más información por mensaje privado.',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      // Reply al comentario del Admin en post del Parque
      {
        id: 'dd0e8400-e29b-41d4-a716-446655440004',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440005', // Comentario del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque responde
        content: '¡Gracias Admin! Estamos muy emocionados. Las nuevas instalaciones nos permitirán albergar más empresas innovadoras.',
        created_at: new Date(Date.now() - 16 * 60 * 60 * 1000), // 16 horas atrás
        updated_at: new Date(Date.now() - 16 * 60 * 60 * 1000)
      },
      // Reply anidado (reply a un reply)
      {
        id: 'dd0e8400-e29b-41d4-a716-446655440005',
        comment_id: 'cc0e8400-e29b-41d4-a716-446655440003', // Comentario original de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin también responde
        content: 'Juan Carlos, tu perfil se ve muy prometedor. Si necesitas referencias sobre Innovación Industrial, no dudes en contactarme.',
        created_at: new Date(Date.now() - 20 * 60 * 60 * 1000), // 20 horas atrás
        updated_at: new Date(Date.now() - 20 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('replies', replies, {});
    console.log('✅ Creadas 5 respuestas de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('replies', {
      id: [
        'dd0e8400-e29b-41d4-a716-446655440001',
        'dd0e8400-e29b-41d4-a716-446655440002',
        'dd0e8400-e29b-41d4-a716-446655440003',
        'dd0e8400-e29b-41d4-a716-446655440004',
        'dd0e8400-e29b-41d4-a716-446655440005'
      ]
    }, {});
    console.log('✅ Respuestas de demostración eliminadas');
  }
};