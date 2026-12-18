'use strict';
import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class CommunityAdmin extends Model {
    static associate(models) {
      // Admin belongs to Community
      CommunityAdmin.belongsTo(models.Community, {
        foreignKey: 'communityId',
        as: 'community'
      });

      // Admin belongs to User
      CommunityAdmin.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });

      // Invited by User
      CommunityAdmin.belongsTo(models.User, {
        foreignKey: 'invitedBy',
        as: 'inviter'
      });
    }
  }
  
  CommunityAdmin.init({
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
    invitedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'invited_by',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
      allowNull: false,
      defaultValue: 'pending'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active'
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
    modelName: 'CommunityAdmin',
    tableName: 'community_admins',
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
  
  return CommunityAdmin;
};