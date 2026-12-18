'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los shares ya existen
    const existingShares = await queryInterface.sequelize.query(
      'SELECT id FROM shares WHERE id IN (\'110e8400-e29b-41d4-a716-446655440001\', \'110e8400-e29b-41d4-a716-446655440002\', \'110e8400-e29b-41d4-a716-446655440003\', \'110e8400-e29b-41d4-a716-446655440004\', \'110e8400-e29b-41d4-a716-446655440005\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingShares.length > 0) {
      console.log('⚠️  Los shares ya existen en el sistema, omitiendo creación');
      return;
    }

    const shares = [
      // Persona comparte post de Empresa
      {
        id: '110e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        post_id: 'bb0e8400-e29b-41d4-a716-446655440002', // Post de Empresa
        content: '¡Excelente oportunidad! Recomiendo mucho a Innovación Industrial, son una empresa muy innovadora y con gran ambiente de trabajo. 🚀',
        visibility: 'public',
        created_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000)
      },
      // Empresa comparte post del Parque
      {
        id: '110e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        post_id: 'bb0e8400-e29b-41d4-a716-446655440004', // Post del Parque
        content: 'Felicitaciones al Parque Tecnológico Rosario! 🎉 Tenemos una excelente relación de trabajo con ellos. Sus nuevas instalaciones se ven increíbles.',
        visibility: 'public',
        created_at: new Date(Date.now() - 20 * 60 * 60 * 1000), // 20 horas atrás
        updated_at: new Date(Date.now() - 20 * 60 * 60 * 1000)
      },
      // Parque comparte post del Admin
      {
        id: '110e8400-e29b-41d4-a716-446655440003',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        post_id: 'bb0e8400-e29b-41d4-a716-446655440005', // Post del Admin
        content: 'Totalmente de acuerdo! APIA Social Platform está revolucionando la forma en que nos conectamos en el sector industrial. ¡Gracias por esta increíble herramienta! 💪',
        visibility: 'public',
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      },
      // Admin comparte post de Persona (solo para conexiones)
      {
        id: '110e8400-e29b-41d4-a716-446655440004',
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        content: 'Me encanta ver perfiles como el de Juan Carlos en la plataforma. Este es exactamente el tipo de talento que necesita nuestro sector.',
        visibility: 'connections',
        created_at: new Date(Date.now() - 2.8 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.8 * 24 * 60 * 60 * 1000)
      },
      // Share sin comentario adicional
      {
        id: '110e8400-e29b-41d4-a716-446655440005',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        post_id: 'bb0e8400-e29b-41d4-a716-446655440001', // Post de Persona
        content: null, // Share sin comentario
        visibility: 'public',
        created_at: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000),
        updated_at: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('shares', shares, {});
    console.log('✅ Creados 5 shares de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('shares', {
      id: [
        '110e8400-e29b-41d4-a716-446655440001',
        '110e8400-e29b-41d4-a716-446655440002',
        '110e8400-e29b-41d4-a716-446655440003',
        '110e8400-e29b-41d4-a716-446655440004',
        '110e8400-e29b-41d4-a716-446655440005'
      ]
    }, {});
    console.log('✅ Shares de demostración eliminados');
  }
};