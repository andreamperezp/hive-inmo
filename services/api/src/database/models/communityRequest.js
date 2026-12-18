'use strict';
import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class CommunityRequest extends Model {
    static associate(models) {
      // Request belongs to Community
      CommunityRequest.belongsTo(models.Community, {
        foreignKey: 'communityId',
        as: 'community'
      });

      // Request belongs to User
      CommunityRequest.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });
    }
  }
  
  CommunityRequest.init({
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
    message: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: [0, 500]
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      allowNull: false,
      defaultValue: 'pending'
    }
  }, {
    sequelize,
    modelName: 'CommunityRequest',
    tableName: 'community_requests',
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
  
  return CommunityRequest;
};