import reactionService from '../services/reactionService.js';
import notificationService from '../services/notificationService.js';
import { isValidUUID } from '../validators/baseValidator.js';

class ReactionController {
    /**
     * GET /posts/:id/reactions - Get post reactions
     */
    async getPostReactions(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
            }
            
            const reactions = await reactionService.getPostReactions(id);
            res.json(reactions);
        } catch (error) {
            console.error('Get post reactions error:', error);
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to get reactions' });
        }
    }

    /**
     * PUT /posts/:id/reactions - Toggle post reaction
     */
    async togglePostReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
            }
            
            const { type = 'like' } = req.body;
            const reaction = await reactionService.togglePostReaction(id, req.user.userId, type);
            
            // Enviar notificación si se creó una nueva reacción
            if (reaction.created && reaction.post && reaction.user) {
                // Si es post de comunidad, enviar notificación específica de comunidad
                if (reaction.post.communityId && reaction.post.community) {
                    notificationService.communityPostLike(
                        reaction.post.userId,
                        `${reaction.user.firstName} ${reaction.user.lastName}`,
                        req.user.userId,
                        id,
                        reaction.post.community.name,
                        reaction.post.communityId
                    );
                } else {
                    // Post normal
                    notificationService.postLike(
                        reaction.post.userId,
                        `${reaction.user.firstName} ${reaction.user.lastName}`,
                        req.user.userId,
                        id
                    );
                }
            }
            
            res.json(reaction);
        } catch (error) {
            console.error('Toggle post reaction error:', error);
            if (error.message === 'Post not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            // Send the actual error message instead of generic one
            res.status(500).json({ error: 'Internal Server Error', message: error.message });
        }
    }

    /**
     * DELETE /posts/:id/reactions - Remove post reaction
     */
    async removePostReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
            }
            
            await reactionService.removePostReaction(id, req.user.userId);
            res.status(204).send();
        } catch (error) {
            console.error('Remove post reaction error:', error);
            if (error.message.includes('not found')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            // Send the actual error message instead of generic one
            res.status(500).json({ error: 'Internal Server Error', message: error.message });
        }
    }

    /**
     * GET /comments/:id/reactions - Get comment reactions
     */
    async getCommentReactions(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
            }
            
            const reactions = await reactionService.getCommentReactions(id);
            res.json(reactions);
        } catch (error) {
            console.error('Get comment reactions error:', error);
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to get reactions' });
        }
    }

    /**
     * PUT /comments/:id/reactions - Toggle comment reaction
     */
    async toggleCommentReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
            }
            
            const { type = 'like' } = req.body;
            const reaction = await reactionService.toggleCommentReaction(id, req.user.userId, type);
            res.json(reaction);
        } catch (error) {
            console.error('Toggle comment reaction error:', error);
            if (error.message === 'Comment not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to toggle comment reaction' });
        }
    }

    /**
     * DELETE /comments/:id/reactions - Remove comment reaction
     */
    async removeCommentReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
            }
            
            await reactionService.removeCommentReaction(id, req.user.userId);
            res.status(204).send();
        } catch (error) {
            console.error('Remove comment reaction error:', error);
            if (error.message.includes('not found')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to remove comment reaction' });
        }
    }

    /**
     * GET /shares/:id/reactions - Get share reactions
     */
    async getShareReactions(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Share not found' });
            }
            
            const reactions = await reactionService.getShareReactions(id);
            res.json(reactions);
        } catch (error) {
            console.error('Get share reactions error:', error);
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to get reactions' });
        }
    }

    /**
     * PUT /shares/:id/reactions - Toggle share reaction
     */
    async toggleShareReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Share not found' });
            }
            
            const { type = 'like' } = req.body;
            const reaction = await reactionService.toggleShareReaction(id, req.user.userId, type);
            res.json(reaction);
        } catch (error) {
            console.error('Toggle share reaction error:', error);
            if (error.message === 'Share not found') {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to toggle reaction' });
        }
    }

    /**
     * DELETE /shares/:id/reactions - Remove share reaction
     */
    async removeShareReaction(req, res) {
        try {
            const { id } = req.params;
            
            if (!isValidUUID(id)) {
                return res.status(404).json({ error: 'Not Found', message: 'Share not found' });
            }
            
            await reactionService.removeShareReaction(id, req.user.userId);
            res.status(204).send();
        } catch (error) {
            console.error('Remove share reaction error:', error);
            if (error.message.includes('not found')) {
                return res.status(404).json({ error: 'Not Found', message: error.message });
            }
            res.status(500).json({ error: 'Internal Server Error', message: 'Failed to remove reaction' });
        }
    }
}

export default new ReactionController();