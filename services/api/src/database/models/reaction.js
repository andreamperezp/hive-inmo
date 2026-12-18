import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Reaction = sequelize.define('Reaction', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    postId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'post_id'
    },
    commentId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'comment_id'
    },
    replyId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'reply_id'
    },
    shareId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'share_id'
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
    tableName: 'reactions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['post_id', 'user_id'],
        name: 'idx_post_user_reaction'
      },
      {
        fields: ['comment_id', 'user_id'],
        name: 'idx_comment_user_reaction'
      },
      {
        fields: ['reply_id', 'user_id'],
        name: 'idx_reply_user_reaction'
      },
      {
        fields: ['share_id', 'user_id'],
        name: 'idx_share_user_reaction'
      }
    ],
    defaultScope: {
      where: { isDeleted: false }
    },
    scopes: {
      withDeleted: {}
    }
  });

  Reaction.associate = (models) => {
    Reaction.belongsTo(models.Post, {
      foreignKey: 'postId',
      as: 'post'
    });
    Reaction.belongsTo(models.Comment, {
      foreignKey: 'commentId',
      as: 'comment'
    });
    Reaction.belongsTo(models.Reply, {
      foreignKey: 'replyId',
      as: 'reply'
    });
    Reaction.belongsTo(models.Share, {
      foreignKey: 'shareId',
      as: 'share'
    });
    Reaction.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return Reaction;
};