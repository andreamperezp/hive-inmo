'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Chat extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      this.hasMany(models.ChatMessage, {
        foreignKey: "chat_id",
        as: "messages"
      });

      this.hasMany(models.ChatFile, {
        foreignKey: "chat_id",
        as: "files"
      });
    }
  }
  Chat.init({
    user1: {
      type: DataTypes.UUID,
      allowNull: false
    },
    user2: {
      type: DataTypes.UUID,
      allowNull: true
    },
    is_with_admin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    is_admin_consultant: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    sequelize,
    modelName: 'Chat',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });
  return Chat;
};