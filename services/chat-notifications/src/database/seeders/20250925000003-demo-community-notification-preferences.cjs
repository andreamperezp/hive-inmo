const { v4: uuidv4 } = require('uuid');

const DEFAULT_COMMUNITY_PREFERENCES = {
  community_post_new: true,
  community_post_comment: true,
  community_post_like: false,
  community_post_tag: true,
  community_post_share: true,
  community_member_join: false
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const preferences = [
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440001',
        community_id: '660e8400-e29b-41d4-a716-446655440001', // Comunidad demo 1
        preferences: JSON.stringify(DEFAULT_COMMUNITY_PREFERENCES),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440001',
        community_id: '660e8400-e29b-41d4-a716-446655440002', // Comunidad demo 2
        preferences: JSON.stringify({
          ...DEFAULT_COMMUNITY_PREFERENCES,
          community_post_new: false, // No quiere posts de esta comunidad
          community_post_like: true
        }),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: uuidv4(),
        user_id: '550e8400-e29b-41d4-a716-446655440002',
        community_id: '660e8400-e29b-41d4-a716-446655440001', // Usuario 2 en comunidad 1
        preferences: JSON.stringify({
          ...DEFAULT_COMMUNITY_PREFERENCES,
          community_post_comment: false,
          community_member_join: true
        }),
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('CommunityNotificationPreferences', preferences);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('CommunityNotificationPreferences', {
      user_id: [
        '550e8400-e29b-41d4-a716-446655440001',
        '550e8400-e29b-41d4-a716-446655440002'
      ]
    }, {});
  }
};