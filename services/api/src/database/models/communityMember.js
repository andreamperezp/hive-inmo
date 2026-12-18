'use strict';
import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class CommunityMember extends Model {
    static associate(models) {
      // Member belongs to Community
      CommunityMember.belongsTo(models.Community, {
        foreignKey: 'communityId',
        as: 'community'
      });

      // Member belongs to User
      CommunityMember.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });
    }
  }

  CommunityMember.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    communityId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'community_id',
      references: {
        model: 'communities',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    role: {
      type: DataTypes.ENUM('member', 'admin', 'creator', 'moderator'),
      allowNull: false,
      defaultValue: 'member'
    },
    status: {
      type: DataTypes.ENUM('active', 'blocked'),
      allowNull: false,
      defaultValue: 'active'
    },
    joinedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'joined_at',
      defaultValue: DataTypes.NOW
    },
    blockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'blocked_at'
    },
    blockReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'block_reason'
    }
  }, {
    sequelize,
    modelName: 'CommunityMember',
    tableName: 'community_members',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['community_id', 'user_id']
      }
    ]
  });

  return CommunityMember;
};