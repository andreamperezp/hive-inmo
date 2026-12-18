'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los posts ya existen
    const existingPosts = await queryInterface.sequelize.query(
      'SELECT id FROM posts WHERE id IN (\'bb0e8400-e29b-41d4-a716-446655440001\', \'bb0e8400-e29b-41d4-a716-446655440002\', \'bb0e8400-e29b-41d4-a716-446655440003\', \'bb0e8400-e29b-41d4-a716-446655440004\', \'bb0e8400-e29b-41d4-a716-446655440005\', \'bb0e8400-e29b-41d4-a716-446655440006\');',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingPosts.length > 0) {
      console.log('⚠️  Los posts ya existen en el sistema, omitiendo creación');
      return;
    }

    const posts = [
      // Posts públicos
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        content: '¡Hola comunidad APIA! 👋 Soy desarrollador Full Stack y estoy emocionado de formar parte de esta plataforma. Espero conectar con empresas innovadoras y compartir conocimientos sobre tecnología.',
        visibility: 'public',
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 días atrás
        updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        content: 'Innovación Industrial SA está buscando nuevos talentos en tecnología! 🚀 Ofrecemos un ambiente de trabajo colaborativo y proyectos desafiantes. ¿Te interesa formar parte de nuestro equipo?',
        media_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png',
        visibility: 'public',
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 días atrás
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      // Posts en comunidades
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440003',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        community_id: '770e8400-e29b-41d4-a716-446655440001', // Su propia comunidad
        content: 'Bienvenidos a la comunidad oficial de Innovación Industrial! 🏭 Aquí compartiremos nuestros últimos proyectos, oportunidades laborales y novedades del sector manufacturero.',
        visibility: 'public',
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 días atrás
        updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440004',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        community_id: '770e8400-e29b-41d4-a716-446655440002', // Su propia comunidad
        content: '🌟 El Parque Tecnológico Rosario inaugura nuevas instalaciones! Contamos con espacios modernos, laboratorios equipados y una ubicación estratégica. ¡Únete a nuestra comunidad de innovadores!',
        media_url: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png',
        visibility: 'public',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 día atrás
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      // Post del admin
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440005',
        user_id: '550e8400-e29b-41d4-a716-446655440000', // Admin
        content: '📢 ¡Bienvenidos a APIA Social Platform! Esta plataforma conecta personas, empresas y parques industriales para fomentar la colaboración y el crecimiento del sector. ¡Exploren, conecten y crezcan juntos!',
        visibility: 'public',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 días atrás
        updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      // Post privado para conexiones
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440006',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Persona
        content: 'Trabajando en un nuevo proyecto de automatización industrial 🤖 Muy emocionado por los resultados que estamos obteniendo. Pronto compartiré más detalles!',
        visibility: 'connections',
        created_at: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 horas atrás
        updated_at: new Date(Date.now() - 12 * 60 * 60 * 1000)
      }
    ];

    await queryInterface.bulkInsert('posts', posts, {});
    console.log('✅ Creados 6 posts de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('posts', {
      id: [
        'bb0e8400-e29b-41d4-a716-446655440001',
        'bb0e8400-e29b-41d4-a716-446655440002',
        'bb0e8400-e29b-41d4-a716-446655440003',
        'bb0e8400-e29b-41d4-a716-446655440004',
        'bb0e8400-e29b-41d4-a716-446655440005',
        'bb0e8400-e29b-41d4-a716-446655440006'
      ]
    }, {});
    console.log('✅ Posts de demostración eliminados');
  }
};