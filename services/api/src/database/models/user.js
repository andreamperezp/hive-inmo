'use strict';
import { Model } from 'sequelize';
import bcrypt from 'bcrypt';

export default (sequelize, DataTypes) => {
  class User extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // User belongs to Role
      User.belongsTo(models.Role, {
        foreignKey: 'roleId',
        as: 'role'
      });

      // User has business profile (only for empresa/parque_industrial)
      User.hasOne(models.BusinessProfile, {
        foreignKey: 'userId',
        as: 'businessProfile'
      });

      // Social relationships
      User.hasMany(models.Post, {
        foreignKey: 'userId',
        as: 'posts'
      });
      User.hasMany(models.Comment, {
        foreignKey: 'userId',
        as: 'comments'
      });
      User.hasMany(models.Reaction, {
        foreignKey: 'userId',
        as: 'reactions'
      });
      User.hasMany(models.Reply, {
        foreignKey: 'userId',
        as: 'replies'
      });
      User.hasMany(models.ReplyReaction, {
        foreignKey: 'userId',
        as: 'replyReactions'
      });
      User.hasMany(models.UserToken, {
        foreignKey: 'userId',
        as: 'tokens'
      });
    }

    /**
     * Check if provided password matches user's password
     * @param {string} password - Plain text password
     * @returns {Promise<boolean>}
     */
    async checkPassword(password) {
      if (!this.passwordHash) return false;
      return await bcrypt.compare(password, this.passwordHash);
    }

    /**
     * Get user's full name
     * @returns {string}
     */
    get fullName() {
      return `${this.firstName} ${this.lastName}`;
    }
  }

  User.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
        notEmpty: true
      },
      set(value) {
        // Normalize email to lowercase
        this.setDataValue('email', value.toLowerCase().trim());
      }
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'password_hash'
    },
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: true, // NULL for empresas/parques
      field: 'first_name',
      validate: {
        len: [0, 100]
      }
    },
    lastName: {
      type: DataTypes.STRING(100),
      allowNull: true, // NULL for empresas/parques
      field: 'last_name',
      validate: {
        len: [0, 100]
      }
    },

    province: {
      type: DataTypes.STRING(100),
      allowNull: true, // Only for personas
      validate: {
        len: [0, 100]
      }
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: true, // Only for personas
      validate: {
        len: [0, 100]
      }
    },
    industry: {
      type: DataTypes.STRING(150),
      allowNull: true, // Only for personas
      validate: {
        len: [0, 150]
      }
    },
    company: {
      type: DataTypes.STRING(255),
      allowNull: true, // Only for personas - empresa donde trabaja
      validate: {
        len: [0, 255]
      }
    },
    industrialSectors: {
      type: DataTypes.JSON,
      allowNull: true, // Only for personas
      defaultValue: [],
      field: 'industrial_sectors'
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        len: [1, 20]
      }
    },
    emailVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'email_verified'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active'
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_deleted'
    },
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'role_id',
      references: {
        model: 'roles',
        key: 'id'
      }
    },
    avatarUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'avatar_url',
      validate: {
        isUrl: true
      }
    },
    bannerUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'banner_url',
      validate: {
        isUrl: true
      }
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    linkedinUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'linkedin_url'
    },
    websiteUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'website_url'
    },
    userCode: {
      type: DataTypes.STRING(6),
      allowNull: true,
      field: 'user_code',
      comment: 'Código único del usuario (USR001, USR002, etc.)'
    },
    planActual: {
      type: DataTypes.ENUM,
      values: ['free', 'basic', 'full'],
      allowNull: false,
      defaultValue: 'free',
      field: 'plan_actual'
    },
    planPaymentDate: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: DataTypes.NOW,
      field: 'plan_payment_date',
      comment: 'Fecha del último cambio de plan'
    },

    // ===== Etapa 2: revisión de cuentas y matrícula =====
    approvalStatus: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'approved',
      field: 'approval_status',
      validate: { isIn: [['pending', 'approved', 'rejected']] }
    },
    reviewedAt: { type: DataTypes.DATE, allowNull: true, field: 'reviewed_at' },
    reviewedBy: { type: DataTypes.UUID, allowNull: true, field: 'reviewed_by' },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true, field: 'rejection_reason' },
    occupation: { type: DataTypes.STRING(120), allowNull: true },
    brokerName: { type: DataTypes.STRING(200), allowNull: true, field: 'broker_name' },
    licenseProvince: { type: DataTypes.STRING(100), allowNull: true, field: 'license_province' },
    licenseCity: { type: DataTypes.STRING(100), allowNull: true, field: 'license_city' },
    licenseCollege: { type: DataTypes.STRING(200), allowNull: true, field: 'license_college' },
    licenseNumber: { type: DataTypes.STRING(40), allowNull: true, field: 'license_number' },

  }, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['user_code']
      }
    ],
    hooks: {
      beforeCreate: async (user) => {
        if (user.passwordHash) {
          const saltRounds = 12;
          user.passwordHash = await bcrypt.hash(user.passwordHash, saltRounds);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('passwordHash')) {
          const saltRounds = 12;
          user.passwordHash = await bcrypt.hash(user.passwordHash, saltRounds);
        }
      }
    },
    defaultScope: {
      attributes: {
        exclude: ['passwordHash']
      },
      where: {
        isDeleted: false
      }
    },
    scopes: {
      withPassword: {
        attributes: {}
      },
      includeDeleted: {
        attributes: {
          exclude: ['passwordHash']
        },
        where: {}
      }
    }
  });

  return User;
};