import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Comment = sequelize.define('Comment', {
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
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_deleted'
    }
  }, {
    tableName: 'comments',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
      where: { isDeleted: false }
    },
    scopes: {
      withDeleted: {}
    }
  });

  Comment.associate = (models) => {
    Comment.belongsTo(models.Post, {
      foreignKey: 'postId',
      as: 'post'
    });
    Comment.belongsTo(models.Share, {
      foreignKey: 'shareId',
      as: 'share'
    });
    Comment.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'author'
    });
    Comment.hasMany(models.Reply, {
      foreignKey: 'commentId',
      as: 'replies'
    });
  };

  return Comment;
};