import { DataTypes } from 'sequelize';

const UserSubscriptionModel = (sequelize) => {
    const UserSubscription = sequelize.define('UserSubscription', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        planId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'subscription_plans',
                key: 'id'
            }
        },
        status: {
            type: DataTypes.ENUM('pending', 'active', 'expired', 'cancelled', 'payment_failed', 'paused'),
            defaultValue: 'pending'
        },
        cancelledAt: {
            type: DataTypes.DATE,
            allowNull: true,
            comment: 'Fecha cuando el usuario canceló la suscripción'
        },
        startDate: {
            type: DataTypes.DATE,
            allowNull: true
        },
        endDate: {
            type: DataTypes.DATE,
            allowNull: true
        },
        autoRenew: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        metadata: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: {},
            comment: 'Información adicional de sincronización con MP'
        }
    }, {
        tableName: 'user_subscriptions',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['plan_id'] },
            { fields: ['status'] },
            { fields: ['end_date'] },
            { fields: ['user_id', 'status'] }
        ]
    });

    return UserSubscription;
};

export default UserSubscriptionModel;
