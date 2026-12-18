'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los comentarios ya existen
    const existingComments = await queryInterface.sequelize.query(
      'SELECT id FROM comments WHERE id IN (\'cc0e8400-e29b-41d4-a716-446655440001\', \'cc0e8400-e29b-41d4-a716-446655440002\', \'cc0e8400-e29b-41d4-a716-446655440003\', \'cc0e8400-e29b-41d4-a716-446655440004\', \'cc0e8400-e29b-41d4-a716-446655440005\', \'cc0e8400-e29b-41d4-a716-446655440006\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingComments.length > 0) {
      console.log('⚠️  Los comentarios ya existen en el sistema, omitiendo creación');
      return;
    }

    const comments = [
      // Comentarios en post de Persona
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440001',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa comenta
        content: '¡Bienvenido Juan Carlos! Nos encanta conocer desarrolladores talentosos. Te invitamos a revisar nuestras oportunidades laborales.',
        created_at: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440002',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque comenta
        content: 'Excelente perfil! En nuestro parque tenemos varias empresas tech que podrían interesarte. ¡Conectemos!',
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      // Comentarios en post de Empresa
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440003',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440002', // Post de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona comenta
        content: '¡Me interesa mucho! Tengo experiencia en React, Node.js y bases de datos. ¿Podrían contarme más sobre los proyectos?',
        created_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440004',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440002', // Post de Empresa
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin comenta
        content: 'Excelente iniciativa de Innovación Industrial! Es genial ver empresas activamente buscando talento en la plataforma.',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      // Comentarios en post de comunidad del Parque
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440005',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440004', // Post del Parque en su comunidad
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin comenta
        content: '¡Felicitaciones por las nuevas instalaciones! Se ven increíbles. Esto definitivamente impulsará la innovación en la región.',
        created_at: new Date(Date.now() - 18 * 60 * 60 * 1000), // 18 horas atrás
        updated_at: new Date(Date.now() - 18 * 60 * 60 * 1000)
      },
      // Comentario en post del Admin
      {
        id: 'cc0e8400-e29b-41d4-a716-446655440006',
        post_id: 'bb0e8400-e29b-41d4-a716-446655440005', // Post del Admin
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona comenta
        content: '¡Gracias por crear esta plataforma! Ya estoy viendo grandes oportunidades de networking y colaboración.',
        created_at: new Date(Date.now() - 4.5 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 4.5 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('comments', comments, {});
    console.log('✅ Creados 6 comentarios de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('comments', {
      id: [
        'cc0e8400-e29b-41d4-a716-446655440001',
        'cc0e8400-e29b-41d4-a716-446655440002',
        'cc0e8400-e29b-41d4-a716-446655440003',
        'cc0e8400-e29b-41d4-a716-446655440004',
        'cc0e8400-e29b-41d4-a716-446655440005',
        'cc0e8400-e29b-41d4-a716-446655440006'
      ]
    }, {});
    console.log('✅ Comentarios de demostración eliminados');
  }
};