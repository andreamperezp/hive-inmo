import { DataTypes } from 'sequelize';

const PaymentProofModel = (sequelize) => {
    const PaymentProof = sequelize.define('PaymentProof', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        paymentId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'payments',
                key: 'id'
            }
        },
        fileUrl: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        reviewedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        reviewedAt: {
            type: DataTypes.DATE,
            allowNull: true
        },
        rejectionReason: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'payment_proofs',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['payment_id'] },
            { fields: ['reviewed_by'] },
            { fields: ['reviewed_at'] }
        ]
    });

    return PaymentProof;
};

export default PaymentProofModel;
