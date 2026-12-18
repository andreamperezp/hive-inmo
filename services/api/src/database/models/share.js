import { DataTypes } from 'sequelize';

const ShareModel = (sequelize) => {
    const Share = sequelize.define('Share', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            comment: 'Usuario que comparte el post'
        },
        postId: {
            type: DataTypes.UUID,
            allowNull: true,
            comment: 'Post original que se comparte'
        },
        replyId: {
            type: DataTypes.UUID,
            allowNull: true,
            comment: 'Reply que se comparte'
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Contenido opcional al compartir'
        },
        visibility: {
            type: DataTypes.ENUM('public', 'private', 'connections'),
            defaultValue: 'public',
            allowNull: false
        },
        isDeleted: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        approvalStatus: {
            type: DataTypes.ENUM('approved', 'rejected'),
            allowNull: false,
            defaultValue: 'approved',
            field: 'approval_status'
        },
        linkPreviewUrl: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'link_preview_url'
        },
        linkPreviewTitle: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'link_preview_title'
        },
        linkPreviewDescription: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'link_preview_description'
        },
        linkPreviewImage: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'link_preview_image'
        },
        linkPreviewFavicon: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'link_preview_favicon'
        },
        linkPreviewDomain: {
            type: DataTypes.STRING,
            allowNull: true,
            field: 'link_preview_domain'
        }
    }, {
        tableName: 'shares',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: {
            where: { isDeleted: false }
        },
        scopes: {
            includeDeleted: {
                where: {}
            }
        }
    });

    return Share;
};

export default ShareModel;