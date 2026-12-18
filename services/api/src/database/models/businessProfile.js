import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const BusinessProfile = sequelize.define('BusinessProfile', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      field: 'user_id'
    },
    businessType: {
      type: DataTypes.ENUM('empresa', 'parque_industrial'),
      allowNull: false,
      field: 'business_type'
    },

    representative: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 255]
      }
    },
    province: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 100]
      }
    },
    locality: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 255]
      }
    },
    address: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 500]
      }
    },
    industry: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 150]
      }
    },
    industrialSectors: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
      field: 'industrial_sectors'
    },
    linkedinUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'linkedin_url'
    },
    websiteUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'website_url'
    },
    employeesCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'employees_count',
      validate: {
        min: 0
      }
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true
    },

    statuteUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'statute_url'
    }
  }, {
    tableName: 'business_profiles',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  BusinessProfile.associate = (models) => {
    BusinessProfile.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return BusinessProfile;
};