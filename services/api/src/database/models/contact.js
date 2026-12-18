import { DataTypes } from 'sequelize';

const ContactModel = (sequelize) => {
    const Contact = sequelize.define('Contact', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id'
        },
        contactId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'contact_id'
        },
        connectedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            field: 'connected_at'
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
            }
        },
        tableName: 'contacts',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return Contact;
};

export default ContactModel;