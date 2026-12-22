import dbManager from '../../database/manager.js';
import { formatReplyResponse } from '../utils/responseFormatter.js';
import notificationService from './notificationService.js';

const { Reply, ReplyReaction, User, Comment, Community, CommunityRequest, CommunityMember } = dbManager.models;

class ReplyService {
    async getCommentReplies(commentId, page = 1, limit = 10, currentUserId = null) {
        // Verificar que el comentario existe
        const comment = await Comment.findOne({ where: { id: commentId, isDeleted: false } });
        if (!comment) throw new Error('Comment not found');

        const offset = (page - 1) * limit;
        const result = await Reply.findAndCountAll({
            where: { commentId, isDeleted: false },
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: ReplyReaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'ASC']],
            limit, offset
        });

        const processedReplies = result.rows.map(reply => {
            const plainReply = reply.get({ plain: true });
            const userReaction = currentUserId ? plainReply.reactions.find(r => r.userId === currentUserId) : null;
            const reactionCounts = plainReply.reactions.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + 1; return acc; }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });
            return { ...plainReply, userReaction: userReaction ? userReaction.type : null, reactionCounts };
        });

        return { rows: processedReplies, count: result.count };
    }

    async createReply(commentId, userId, content) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(commentId)) throw new Error('Invalid comment ID format');

        // Buscar el comentario con sus relaciones apropiadas
        const comment = await Comment.findOne({
            where: { id: commentId, isDeleted: false },
            include: [
                {
                    model: dbManager.models.Post,
                    as: 'post',
                    attributes: ['communityId'],
                    required: false // No requerido porque el comentario podría ser de un share
                },
                {
                    model: dbManager.models.Share,
                    as: 'share',
                    attributes: ['id'],
                    include: [{
                        model: dbManager.models.Post,
                        as: 'post',
                        attributes: ['communityId']
                    }],
                    required: false // No requerido porque el comentario podría ser de un post
                }
            ]
        });
        if (!comment) throw new Error('Comment not found');

        // Validar membresía si el comentario es de un post de comunidad
        let communityId = null;
        if (comment.post?.communityId) {
            communityId = comment.post.communityId;
        } else if (comment.share?.post?.communityId) {
            communityId = comment.share.post.communityId;
        }

        if (communityId) {
            const { Community, CommunityRequest, CommunityMember } = dbManager.models;
            const [community, isMember, isBlocked] = await Promise.all([
                Community.findByPk(communityId, { attributes: ['creatorId'] }),
                CommunityRequest.findOne({ where: { communityId, userId, status: 'approved' } }),
                CommunityMember.findOne({ where: { communityId, userId, status: 'blocked' } })
            ]);

            if (isBlocked) {
                throw new Error('You are blocked from this community');
            }
        }

        const [reply, user] = await Promise.all([
            Reply.create({ commentId, userId, content }),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        // Enviar notificación al autor del comentario
        try {
            if (comment.userId !== userId) {
                const replierName = user.firstName + (user.lastName ? ` ${user.lastName}` : '');
                await notificationService.commentReply(comment.userId, replierName, userId, comment.postId, reply.id);
            }
        } catch (error) {
            console.error('Error sending reply notification:', error);
        }

        return formatReplyResponse(reply, user);
    }

    async updateReply(replyId, userId, content) {
        const reply = await Reply.findOne({ where: { id: replyId, isDeleted: false } });
        if (!reply || reply.userId !== userId) throw new Error('Reply not found or unauthorized');
        
        const [updatedReply, user] = await Promise.all([
            reply.update({ content }),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        return formatReplyResponse(updatedReply, user);
    }

    async deleteReply(replyId, userId) {
        const reply = await Reply.findOne({ where: { id: replyId, isDeleted: false } });
        if (!reply || reply.userId !== userId) throw new Error('Reply not found or unauthorized');
        return await reply.update({ isDeleted: true });
    }

    async getReplyReactions(replyId) {
        // Verificar que el reply existe
        const reply = await Reply.findOne({ where: { id: replyId, isDeleted: false } });
        if (!reply) throw new Error('Reply not found');

        return await ReplyReaction.findAll({
            where: { replyId, isDeleted: false },
            include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
            order: [['created_at', 'DESC']]
        });
    }

    async toggleReplyReaction(replyId, userId, type = 'like') {
        const reply = await Reply.findOne({ where: { id: replyId, isDeleted: false } });
        if (!reply) throw new Error('Reply not found');

        const existingReaction = await ReplyReaction.scope('withDeleted').findOne({ where: { replyId, userId } });

        try {
            if (!existingReaction) {
                return await ReplyReaction.create({ replyId, userId, type, isDeleted: false });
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
                const reaction = await ReplyReaction.scope('withDeleted').findOne({ where: { replyId, userId } });
                if (reaction) return await reaction.update({ type, isDeleted: false });
            }
            throw error;
        }
    }

    async removeReplyReaction(replyId, userId) {
        const [affectedRows] = await ReplyReaction.update({ isDeleted: true }, { where: { replyId, userId, isDeleted: false } });
        if (affectedRows === 0) throw new Error('Reply reaction not found');
        return { success: true };
    }
}

export default new ReplyService();