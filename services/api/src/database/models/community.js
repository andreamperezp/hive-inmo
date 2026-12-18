'use strict';
import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class Community extends Model {
    static associate(models) {
      // Community belongs to User (creator)
      Community.belongsTo(models.User, {
        foreignKey: 'creatorId',
        as: 'creator'
      });

      // Community has many requests
      Community.hasMany(models.CommunityRequest, {
        foreignKey: 'communityId',
        as: 'requests'
      });

      // Community has many invitations
      Community.hasMany(models.CommunityInvitation, {
        foreignKey: 'communityId',
        as: 'invitations'
      });

      // Community has many posts
      Community.hasMany(models.Post, {
        foreignKey: 'communityId',
        as: 'posts'
      });
    }
  }
  
  Community.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 255]
      }
    },
    sector: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 100]
      }
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: [0, 500]
      }
    },
    avatarUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'avatar_url'
    },
    bannerUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'banner_url'
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'creator_id',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active'
    },
    visibility: {
      type: DataTypes.ENUM('public', 'private'),
      allowNull: false,
      defaultValue: 'public'
    }
  }, {
    sequelize,
    modelName: 'Community',
    tableName: 'communities',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
      where: { isActive: true }
    },
    scopes: {
      includeInactive: {
        where: {}
      }
    }
  });
  
  return Community;
};