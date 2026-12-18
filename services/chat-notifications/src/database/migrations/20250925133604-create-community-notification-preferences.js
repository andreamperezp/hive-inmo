'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('CommunityNotificationPreferences', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      community_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      preferences: {
        type: Sequelize.JSONB,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Índices para búsquedas
    await queryInterface.addIndex('CommunityNotificationPreferences', ['user_id']);
    await queryInterface.addIndex('CommunityNotificationPreferences', ['community_id']);
    await queryInterface.addIndex('CommunityNotificationPreferences', ['user_id', 'community_id'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('CommunityNotificationPreferences');
  }
};