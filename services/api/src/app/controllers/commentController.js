import commentService from '../services/commentService.js';
import { isValidUUID } from '../validators/baseValidator.js';
import { asyncHandler } from '../utils/errorHandler.js';
import dbManager from '../../database/manager.js';

const { Post, Share } = dbManager.models;

class CommentController {
    /**
     * GET /posts/:id/comments - Obtener comentarios de post
     */
    getPostComments = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        
        // Detectar si es post o share
        const [post, share] = await Promise.all([
            Post.findOne({ where: { id, isDeleted: false } }),
            Share.findOne({ where: { id, isDeleted: false } })
        ]);
        
        if (!post && !share) {
            return res.status(404).json({ error: 'Not Found', message: 'Post or share not found' });
        }
        
        let result;
        if (share) {
            result = await commentService.getShareComments(id, parseInt(page), parseInt(limit), currentUserId);
        } else {
            result = await commentService.getPostComments(id, parseInt(page), parseInt(limit), currentUserId);
        }
        
        res.json(result);
    });

    /**
     * GET /shares/:id/comments - Obtener comentarios de share
     */
    getShareComments = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Share not found' });
        }
        
        const share = await Share.findOne({ where: { id, isDeleted: false } });
        if (!share) {
            return res.status(404).json({ error: 'Not Found', message: 'Share not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        const result = await commentService.getShareComments(id, parseInt(page), parseInt(limit), currentUserId);
        res.json(result);
    });

    /**
     * POST /posts/:id/comments - Crear comentario
     */
    createComment = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Post or share not found' });
        }
        
        const { content } = req.body;
        const comment = await commentService.createComment(id, req.user.userId, content);
        
        res.status(201).json(comment);
    });

    /**
     * PATCH /comments/:id - Actualizar comentario
     */
    updateComment = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
        }
        
        const { content } = req.body;
        const comment = await commentService.updateComment(id, req.user.userId, content);
        res.json(comment);
    });

    /**
     * DELETE /comments/:id - Eliminar comentario
     */
    deleteComment = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Comment not found' });
        }
        
        await commentService.deleteComment(id, req.user.userId);
        res.status(204).send();
    });

    /**
     * GET /users/:id/comments - Obtener comentarios de usuario
     */
    getUserComments = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'User not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const result = await commentService.getUserComments(id, parseInt(page), parseInt(limit));
        res.json(result);
    });
}

export default new CommentController();