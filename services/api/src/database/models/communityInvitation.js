'use strict';
import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class CommunityInvitation extends Model {
    static associate(models) {
      // Invitation belongs to Community
      CommunityInvitation.belongsTo(models.Community, {
        foreignKey: 'communityId',
        as: 'community'
      });

      // Invitation belongs to User (inviter)
      CommunityInvitation.belongsTo(models.User, {
        foreignKey: 'inviterId',
        as: 'inviter'
      });
    }

    /**
     * Check if invitation is expired
     */
    isExpired() {
      return this.expiresAt < new Date();
    }
  }
  
  CommunityInvitation.init({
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
    inviterId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'inviter_id',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    inviteeEmail: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'invitee_email',
      validate: {
        isEmail: true
      }
    },
    token: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'cancelled', 'expired'),
      allowNull: false,
      defaultValue: 'pending'
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'expires_at'
    }
  }, {
    sequelize,
    modelName: 'CommunityInvitation',
    tableName: 'community_invitations',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });
  
  return CommunityInvitation;
};