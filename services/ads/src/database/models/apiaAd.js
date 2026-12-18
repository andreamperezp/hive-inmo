import { DataTypes } from 'sequelize';

const ApiaAdModel = (sequelize) => {
    const ApiaAd = sequelize.define('ApiaAd', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        assetUrl257x257: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isUrl: true
            }
        },
        assetUrl393x524: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isUrl: true
            }
        },
        assetUrl600x126: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isUrl: true
            }
        },
        clickUrl: {
            type: DataTypes.STRING(512),
            allowNull: true,
            validate: {
                isUrl: true
            }
        },
        duration: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 80,
            validate: {
                min: 1,
                max: 400
            }
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        tableName: 'apia_ads',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: {
            where: { isActive: true }
        }
    });

    return ApiaAd;
};

export default ApiaAdModel;