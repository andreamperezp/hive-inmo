import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { formatCommentResponse } from '../utils/responseFormatter.js';
import { sequelize } from '../../database/connection.js';
import notificationService from './notificationService.js';

const { Comment, Reaction, User, Post, Share, Community } = dbManager.models;

class CommentService {
    async getShareComments(shareId, page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;
        const { count, rows } = await Comment.findAndCountAll({
            where: { shareId, isDeleted: false },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation']
            }],
            order: [['created_at', 'DESC']],
            limit,
            offset,
            distinct: true
        });

        const commentIds = rows.map(c => c.id);
        const [reactions, replies] = await Promise.all([
            commentIds.length > 0 ? Reaction.findAll({
                where: { commentId: commentIds, isDeleted: false },
                attributes: ['commentId', 'userId', 'type']
            }) : [],
            this._getRepliesForComments(commentIds, currentUserId)
        ]);

        const data = rows.map(comment => {
            const commentReactions = reactions.filter(r => r.commentId === comment.id);
            const userReaction = currentUserId ? commentReactions.find(r => r.userId === currentUserId) : null;
            const commentReplies = replies.filter(r => r.commentId === comment.id);
            
            const formattedComment = formatCommentResponse(comment, comment.author, commentReactions, userReaction);
            formattedComment.replies = commentReplies;
            return formattedComment;
        });

        return {
            rows: data,
            count: count
        };
    }

    async getPostComments(postId, page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;
        const { count, rows } = await Comment.findAndCountAll({
            where: { postId, shareId: null, isDeleted: false },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation']
            }],
            order: [['created_at', 'DESC']],
            limit,
            offset,
            distinct: true
        });

        const commentIds = rows.map(c => c.id);
        const [reactions, replies] = await Promise.all([
            commentIds.length > 0 ? Reaction.findAll({
                where: { commentId: commentIds, isDeleted: false },
                attributes: ['commentId', 'userId', 'type']
            }) : [],
            this._getRepliesForComments(commentIds, currentUserId)
        ]);

        const data = rows.map(comment => {
            const commentReactions = reactions.filter(r => r.commentId === comment.id);
            const userReaction = currentUserId ? commentReactions.find(r => r.userId === currentUserId) : null;
            const commentReplies = replies.filter(r => r.commentId === comment.id);
            
            const formattedComment = formatCommentResponse(comment, comment.author, commentReactions, userReaction);
            formattedComment.replies = commentReplies;
            return formattedComment;
        });

        return {
            rows: data,
            count: count
        };
    }

    async createComment(targetId, userId, content) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(targetId)) throw new Error('Invalid ID format');

        // Verificar si es post o share
        const [post, share] = await Promise.all([
            Post.findOne({ 
                where: { id: targetId, isDeleted: false },
                include: [{ 
                    model: Community, 
                    as: 'community', 
                    attributes: ['name'],
                    required: false 
                }]
            }),
            Share.findOne({ where: { id: targetId, isDeleted: false } })
        ]);

        if (!post && !share) throw new Error('Post, reply or share not found');

        // Validar membresía si es post de comunidad
        if (post?.communityId) {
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

        let commentData;
        if (post) {
            commentData = { postId: targetId };
        } else {
            commentData = { shareId: targetId };
        }
        
        const [comment, user] = await Promise.all([
            Comment.create({ ...commentData, userId, content }),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        // Enviar notificación al autor del post/share
        try {
            const target = post || share;
            if (target && target.userId !== userId) {
                const commenterName = user.firstName + (user.lastName ? ` ${user.lastName}` : '');
                
                // Si es post de comunidad, enviar notificación específica de comunidad
                if (post && post.communityId && post.community) {
                    await notificationService.communityPostComment(
                        target.userId,
                        commenterName,
                        userId,
                        targetId,
                        post.community.name,
                        post.communityId,
                        comment.id
                    );
                } else {
                    // Post normal o share
                    await notificationService.postComment(target.userId, commenterName, userId, targetId, { commentId: comment.id });
                }
            }
        } catch (error) {
            console.error('Error sending comment notification:', error);
        }

        // Formatear comentario (replies ya viene vacío del formatter)
        return formatCommentResponse(comment, user, [], null);
    }

    async updateComment(commentId, userId, content) {
        const comment = await Comment.findOne({ where: { id: commentId, isDeleted: false } });
        if (!comment || comment.userId !== userId) throw new Error('Comment not found or unauthorized');
        
        const [updatedComment, user] = await Promise.all([
            comment.update({ content }),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        return formatCommentResponse(updatedComment, user);
    }

    async deleteComment(commentId, userId) {
        const comment = await Comment.findOne({ where: { id: commentId, isDeleted: false } });
        if (!comment || comment.userId !== userId) throw new Error('Comment not found or unauthorized');
        return await comment.update({ isDeleted: true });
    }

    async getUserComments(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const { count, rows } = await Comment.findAndCountAll({
            where: { userId, isDeleted: false },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation']
            }],
            order: [['created_at', 'DESC']],
            limit,
            offset,
            distinct: true
        });

        const data = rows.map(comment => formatCommentResponse(comment, comment.author));

        return {
            rows: data,
            count: count
        };
    }

    async _getRepliesForComments(commentIds, currentUserId = null) {
        if (commentIds.length === 0) return [];

        // Usar SQL raw para evitar problemas de asociaciones
        const repliesQuery = `
            SELECT 
                r.id, r.comment_id as "commentId", r.user_id as "userId", 
                r.content, r.is_deleted as "isDeleted", 
                r.created_at, r.updated_at,
                u.id as "author.id", u.first_name as "author.firstName", 
                u.last_name as "author.lastName", u.avatar_url as "author.avatarUrl"
            FROM replies r
            INNER JOIN users u ON r.user_id = u.id AND u.is_deleted = false
            WHERE r.comment_id = ANY($1) AND r.is_deleted = false
            ORDER BY r.created_at ASC
        `;

        const rawReplies = await sequelize.query(repliesQuery, {
            bind: [commentIds],
            type: sequelize.QueryTypes.SELECT
        });

        // Obtener reacciones de replies si hay replies
        const replyIds = rawReplies.map(r => r.id);
        const replyReactions = replyIds.length > 0 ? await sequelize.query(`
            SELECT reply_id as "replyId", user_id as "userId", type
            FROM reply_reactions 
            WHERE reply_id = ANY($1) AND is_deleted = false
        `, {
            bind: [replyIds],
            type: sequelize.QueryTypes.SELECT
        }) : [];

        // Formatear replies
        return rawReplies.map(reply => {
            const reactions = replyReactions.filter(r => r.replyId === reply.id);
            const userReaction = currentUserId ? reactions.find(r => r.userId === currentUserId) : null;
            const reactionCounts = reactions.reduce((acc, r) => {
                acc[r.type] = (acc[r.type] || 0) + 1;
                return acc;
            }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

            return {
                id: reply.id,
                commentId: reply.commentId,
                userId: reply.userId,
                content: reply.content,
                isDeleted: reply.isDeleted,
                created_at: reply.created_at,
                updated_at: reply.updated_at,
                author: {
                    id: reply['author.id'],
                    firstName: reply['author.firstName'],
                    lastName: reply['author.lastName'],
                    avatarUrl: reply['author.avatarUrl']
                },
                userReaction: userReaction ? userReaction.type : null,
                reactionCounts,
                reactions: reactions
            };
        });
    }
}

export default new CommentService();