import { DataTypes } from 'sequelize';

const AdPaymentModel = (sequelize) => {
    const AdPayment = sequelize.define('AdPayment', {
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
        title: {
            type: DataTypes.STRING(200),
            allowNull: false,
            comment: 'Título del anuncio'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Descripción del anuncio'
        },
        duration: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 15,
                max: 90
            },
            comment: 'Duración en días (15-90)'
        },
        targetAudience: {
            type: DataTypes.JSONB,
            defaultValue: {},
            comment: 'Configuración de audiencia objetivo'
        },
        adType: {
            type: DataTypes.STRING(50),
            allowNull: true,
            comment: 'Tipo de anuncio: banner, video, carousel'
        },
        imageUrl: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'URL de la imagen del anuncio'
        },
        linkUrl: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'URL de destino del anuncio'
        },
        callToAction: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'Texto del botón de acción'
        },
        totalPrice: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: 0
            }
        },
        currency: {
            type: DataTypes.STRING(3),
            defaultValue: 'ARS',
            validate: {
                isIn: [['ARS', 'USD']]
            }
        },
        status: {
            type: DataTypes.ENUM('pending', 'approved', 'rejected', 'expired'),
            defaultValue: 'pending'
        },
        mercadoPagoId: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'ID del pago en MercadoPago'
        },
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true
        },
        adsServiceId: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'ID del anuncio en el microservicio ADS'
        }
    }, {
        tableName: 'ad_payments',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['status'] },
            { fields: ['mercado_pago_id'], unique: true },
            { fields: ['created_at'] }
        ]
    });

    return AdPayment;
};

export default AdPaymentModel;