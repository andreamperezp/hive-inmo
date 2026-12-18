import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const ReplyReaction = sequelize.define('ReplyReaction', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    replyId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'reply_id'
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id'
    },
    type: {
      type: DataTypes.ENUM('like', 'love', 'laugh', 'angry', 'sad'),
      allowNull: false,
      defaultValue: 'like'
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_deleted'
    }
  }, {
    tableName: 'reply_reactions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['reply_id', 'user_id'],
        name: 'unique_reply_user_reaction'
      }
    ],
    defaultScope: {
      where: { isDeleted: false }
    },
    scopes: {
      withDeleted: {}
    }
  });

  ReplyReaction.associate = (models) => {
    ReplyReaction.belongsTo(models.Reply, {
      foreignKey: 'replyId',
      as: 'reply'
    });
    ReplyReaction.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return ReplyReaction;
};