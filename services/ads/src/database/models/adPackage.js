import { DataTypes } from 'sequelize';

const AdPackageModel = (sequelize) => {
    const AdPackage = sequelize.define('AdPackage', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        clientId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                len: [1, 255]
            }
        },
        assetUrl: {
            type: DataTypes.STRING(512),
            allowNull: false,
            validate: {
                isUrlOrPending(value) {
                    if (value === 'pending') return true;
                    if (!/^https?:\/\/.+/.test(value)) {
                        throw new Error('Asset URL must be a valid URL or "pending"');
                    }
                }
            }
        },
        clickUrl: {
            type: DataTypes.STRING(512),
            allowNull: true,
            validate: {
                isUrl: true
            }
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                isIn: [[1, 2, 3, 4]]
            }
        },
        // Minutos diarios (múltiplos de 80)
        dailyMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 80,
            validate: {
                isValidMinutes(value) {
                    const validValues = [80, 160, 240, 320, 400];
                    if (!validValues.includes(value)) {
                        throw new Error('Los minutos diarios deben ser: 80, 160, 240, 320 o 400');
                    }
                }
            }
        },
        // Pausado por usuario
        isPaused: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },
        contractDays: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1,
            validate: {
                min: 1
            }
        },
        status: {
            type: DataTypes.ENUM('active', 'expired', 'blocked', 'cancelled'),
            defaultValue: 'active'
        },
        paymentStatus: {
            type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
            defaultValue: 'pending',
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        startDate: {
            type: DataTypes.DATEONLY,
            allowNull: true
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        totalPrice: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        }
    }, {
        tableName: 'ad_packages',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: {
            where: { 
                status: 'active',
                isPaused: false
            }
        },
        scopes: {
            all: { where: {} },
            withPaused: {
                where: { status: 'active' }
            }
        }
    });

    return AdPackage;
};

export default AdPackageModel;