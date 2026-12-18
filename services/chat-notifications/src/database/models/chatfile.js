'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ChatFile extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      this.belongsTo(models.Chat, {
        foreignKey: "chat_id",
        as: "files"
      });

      this.belongsTo(models.ChatMessage, {
        foreignKey: "message_id",
        as: "file"
      });
    }
  }
  ChatFile.init({
    chat_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    message_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    url: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    weight_mb: {
      type: DataTypes.DECIMAL,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'ChatFile',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });
  return ChatFile;
};