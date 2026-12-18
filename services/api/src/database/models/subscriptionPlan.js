import { DataTypes } from 'sequelize';

const SubscriptionPlanModel = (sequelize) => {
    const SubscriptionPlan = sequelize.define('SubscriptionPlan', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        key: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: 0
            }
        },
        previousPrice: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            validate: {
                min: 0,
                isGreaterThanCurrentPrice(value) {
                    if (value !== null && this.price && parseFloat(value) < parseFloat(this.price)) {
                        throw new Error('Previous price cannot be lower than current price');
                    }
                }
            }
        },
        currency: {
            type: DataTypes.STRING(3),
            defaultValue: 'ARS',
            validate: {
                isIn: [['ARS', 'USD']]
            }
        },
        durationDays: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 1
            }
        },
        priority: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            comment: 'Plan level: basic=1, medium=2, full=3'
        },
        features: {
            type: DataTypes.JSONB,
            defaultValue: {},
            comment: 'Plan features with boolean enabled and text description: { "featureName": { "enabled": true, "text": "Custom text" } }'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        tableName: 'subscription_plans',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['key'], unique: true },
            { fields: ['is_active'] },
            { fields: ['priority'] }
        ]
    });

    return SubscriptionPlan;
};

export default SubscriptionPlanModel;
