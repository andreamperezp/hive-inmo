import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { formatShareResponse } from '../utils/responseFormatter.js';
import notificationService from './notificationService.js';

const { Share, Post, User, Role, Reaction, Community, CommunityMember } = dbManager.models;

class ShareService {
    async sharePost(userId, postId, content = null, visibility = 'public', linkPreview = null) {

        // Buscar post con información de comunidad
        const post = await Post.findOne({
            where: { id: postId, isDeleted: false },
            include: [{
                model: Community, as: 'community',
                attributes: ['id', 'name', 'visibility'],
                required: false
            }]
        });
        if (!post) {
            throw new Error('Post not found');
        }
        // Si el post es de una comunidad privada, el share debe ser privado
        if (post.communityId && post.community && post.community.visibility === 'private') {
            visibility = 'private';
        }

        // Validar membresía si es post de comunidad
        if (post.communityId) {
            const { CommunityRequest } = dbManager.models;

            // Verificar si es creador o administrador
            const community = await Community.findByPk(post.communityId);
            const isCreatorOrAdmin = community && (community.creatorId === userId ||
                await CommunityMember.findOne({ where: { communityId: post.communityId, userId, role: 'admin' } }));

            if (!isCreatorOrAdmin) {
                const [isMember, isBlocked] = await Promise.all([
                    CommunityRequest.findOne({ where: { communityId: post.communityId, userId, status: 'approved' } }),
                    CommunityMember.findOne({ where: { communityId: post.communityId, userId, status: 'blocked' } })
                ]);

                if (isBlocked) {
                    throw new Error('You are blocked from this community');
                }

            }
        }

        // Buscar user y author por separado
        const [user, author] = await Promise.all([
            User.findByPk(userId, { attributes: ['firstName', 'lastName'] }),
            User.findByPk(post.userId, { attributes: ['id', 'firstName', 'lastName'] })
        ]);

        // Agregar author al post
        post.author = author;

        const shareData = { userId, postId, content, visibility };

        if (linkPreview) {
            shareData.linkPreviewUrl = linkPreview.url || null;
            shareData.linkPreviewTitle = linkPreview.title || null;
            shareData.linkPreviewDescription = linkPreview.description || null;
            shareData.linkPreviewImage = linkPreview.image || null;
            shareData.linkPreviewFavicon = linkPreview.favicon || null;
            shareData.linkPreviewDomain = linkPreview.domain || null;
        }

        const share = await Share.create(shareData);

        // Enviar notificación al autor del post original
        try {
            if (post.author && post.author.id !== userId) {
                const sharerName = user.firstName + (user.lastName ? ` ${user.lastName}` : '');

                // Si es post de comunidad, enviar notificación específica de comunidad
                if (post.communityId && post.community) {
                    await notificationService.communityPostShare(
                        post.author.id,
                        sharerName,
                        userId,
                        postId,
                        post.community.name,
                        post.communityId
                    );
                } else {
                    // Post normal
                    await notificationService.postShare(post.author.id, sharerName, userId, postId, { shareId: share.id });
                }
            }
        } catch (error) {
            console.error('Error sending share notification:', error);
        }

        // Obtener share con formato consistente
        const shareWithIncludes = await Share.findByPk(share.id, {
            include: this._getShareIncludes()
        });

        const processedShare = await this._processSharesWithReactions([shareWithIncludes], userId);
        return processedShare[0];
    }

    async shareShare(userId, shareId, content = null, visibility = 'public') {
        const originalShare = await Share.findByPk(shareId, {
            include: [{ model: User, as: 'user' }, { model: Post, as: 'post' }]
        });

        if (!originalShare) {
            throw new Error('Share not found');
        }

        // Crear nuevo share del post original (no del share)
        const share = await Share.create({
            userId,
            postId: originalShare.postId,
            content,
            visibility
        });

        const shareWithIncludes = await Share.findByPk(share.id, {
            include: this._getShareIncludes()
        });

        const processedShare = await this._processSharesWithReactions([shareWithIncludes], userId);
        return processedShare[0];
    }

    async getShareById(shareId) {
        const share = await Share.findByPk(shareId, {
            include: [
                {
                    model: User, as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                    include: [{ model: Role, as: 'role', attributes: ['key'] }]
                },
                {
                    model: Post, as: 'post',
                    include: [{
                        model: User, as: 'author',
                        attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                        include: [{ model: Role, as: 'role', attributes: ['key'] }]
                    }]
                }
            ]
        });

        if (!share) {
            throw new Error('Share not found');
        }

        return share;
    }

