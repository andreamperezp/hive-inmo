import { DataTypes } from 'sequelize';

export default (sequelize) => {
    const ModerationAction = sequelize.define('ModerationAction', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        adminId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'admin_id'
        },
        targetType: {
            type: DataTypes.ENUM('post', 'comment', 'reply', 'user', 'share'),
            allowNull: false,
            field: 'target_type'
        },
        targetId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'target_id'
        },
        action: {
            type: DataTypes.ENUM('delete', 'suspend', 'approve', 'reject', 'edit', 'hide', 'force_logout', 'profile_update', 'warning_sent'),
            allowNull: false
        },
        reason: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'moderation_actions',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return ModerationAction;
};