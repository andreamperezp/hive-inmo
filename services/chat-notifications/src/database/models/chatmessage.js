'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ChatMessage extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      this.belongsTo(models.Chat, {
        foreignKey: "chat_id",
        as: "chat"
      });

      this.hasOne(models.ChatFile, {
        foreignKey: "message_id",
        as: "file"
      });

      this.belongsTo(models.ChatMessage, {
        foreignKey: "reply_msg_id",
        as: "replyTo"
      });
    }
  }
  ChatMessage.init({
    chat_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    author_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    message: DataTypes.TEXT,
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    reply_msg_id: DataTypes.BIGINT
  }, {
    sequelize,
    modelName: 'ChatMessage',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });
  return ChatMessage;
};