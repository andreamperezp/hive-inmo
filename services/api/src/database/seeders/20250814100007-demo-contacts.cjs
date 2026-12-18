'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los contactos ya existen
    const existingContacts = await queryInterface.sequelize.query(
      'SELECT id FROM contacts WHERE id IN (\'aa0e8400-e29b-41d4-a716-446655440001\', \'aa0e8400-e29b-41d4-a716-446655440002\', \'aa0e8400-e29b-41d4-a716-446655440003\', \'aa0e8400-e29b-41d4-a716-446655440004\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingContacts.length > 0) {
      console.log('⚠️  Los contactos ya existen en el sistema, omitiendo creación');
      return;
    }

    const contacts = [
      // Conexión bidireccional: Persona <-> Empresa
      {
        id: 'aa0e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        contact_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 días atrás
        updated_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'aa0e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        contact_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 días atrás
        updated_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
      },
      // Conexión bidireccional: Persona <-> Parque
      {
        id: 'aa0e8400-e29b-41d4-a716-446655440003',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        contact_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 días atrás
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'aa0e8400-e29b-41d4-a716-446655440004',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        contact_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 días atrás
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('contacts', contacts, {});
    console.log('✅ Creadas 4 conexiones de contacto de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('contacts', {
      id: [
        'aa0e8400-e29b-41d4-a716-446655440001',
        'aa0e8400-e29b-41d4-a716-446655440002',
        'aa0e8400-e29b-41d4-a716-446655440003',
        'aa0e8400-e29b-41d4-a716-446655440004'
      ]
    }, {});
    console.log('✅ Conexiones de contacto de demostración eliminadas');
  }
};