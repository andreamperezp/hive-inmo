'use strict';

module.exports = (sequelize, DataTypes) => {
  const NotificationPreferences = sequelize.define('NotificationPreferences', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true
    },
    preferences: {
      type: DataTypes.JSONB,
      allowNull: false
    }
  }, {
    tableName: 'NotificationPreferences',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return NotificationPreferences;
};