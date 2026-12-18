'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los perfiles ya existen
    const existingProfiles = await queryInterface.sequelize.query(
      'SELECT id FROM business_profiles WHERE id IN (\'660e8400-e29b-41d4-a716-446655440001\', \'660e8400-e29b-41d4-a716-446655440002\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingProfiles.length > 0) {
      console.log('⚠️  Los perfiles de negocio ya existen en el sistema, omitiendo creación');
      return;
    }

    const businessProfiles = [
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        business_type: 'empresa',
        representative: 'María González',
        province: 'Córdoba',
        locality: 'Córdoba Capital',
        address: 'Av. Colón 1234, Córdoba',
        industry: 'Manufactura',
        employees_count: 150,
        website_url: 'https://innovacion-industrial.com.ar',
        linkedin_url: 'https://linkedin.com/company/innovacion-industrial',
        industrial_sectors: JSON.stringify(['Manufactura', 'Tecnología Industrial', 'Automatización']),
        bio: 'Empresa líder en soluciones industriales innovadoras con más de 20 años de experiencia',
        statute_url: 'https://apia-bucket.s3.amazonaws.com/statutes/empresa-statute.pdf',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        business_type: 'parque_industrial',
        representative: 'Carlos Rodríguez',
        province: 'Santa Fe',
        locality: 'Rosario',
        address: 'Ruta Nacional 9 Km 305, Rosario',
        industry: 'Parques Industriales',
        employees_count: 50,
        website_url: 'https://parque-tecnologico-rosario.com.ar',
        linkedin_url: 'https://linkedin.com/company/parque-tecnologico',
        industrial_sectors: JSON.stringify(['Parques Industriales', 'Tecnología', 'Logística']),
        bio: 'Parque industrial moderno con infraestructura de última generación para empresas tecnológicas',
        statute_url: 'https://apia-bucket.s3.amazonaws.com/statutes/parque-statute.pdf',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('business_profiles', businessProfiles, {});
    console.log('✅ Creados 2 perfiles de negocio de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('business_profiles', {
      id: [
        '660e8400-e29b-41d4-a716-446655440001',
        '660e8400-e29b-41d4-a716-446655440002'
      ]
    }, {});
    console.log('✅ Perfiles de negocio de demostración eliminados');
  }
};