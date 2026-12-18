import dbManager from '../../database/manager.js';
import notificationService from './notificationService.js';

const { Reaction, Post, Comment, Share, User, Community } = dbManager.models;

class ReactionService {
    async getPostReactions(postId) {
        return await Reaction.findAll({
            where: { postId },
            include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
            order: [['created_at', 'DESC']]
        });
    }

    async getCommentReactions(commentId) {
        return await Reaction.findAll({
            where: { commentId },
            include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
            order: [['created_at', 'DESC']]
        });
    }

    async getShareReactions(shareId) {
        return await Reaction.findAll({
            where: { shareId },
            include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
            order: [['created_at', 'DESC']]
        });
    }

    async togglePostReaction(postId, userId, type = 'like') {
        const post = await Post.findOne({
            where: { id: postId, isDeleted: false }
        });
        if (!post) throw new Error('Post not found');
        
        // Validar membresía si es post de comunidad
        if (post.communityId) {
            const { CommunityRequest, CommunityMember } = dbManager.models;
            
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
                
                if (!isMember) {
                    throw new Error('User is not a member of this community');
                }
            }
        }
        
        // Obtener datos de comunidad si existe para notificaciones
        let community = null;
        if (post.communityId) {
            community = await Community.findByPk(post.communityId, { attributes: ['name'] });
        }

        const existingReaction = await Reaction.findOne({ where: { postId, userId }, paranoid: false });

        try {
            if (!existingReaction) {
                const reaction = await Reaction.create({ postId, userId, type, isDeleted: false });
                
                // Enviar notificación al autor del post
                await this._sendPostLikeNotification(post, userId, community);
                
                return reaction;
            }
            if (existingReaction.isDeleted) {
                const reaction = await existingReaction.update({ type, isDeleted: false });
                
                // Enviar notificación al autor del post
                await this._sendPostLikeNotification(post, userId, community);
                
                return reaction;
            }
            if (existingReaction.type === type) {
                return await existingReaction.update({ isDeleted: true });
            }
            return await existingReaction.update({ type });
        } catch (error) {
            if (error.name === 'SequelizeUniqueConstraintError') {
                const reaction = await Reaction.findOne({ where: { postId, userId }, paranoid: false });
                if (reaction) return await reaction.update({ type, isDeleted: false });
            }
            throw error;
        }
    }

    async _sendPostLikeNotification(post, userId, community = null) {
        try {
            if (post.userId !== userId) {
                const user = await User.findByPk(userId, { attributes: ['firstName', 'lastName'] });
                const likerName = user.firstName + (user.lastName ? ` ${user.lastName}` : '');
                
                // Si es post de comunidad, enviar notificación específica de comunidad
                if (post.communityId && community) {
                    await notificationService.communityPostLike(
                        post.userId,
                        likerName,
                        userId,
                        post.id,
                        community.name,
                        post.communityId
                    );
                } else {
                    // Post normal
                    await notificationService.postLike(post.userId, likerName, userId, post.id);
                }
            }
        } catch (error) {
            console.error('Error sending like notification:', error);
        }
    }

    async removePostReaction(postId, userId) {
        const [affectedRows] = await Reaction.update({ isDeleted: true }, { where: { postId, userId, isDeleted: false } });
        if (affectedRows === 0) throw new Error('Reaction not found');
        return { success: true };
    }

    async toggleCommentReaction(commentId, userId, type = 'like') {
        const comment = await Comment.findOne({ where: { id: commentId, isDeleted: false } });
        if (!comment) throw new Error('Comment not found');

        const existingReaction = await Reaction.findOne({ where: { commentId, userId }, paranoid: false });

        try {
            if (!existingReaction) {
                return await Reaction.create({ commentId, userId, type, isDeleted: false });
            }
            if (existingReaction.isDeleted) {
                return await existingReaction.update({ type, isDeleted: false });
            }
            if (existingReaction.type === type) {
                return await existingReaction.update({ isDeleted: true });
            }
            return await existingReaction.update({ type });
        } catch (error) {
            if (error.name === 'SequelizeUniqueConstraintError') {
                const reaction = await Reaction.findOne({ where: { commentId, userId }, paranoid: false });
                if (reaction) return await reaction.update({ type, isDeleted: false });
            }
            throw error;
        }
    }

    async removeCommentReaction(commentId, userId) {
        const [affectedRows] = await Reaction.update({ isDeleted: true }, { where: { commentId, userId, isDeleted: false } });
        if (affectedRows === 0) throw new Error('Comment reaction not found');
        return { success: true };
    }

    async toggleShareReaction(shareId, userId, type = 'like') {
        const share = await Share.findOne({ where: { id: shareId, isDeleted: false } });
        if (!share) throw new Error('Share not found');

        const existingReaction = await Reaction.findOne({ where: { shareId, userId }, paranoid: false });

        try {
            if (!existingReaction) {
                return await Reaction.create({ shareId, userId, type, isDeleted: false });
            }
            if (existingReaction.isDeleted) {
                return await existingReaction.update({ type, isDeleted: false });
            }
            if (existingReaction.type === type) {
                return await existingReaction.update({ isDeleted: true });
            }
            return await existingReaction.update({ type });
        } catch (error) {
            if (error.name === 'SequelizeUniqueConstraintError') {
                const reaction = await Reaction.findOne({ where: { shareId, userId }, paranoid: false });
                if (reaction) return await reaction.update({ type, isDeleted: false });
            }
            throw error;
        }
    }

    async removeShareReaction(shareId, userId) {
        const [affectedRows] = await Reaction.update({ isDeleted: true }, { where: { shareId, userId, isDeleted: false } });
        if (affectedRows === 0) throw new Error('Share reaction not found');
        return { success: true };
    }
}

export default new ReactionService();