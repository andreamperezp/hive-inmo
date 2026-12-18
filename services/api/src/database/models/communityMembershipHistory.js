import { DataTypes } from 'sequelize';

const CommunityMembershipHistoryModel = (sequelize) => {
    const CommunityMembershipHistory = sequelize.define('CommunityMembershipHistory', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        communityId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'community_id'
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id'
        },
        exitType: {
            type: DataTypes.ENUM('voluntary', 'removed', 'blocked'),
            allowNull: false,
            field: 'exit_type'
        },
        previousRole: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'previous_role'
        },
        exitReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'exit_reason'
        },
        removedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'removed_by'
        },
        exitDate: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'exit_date'
        }
    }, {
        tableName: 'community_membership_history',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return CommunityMembershipHistory;
};

export default CommunityMembershipHistoryModel;
