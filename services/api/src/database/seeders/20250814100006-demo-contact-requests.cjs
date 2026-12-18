'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las solicitudes ya existen
    const existingRequests = await queryInterface.sequelize.query(
      'SELECT id FROM contact_requests WHERE id IN (\'990e8400-e29b-41d4-a716-446655440001\', \'990e8400-e29b-41d4-a716-446655440002\', \'990e8400-e29b-41d4-a716-446655440003\', \'990e8400-e29b-41d4-a716-446655440004\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingRequests.length > 0) {
      console.log('⚠️  Las solicitudes de contacto ya existen en el sistema, omitiendo creación');
      return;
    }

    const contactRequests = [
      // Persona envía solicitud a Empresa (aceptada)
      {
        id: '990e8400-e29b-41d4-a716-446655440001',
        sender_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        receiver_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        status: 'accepted',
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 días atrás
        updated_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)  // 6 días atrás
      },
      // Parque envía solicitud a Persona (aceptada)
      {
        id: '990e8400-e29b-41d4-a716-446655440002',
        sender_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        receiver_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        status: 'accepted',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 días atrás
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)  // 4 días atrás
      },
      // Admin envía solicitud a Empresa (pendiente)
      {
        id: '990e8400-e29b-41d4-a716-446655440003',
        sender_id: '550e8400-e29b-41d4-a716-446655440000', // Admin
        receiver_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        status: 'pending',
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 días atrás
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      // Empresa envía solicitud a Parque (pendiente)
      {
        id: '990e8400-e29b-41d4-a716-446655440004',
        sender_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        receiver_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        status: 'pending',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 día atrás
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('contact_requests', contactRequests, {});
    console.log('✅ Creadas 4 solicitudes de contacto de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('contact_requests', {
      id: [
        '990e8400-e29b-41d4-a716-446655440001',
        '990e8400-e29b-41d4-a716-446655440002',
        '990e8400-e29b-41d4-a716-446655440003',
        '990e8400-e29b-41d4-a716-446655440004'
      ]
    }, {});
    console.log('✅ Solicitudes de contacto de demostración eliminadas');
  }
};