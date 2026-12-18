import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Post = sequelize.define('Post', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id'
    },
    communityId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'community_id'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    mediaUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'media_url'
    },
    visibility: {
      type: DataTypes.ENUM('public', 'private', 'connections'),
      allowNull: false,
      defaultValue: 'public'
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_deleted'
    },
    approvalStatus: {
      type: DataTypes.ENUM('approved', 'rejected'),
      allowNull: false,
      defaultValue: 'approved',
      field: 'approval_status'
    },
    linkPreviewUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'link_preview_url'
    },
    linkPreviewTitle: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'link_preview_title'
    },
    linkPreviewDescription: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'link_preview_description'
    },
    linkPreviewImage: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'link_preview_image'
    },
    linkPreviewFavicon: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'link_preview_favicon'
    },
    linkPreviewDomain: {
      type: DataTypes.STRING,
      allowNull: true,
      field: 'link_preview_domain'
    }
  }, {
    validate: {
      contentOrMedia() {
        if (!this.content && !this.mediaUrl) {
          throw new Error('Either content or media file is required');
        }
      }
    },
    tableName: 'posts',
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

  Post.associate = (models) => {
    Post.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'author'
    });
    Post.belongsTo(models.Community, {
      foreignKey: 'communityId',
      as: 'community'
    });
    Post.hasMany(models.Comment, {
      foreignKey: 'postId',
      as: 'comments'
    });
    Post.hasMany(models.Reaction, {
      foreignKey: 'postId',
      as: 'reactions'
    });
  };

  return Post;
};