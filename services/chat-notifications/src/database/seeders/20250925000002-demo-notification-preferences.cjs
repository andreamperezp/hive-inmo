const { v4: uuidv4 } = require('uuid');

const DEFAULT_PREFERENCES = {
  contact_request: { inApp: true, email: false },
  contact_accepted: { inApp: true, email: false },
  post_like: { inApp: true, email: false },
  post_comment: { inApp: true, email: true },
  comment_reply: { inApp: true, email: true },
  message_new: { inApp: true, email: true },
  message_unread: { inApp: true, email: false },
  community_invite: { inApp: true, email: true },
  community_join: { inApp: true, email: false }
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const preferences = [
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Usuario demo 1
        preferences: JSON.stringify(DEFAULT_PREFERENCES),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440002', // Usuario demo 2
        preferences: JSON.stringify({
          ...DEFAULT_PREFERENCES,
          post_like: false, // Personalización
          message_new: true
        }),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440003', // Usuario demo 3
        preferences: JSON.stringify({
          ...DEFAULT_PREFERENCES,
          post_comment: true,
          community_invite: false
        }),
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('NotificationPreferences', preferences);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('NotificationPreferences', {
      user_id: [
        '550e8400-e29b-41d4-a716-446655440001',
        '550e8400-e29b-41d4-a716-446655440002',
        '550e8400-e29b-41d4-a716-446655440003'
      ]
    }, {});
  }
};