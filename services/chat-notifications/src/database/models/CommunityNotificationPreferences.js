'use strict';

module.exports = (sequelize, DataTypes) => {
  const CommunityNotificationPreferences = sequelize.define('CommunityNotificationPreferences', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    community_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    preferences: {
      type: DataTypes.JSONB,
      allowNull: false
    }
  }, {
    tableName: 'CommunityNotificationPreferences',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'community_id']
      }
    ]
  });

  return CommunityNotificationPreferences;
};