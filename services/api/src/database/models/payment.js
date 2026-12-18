import { DataTypes } from 'sequelize';

const PaymentModel = (sequelize) => {
    const Payment = sequelize.define('Payment', {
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
        paymentType: {
            type: DataTypes.ENUM('subscription', 'ad_creation'),
            allowNull: false
        },
        referenceId: {
            type: DataTypes.UUID,
            allowNull: false,
            comment: 'subscription_id or ad_id'
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: 0
            }
        },
        currency: {
            type: DataTypes.STRING(3),
            defaultValue: 'ARS'
        },
        exchangeRate: {
            type: DataTypes.DECIMAL(10, 4),
            allowNull: true,
            comment: 'For currency conversions'
        },
        paymentMethod: {
            type: DataTypes.ENUM('transfer', 'checkout', 'preapproval'),
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM('pending', 'approved', 'rejected', 'expired'),
            defaultValue: 'pending'
        },
        proofUrl: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Transfer proof URL'
        },
        externalPaymentId: {
            type: DataTypes.STRING,
            allowNull: true,
            comment: 'External platform payment ID'
        },
        metadata: {
            type: DataTypes.JSONB,
            defaultValue: {},
            comment: 'Additional payment data'
        }
    }, {
        tableName: 'payments',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['payment_type'] },
            { fields: ['reference_id'] },
            { fields: ['status'] },
            { fields: ['external_payment_id'] },
            // Índice único para evitar pagos duplicados pendientes
            {
                fields: ['user_id', 'reference_id', 'payment_type', 'status'],
                unique: true,
                name: 'unique_pending_payment',
                where: {
                    status: 'pending'
                }
            }
        ]
    });

    return Payment;
};

export default PaymentModel;
