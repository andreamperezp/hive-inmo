'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si las notificaciones ya existen
    const existingNotifications = await queryInterface.sequelize.query(
      'SELECT id FROM "Notifications" LIMIT 1;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingNotifications.length > 0) {
      console.log('⚠️  Las notificaciones ya existen en el sistema, omitiendo creación');
      return;
    }

    const notifications = [
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Juan Carlos
        type: 'contact_request',
        title: 'Nueva solicitud de contacto',
        content: 'Innovación Industrial SA quiere conectar contigo',
        data: JSON.stringify({ requesterId: '550e8400-e29b-41d4-a716-446655440002' }),
        link: '/contacts/requests',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440002',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        type: 'contact_accepted',
        title: 'Solicitud aceptada',
        content: 'Juan Carlos Pérez aceptó tu solicitud de contacto',
        data: JSON.stringify({ accepterId: '550e8400-e29b-41d4-a716-446655440001' }),
        link: '/profile/550e8400-e29b-41d4-a716-446655440001',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440003',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Juan Carlos
        type: 'post_like',
        title: 'Le gustó tu post',
        content: 'A Parque Industrial Tecnológico le gustó tu publicación',
        data: JSON.stringify({ 
          likerId: '550e8400-e29b-41d4-a716-446655440003',
          postId: '770e8400-e29b-41d4-a716-446655440001'
        }),
        link: '/posts/770e8400-e29b-41d4-a716-446655440001',
        is_read: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440004',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        type: 'post_comment',
        title: 'Nuevo comentario',
        content: 'Innovación Industrial SA comentó tu publicación',
        data: JSON.stringify({ 
          commenterId: '550e8400-e29b-41d4-a716-446655440002',
          postId: '770e8400-e29b-41d4-a716-446655440002',
          commentId: '880e8400-e29b-41d4-a716-446655440001'
        }),
        link: '/posts/770e8400-e29b-41d4-a716-446655440002#comment-880e8400-e29b-41d4-a716-446655440001',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440005',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        type: 'comment_reply',
        title: 'Respuesta a tu comentario',
        content: 'Juan Carlos Pérez respondió a tu comentario',
        data: JSON.stringify({ 
          replierId: '550e8400-e29b-41d4-a716-446655440001',
          postId: '770e8400-e29b-41d4-a716-446655440002',
          replyId: '990e8400-e29b-41d4-a716-446655440001'
        }),
        link: '/posts/770e8400-e29b-41d4-a716-446655440002#reply-990e8400-e29b-41d4-a716-446655440001',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440006',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Juan Carlos
        type: 'message_new',
        title: 'Nuevo mensaje',
        content: 'Admin APIA: Bienvenido a la plataforma APIA Social',
        data: JSON.stringify({ 
          senderId: '550e8400-e29b-41d4-a716-446655440004',
          chatId: '1'
        }),
        link: '/chat/1',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440007',
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Parque
        type: 'message_unread',
        title: 'Mensajes sin leer',
        content: 'Tienes 2 mensaje(s) sin leer de Innovación Industrial SA',
        data: JSON.stringify({ 
          chatId: '2',
          messageCount: 2
        }),
        link: '/chat/2',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440008',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Juan Carlos
        type: 'community_invite',
        title: 'Invitación a comunidad',
        content: 'Parque Industrial Tecnológico te invitó a unirte a Desarrolladores Tech',
        data: JSON.stringify({ 
          inviterId: '550e8400-e29b-41d4-a716-446655440003',
          communityId: 'aa0e8400-e29b-41d4-a716-446655440001'
        }),
        link: '/communities/aa0e8400-e29b-41d4-a716-446655440001',
        is_read: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440009',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Empresa
        type: 'community_join',
        title: 'Agregado a comunidad',
        content: 'Has sido agregado a la comunidad Innovación Industrial',
        data: JSON.stringify({ 
          communityId: 'aa0e8400-e29b-41d4-a716-446655440002',
          addedBy: '550e8400-e29b-41d4-a716-446655440004'
        }),
        link: '/communities/aa0e8400-e29b-41d4-a716-446655440002',
        is_read: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('Notifications', notifications, {});
    console.log('✅ Creadas 9 notificaciones de demostración');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Notifications', {
      id: [
        '660e8400-e29b-41d4-a716-446655440001',
        '660e8400-e29b-41d4-a716-446655440002',
        '660e8400-e29b-41d4-a716-446655440003',
        '660e8400-e29b-41d4-a716-446655440004',
        '660e8400-e29b-41d4-a716-446655440005',
        '660e8400-e29b-41d4-a716-446655440006',
        '660e8400-e29b-41d4-a716-446655440007',
        '660e8400-e29b-41d4-a716-446655440008',
        '660e8400-e29b-41d4-a716-446655440009'
      ]
    }, {});
    console.log('✅ Notificaciones de demostración eliminadas');
  }
};