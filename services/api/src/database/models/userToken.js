import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const UserToken = sequelize.define('UserToken', {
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
    tokenHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'token_hash'
    },
    type: {
      type: DataTypes.ENUM('email_verification', 'password_reset', 'email_change'),
      allowNull: false
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'expires_at'
    },
    usedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'used_at'
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true
    }
  }, {
    tableName: 'user_tokens',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  UserToken.associate = (models) => {
    UserToken.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return UserToken;
};