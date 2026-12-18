'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las solicitudes ya existen
    const existingRequests = await queryInterface.sequelize.query(
      'SELECT id FROM community_requests WHERE id IN (\'880e8400-e29b-41d4-a716-446655440001\', \'880e8400-e29b-41d4-a716-446655440002\', \'880e8400-e29b-41d4-a716-446655440003\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingRequests.length > 0) {
      console.log('⚠️  Las solicitudes de comunidad ya existen en el sistema, omitiendo creación');
      return;
    }

    const communityRequests = [
      // Persona solicita unirse a comunidad de Empresa
      {
        id: '880e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        community_id: '770e8400-e29b-41d4-a716-446655440001', // Comunidad Empresa
        status: 'approved',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 días atrás
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)  // 4 días atrás
      },
      // Admin solicita unirse a comunidad de Parque
      {
        id: '880e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin
        community_id: '770e8400-e29b-41d4-a716-446655440002', // Comunidad Parque
        status: 'approved',
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 días atrás
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)  // 2 días atrás
      },
      // Empresa solicita unirse a comunidad de Parque (pendiente)
      {
        id: '880e8400-e29b-41d4-a716-446655440003',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        community_id: '770e8400-e29b-41d4-a716-446655440002', // Comunidad Parque
        status: 'pending',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 día atrás
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('community_requests', communityRequests, {});
    console.log('✅ Creadas 3 solicitudes de comunidad de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('community_requests', {
      id: [
        '880e8400-e29b-41d4-a716-446655440001',
        '880e8400-e29b-41d4-a716-446655440002',
        '880e8400-e29b-41d4-a716-446655440003'
      ]
    }, {});
    console.log('✅ Solicitudes de comunidad de demostración eliminadas');
  }
};