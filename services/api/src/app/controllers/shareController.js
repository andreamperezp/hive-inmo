import shareService from '../services/shareService.js';
import notificationService from '../services/notificationService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class ShareController {
    /**
     * POST /posts/:id/share - Compartir un post
     */
    sharePost = asyncHandler(async (req, res) => {
        const { id: postId } = req.params;
        const { content, visibility = 'public', linkPreview } = req.body;
        const userId = req.user.userId;

        try {
            const share = await shareService.sharePost(userId, postId, content, visibility, linkPreview);    
            res.status(201).json(share);
        } catch (error) {
            if (error.message === 'Cannot share your own post') {
                return res.status(400).json({
                    error: 'Bad Request',
                    message: 'No puedes compartir tu propio post'
                });
            }
            if (error.message === 'Post already shared') {
                return res.status(409).json({
                    error: 'Conflict',
                    message: 'Ya has compartido este post'
                });
            }
            if (error.message === 'Post not found') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Post no encontrado'
                });
            }
            throw error;
        }
    });

    /**
     * POST /shares/:id/share - Compartir un share
     */
    shareShare = asyncHandler(async (req, res) => {
        const { id: shareId } = req.params;
        const { content, visibility = 'public' } = req.body || {};
        const userId = req.user.userId;

        try {
            const share = await shareService.shareShare(userId, shareId, content, visibility);
            res.status(201).json(share);
        } catch (error) {
            if (error.message === 'Cannot share your own share') {
                return res.status(400).json({
                    error: 'Bad Request',
                    message: 'No puedes compartir tu propio share'
                });
            }
            if (error.message === 'Share already shared') {
                return res.status(409).json({
                    error: 'Conflict',
                    message: 'Ya has compartido este share'
                });
            }
            if (error.message === 'Share not found') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Share no encontrado'
                });
            }
            throw error;
        }
    });

    /**
     * GET /users/:id/shares - Obtener shares de un usuario
     */
    getUserShares = asyncHandler(async (req, res) => {
        const { id: userId } = req.params;
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;

        const result = await shareService.getUserShares(userId, page, limit, currentUserId);

        res.status(200).json(result);
    });

    /**
     * GET /profile/me/shares - Obtener mis shares
     */
    getMyShares = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page = 1, limit = 10 } = req.query;

        const result = await shareService.getUserShares(userId, page, limit, userId);

        res.status(200).json(result);
    });

    /**
     * DELETE /shares/:id - Eliminar share
     */
    deleteShare = asyncHandler(async (req, res) => {
        const { id: shareId } = req.params;
        const userId = req.user.userId;

        try {
            const result = await shareService.deleteShare(shareId, userId);
            res.status(200).json(result);
        } catch (error) {
            if (error.message === 'Share not found') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Share no encontrado'
                });
            }
            if (error.message === 'Not authorized to delete this share') {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'No tienes permisos para eliminar este share'
                });
            }
            throw error;
        }
    });

    /**
     * PATCH /shares/:id - Actualizar share
     */
    updateShare = asyncHandler(async (req, res) => {
        const { id: shareId } = req.params;
        const { content, visibility } = req.body;
        const userId = req.user.userId;

        try {
            const share = await shareService.updateShare(shareId, userId, { content, visibility });
            res.status(200).json(share);
        } catch (error) {
            if (error.message === 'Share not found') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Share no encontrado'
                });
            }
            if (error.message === 'Not authorized to update this share') {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'No tienes permisos para actualizar este share'
                });
            }
            throw error;
        }
    });

    /**
     * GET /shares/:id - Obtener share específico
     */
    getShare = asyncHandler(async (req, res) => {
        const { id: shareId } = req.params;

        try {
            const share = await shareService.getShareById(shareId);
            res.status(200).json(share);
        } catch (error) {
            if (error.message === 'Share not found') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Share no encontrado'
                });
            }
            throw error;
        }
    });
}

export default new ShareController();