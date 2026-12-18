import replyService from '../services/replyService.js';
import notificationService from '../services/notificationService.js';
import { isValidUUID } from '../validators/baseValidator.js';

class ReplyController {
    /**
     * GET /comments/:id/replies - Get comment replies
     */
    async getCommentReplies(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
            }
            
            const { page = 1, limit = 10 } = req.query;
            const currentUserId = req.user ? req.user.userId : null;
            const result = await replyService.getCommentReplies(id, parseInt(page), parseInt(limit), currentUserId);
            res.json(result);
        } catch (error) {
            console.error('Get comment replies error:', error);
            if (error.message === 'Comment not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to get replies' });
        }
    }

    /**
     * POST /comments/:id/replies - Create reply
     */
    async createReply(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
            }
            
            const { content } = req.body;
            const reply = await replyService.createReply(id, req.user.userId, content);
            
            // Enviar notificación al autor del comentario
            if (reply.comment && reply.user) {
                notificationService.commentReply(
                    reply.comment.userId,
                    `${reply.user.firstName} ${reply.user.lastName}`,
                    req.user.userId,
                    reply.comment.postId || reply.comment.shareId,
                    reply.id
                );
            }
            
            res.status(201).json(reply);
        } catch (error) {
            console.error('Create reply error:', error);
            if (error.message === 'Comment not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to create reply' });
        }
    }

    /**
     * PATCH /replies/:id - Update reply
     */
    async updateReply(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Reply not found' });
            }
            
            const { content } = req.body;
            const reply = await replyService.updateReply(id, req.user.userId, content);
            res.json(reply);
        } catch (error) {
            console.error('Update reply error:', error);
            if (error.message.includes('not found') || error.message.includes('unauthorized')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to update reply' });
        }
    }

    /**
     * DELETE /replies/:id - Delete reply
     */
    async deleteReply(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Reply not found' });
            }
            
            await replyService.deleteReply(id, req.user.userId);
            res.status(204).send();
        } catch (error) {
            console.error('Delete reply error:', error);
            if (error.message.includes('not found') || error.message.includes('unauthorized')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to delete reply' });
        }
    }

    /**
     * GET /replies/:id/reactions - Get reply reactions
     */
    async getReplyReactions(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Reply not found' });
            }
            
            const reactions = await replyService.getReplyReactions(id);
            res.json(reactions);
        } catch (error) {
            console.error('Get reply reactions error:', error);
            if (error.message === 'Reply not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to get reply reactions' });
        }
    }

    /**
     * PUT /replies/:id/reactions - Toggle reply reaction
     */
    async toggleReplyReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Reply not found' });
            }
            
            const { type = 'like' } = req.body;
            const reaction = await replyService.toggleReplyReaction(id, req.user.userId, type);
            res.json(reaction);
        } catch (error) {
            console.error('Toggle reply reaction error:', error);
            if (error.message === 'Reply not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to toggle reply reaction' });
        }
    }

    /**
     * DELETE /replies/:id/reactions - Remove reply reaction
     */
    async removeReplyReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Reply not found' });
            }
            
            await replyService.removeReplyReaction(id, req.user.userId);
            res.status(204).send();
        } catch (error) {
            console.error('Remove reply reaction error:', error);
            if (error.message.includes('not found')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to remove reply reaction' });
        }
    }
}

export default new ReplyController();