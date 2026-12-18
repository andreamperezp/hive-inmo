'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las comunidades ya existen
    const existingCommunities = await queryInterface.sequelize.query(
      'SELECT id FROM communities WHERE id IN (\'770e8400-e29b-41d4-a716-446655440001\', \'770e8400-e29b-41d4-a716-446655440002\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingCommunities.length > 0) {
      console.log('⚠️  Las comunidades ya existen en el sistema, omitiendo creación');
      return;
    }

    const communities = [
      {
        id: '770e8400-e29b-41d4-a716-446655440001',
        name: 'Innovación Industrial',
        sector: 'Manufactura',
        bio: 'Comunidad oficial de Innovación Industrial SA. Compartimos novedades, proyectos y oportunidades en el sector manufacturero.',
        creator_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '770e8400-e29b-41d4-a716-446655440002',
        name: 'Parque Tecnológico Rosario',
        sector: 'Parques Industriales',
        bio: 'Comunidad del Parque Industrial Tecnológico de Rosario. Conectamos empresas, compartimos recursos y promovemos la innovación.',
        creator_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('communities', communities, {});
    console.log('✅ Creadas 2 comunidades de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('communities', {
      id: [
        '770e8400-e29b-41d4-a716-446655440001',
        '770e8400-e29b-41d4-a716-446655440002'
      ]
    }, {});
    console.log('✅ Comunidades de demostración eliminadas');
  }
};