import { DataTypes } from 'sequelize';

const ProcessedWebhookModel = (sequelize) => {
    const ProcessedWebhook = sequelize.define('ProcessedWebhook', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        externalEventId: {
            type: DataTypes.STRING,
            allowNull: false,
            comment: 'External platform event ID'
        },
        provider: {
            type: DataTypes.STRING(50),
            allowNull: false,
            comment: 'mercadopago, stripe, etc'
        },
        eventType: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        payload: {
            type: DataTypes.JSONB,
            defaultValue: {}
        },
        processedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    }, {
        tableName: 'processed_webhooks',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['external_event_id'], unique: true },
            { fields: ['provider'] },
            { fields: ['processed_at'] }
        ]
    });

    return ProcessedWebhook;
};

export default ProcessedWebhookModel;
