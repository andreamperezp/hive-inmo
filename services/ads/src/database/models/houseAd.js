import { DataTypes } from 'sequelize';

// Acepta cualquier URL http(s), incluidas las de desarrollo (localhost).
function isHttpUrl(value) {
    if (value === null || value === undefined) return;
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('La URL debe empezar con http:// o https://');
    }
}

const HouseAdModel = (sequelize) => {
    const HouseAd = sequelize.define('HouseAd', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        assetUrl257x257: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isHttpUrl
            }
        },
        assetUrl393x524: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isHttpUrl
            }
        },
        assetUrl600x126: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isHttpUrl
            }
        },
        clickUrl: {
            type: DataTypes.STRING(512),
            allowNull: true,
            validate: {
                isHttpUrl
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
        tableName: 'house_ads',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: {
            where: { isActive: true }
        }
    });

    return HouseAd;
};

export default HouseAdModel;