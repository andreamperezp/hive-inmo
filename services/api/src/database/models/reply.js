import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Reply = sequelize.define('Reply', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    commentId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'comment_id'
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
    tableName: 'replies',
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

  Reply.associate = (models) => {
    Reply.belongsTo(models.Comment, {
      foreignKey: 'commentId',
      as: 'comment'
    });
    Reply.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'author'
    });
    Reply.hasMany(models.ReplyReaction, {
      foreignKey: 'replyId',
      as: 'reactions'
    });
  };

  return Reply;
};