    async getUserShares(userId, page = 1, limit = 10, currentUserId = null, communityIds = []) {
        const offset = (page - 1) * limit;

        // Verificar si el usuario que hace la petición es contacto del dueño del feed
        let isContact = false;
        if (currentUserId && currentUserId !== userId) {
            const { Contact } = dbManager.models;
            const contact = await Contact.findOne({
                where: {
                    [Op.or]: [
                        { userId: currentUserId, contactId: userId },
                        { userId, contactId: currentUserId }
                    ]
                }
            });
            isContact = !!contact;
        }

        // Construir condiciones de visibilidad
        const visibilityConditions = [];

        // Siempre mostrar shares públicos
        visibilityConditions.push({ visibility: 'public' });

        // Si es el dueño del feed o es contacto, mostrar shares privados también
        if (currentUserId === userId || isContact) {
            visibilityConditions.push({ visibility: 'private' });
        }

        // Obtener IDs de comunidades privadas para excluir posts de esas comunidades
        const privateCommunities = await Community.findAll({
            where: { visibility: 'private' },
            attributes: ['id']
        });
        const privateCommunityIds = privateCommunities.map(c => c.id);

        const whereCondition = {
            userId,
            approvalStatus: 'approved',
            [Op.or]: visibilityConditions
        };

        const { count, rows } = await Share.findAndCountAll({
            where: whereCondition,
            include: this._getShareIncludes(),
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        // Filtrar shares de posts de comunidades privadas
        const filteredRows = privateCommunityIds.length > 0
            ? rows.filter(share => !share.post?.communityId || !privateCommunityIds.includes(share.post.communityId))
            : rows;

        const processedShares = await this._processSharesWithReactions(filteredRows, currentUserId, communityIds);

        return {
            shares: processedShares,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: filteredRows.length,
                pages: Math.ceil(filteredRows.length / limit)
            }
        };
    }

    async updateShare(shareId, userId, updateData) {
        const share = await Share.findByPk(shareId);

        if (!share) {
            throw new Error('Share not found');
        }

        if (share.userId !== userId) {
            throw new Error('Not authorized to update this share');
        }

        // Filtrar solo campos permitidos
        const allowedFields = {};
        if (updateData.content !== undefined) allowedFields.content = updateData.content;
        if (updateData.visibility !== undefined) allowedFields.visibility = updateData.visibility;

        await share.update(allowedFields);

        // Retornar share actualizado con formato completo
        const updatedShare = await Share.findByPk(shareId, {
            include: this._getShareIncludes()
        });

        const processedShare = await this._processSharesWithReactions([updatedShare], userId);
        return processedShare[0];
    }

    async deleteShare(shareId, userId) {
        const share = await Share.findByPk(shareId);

        if (!share) {
            throw new Error('Share not found');
        }

        if (share.userId !== userId) {
            throw new Error('Not authorized to delete this share');
        }

        await share.update({ isDeleted: true });
        return { message: 'Share deleted successfully' };
    }

    async getSharesForFeed(page = 1, limit = 10, currentUserId = null, communityIds = []) {
        const offset = (page - 1) * limit;

        // Verificar si hay usuario autenticado y obtener sus contactos
        let contactIds = [];
        if (currentUserId) {
            const { Contact } = dbManager.models;
            const contacts = await Contact.findAll({
                where: {
                    [Op.or]: [
                        { userId: currentUserId },
                        { contactId: currentUserId }
                    ]
                },
                attributes: ['userId', 'contactId']
            });

            contactIds = contacts.map(c =>
                c.userId === currentUserId ? c.contactId : c.userId
            );
        }

        // Construir condiciones de visibilidad
        const visibilityConditions = [
            { visibility: 'public' } // Siempre mostrar públicos
        ];

        // Si está autenticado, mostrar shares 'connections' de sus contactos
        if (currentUserId && contactIds.length > 0) {
            visibilityConditions.push({
                visibility: 'connections',
                userId: { [Op.in]: contactIds }
            });
        }

        // IMPORTANTE: Shares 'private' NO se muestran en feed general
        // Solo se muestran en perfiles de usuario cuando eres contacto

        // Obtener IDs de comunidades privadas para excluir posts de esas comunidades
        const privateCommunities = await Community.findAll({
            where: { visibility: 'private' },
            attributes: ['id']
        });
        const privateCommunityIds = privateCommunities.map(c => c.id);

        const whereClause = {
            approvalStatus: 'approved',
            [Op.and]: [
                { visibility: { [Op.ne]: 'private' } }, // Excluir shares privados
                { [Op.or]: visibilityConditions }
            ]
        };

        const { count, rows } = await Share.findAndCountAll({
            where: whereClause,
            include: this._getShareIncludes(),
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        // Filtrar shares de posts de comunidades privadas
        const filteredRows = privateCommunityIds.length > 0
            ? rows.filter(share => !share.post?.communityId || !privateCommunityIds.includes(share.post.communityId))
            : rows;

        const processedShares = await this._processSharesWithReactions(filteredRows, currentUserId, communityIds);

        return {
            shares: processedShares,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: filteredRows.length,
                pages: Math.ceil(filteredRows.length / limit)
            }
        };
    }

    // Métodos helper privados
    _getShareIncludes() {
        return [
            {
                model: User, as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                include: [{ model: Role, as: 'role', attributes: ['key'] }]
            },
            {
                model: Post, as: 'post',
                include: [
                    {
                        model: User, as: 'author',
                        attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                        include: [{ model: Role, as: 'role', attributes: ['key'] }]
                    },
                    {
                        model: Community, as: 'community',
                        attributes: ['id', 'name'],
                        required: false
                    }
                ]
            }
        ];
    }



    async _processSharesWithReactions(shares, currentUserId, communityIds = []) {
        if (shares.length === 0) return [];

        // Obtener reacciones de los shares
        const shareReactions = await Reaction.findAll({
            where: {
                shareId: shares.map(s => s.id),
                isDeleted: false
            },
            attributes: ['shareId', 'userId', 'type']
        });

        // Obtener reacciones de los posts originales
        const postIds = shares.map(s => s.post.id);
        const postReactions = await Reaction.findAll({
            where: {
                postId: postIds,
                isDeleted: false
            },
            attributes: ['postId', 'userId', 'type']
        });

        return shares.map(share => {
            const plainShare = share.get({ plain: true });
            const userShareReaction = currentUserId ?
                shareReactions.find(r => r.shareId === share.id && r.userId === currentUserId) : null;

            const reactionCounts = shareReactions
                .filter(r => r.shareId === share.id)
                .reduce((acc, reaction) => {
                    acc[reaction.type] = (acc[reaction.type] || 0) + 1;
                    return acc;
                }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

            // Calcular reactionCounts del post original
            const postReactionCounts = postReactions
                .filter(r => r.postId === plainShare.post.id)
                .reduce((acc, reaction) => {
                    acc[reaction.type] = (acc[reaction.type] || 0) + 1;
                    return acc;
                }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

            // Obtener userReaction del post original
            const postUserReaction = currentUserId ?
                postReactions.find(r => r.postId === plainShare.post.id && r.userId === currentUserId) : null;

            const isMember = plainShare.post.communityId ? communityIds.includes(plainShare.post.communityId) : false;

            // Formatear como feed item con estructura consistente
            const response = {
                id: plainShare.id,
                userId: plainShare.userId,
                communityId: null,
                statusMember: isMember,
                content: plainShare.content,
                mediaUrl: null,
                visibility: plainShare.visibility,
                isDeleted: false,
                created_at: plainShare.created_at,
                updated_at: plainShare.updated_at,
                author: {
                    id: plainShare.user.id,
                    firstName: plainShare.user.firstName,
                    lastName: plainShare.user.lastName,
                    avatarUrl: plainShare.user.avatarUrl
                },
                reactions: shareReactions.filter(r => r.shareId === share.id),
                type: 'share',
                userReaction: userShareReaction ? userShareReaction.type : null,
                reactionCounts,
                comments: [],
                sharedPost: {
                    id: plainShare.post.id,
                    communityId: plainShare.post.communityId || null,
                    communityName: plainShare.post.community?.name || null,
                    statusMember: isMember,
                    content: plainShare.post.content,
                    mediaUrl: plainShare.post.mediaUrl,
                    created_at: plainShare.post.created_at,
                    author: {
                        id: plainShare.post.author.id,
                        firstName: plainShare.post.author.firstName,
                        lastName: plainShare.post.author.lastName,
                        avatarUrl: plainShare.post.author.avatarUrl
                    },
                    userReaction: postUserReaction ? postUserReaction.type : null,
                    reactionCounts: postReactionCounts
                }
            };

            // Link preview del SHARE (nivel raíz)
            if (plainShare.linkPreviewUrl) {
                response.linkPreview = {
                    url: plainShare.linkPreviewUrl,
                    title: plainShare.linkPreviewTitle,
                    description: plainShare.linkPreviewDescription,
                    image: plainShare.linkPreviewImage,
                    favicon: plainShare.linkPreviewFavicon,
                    domain: plainShare.linkPreviewDomain
                };
            }

            // Link preview del POST ORIGINAL (dentro de sharedPost)
            if (plainShare.post.linkPreviewUrl) {
                response.sharedPost.linkPreview = {
                    url: plainShare.post.linkPreviewUrl,
                    title: plainShare.post.linkPreviewTitle,
                    description: plainShare.post.linkPreviewDescription,
                    image: plainShare.post.linkPreviewImage,
                    favicon: plainShare.post.linkPreviewFavicon,
                    domain: plainShare.post.linkPreviewDomain
                };
            }

            return response;
        });
    }
}

export default new ShareService();