import { DataTypes } from 'sequelize';

const ContactRequestModel = (sequelize) => {
    const ContactRequest = sequelize.define('ContactRequest', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        senderId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'sender_id'
        },
        receiverId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'receiver_id'
        },
        status: {
            type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
            allowNull: false,
            defaultValue: 'pending'
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        isDeleted: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_deleted'
        }
    }, {
        // Soft delete por defecto
        defaultScope: {
            where: { isDeleted: false }
        },
        scopes: {
            includeDeleted: {
                where: {}
            },
            pending: {
                where: { status: 'pending', isDeleted: false }
            },
            accepted: {
                where: { status: 'accepted', isDeleted: false }
            },
            rejected: {
                where: { status: 'rejected', isDeleted: false }
            }
        },
        tableName: 'contact_requests',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return ContactRequest;
};

export default ContactRequestModel;