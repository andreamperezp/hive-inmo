import postService from '../services/postService.js';
import notificationService from '../services/notificationService.js';
import { isValidUUID } from '../validators/baseValidator.js';
import { asyncHandler } from '../utils/errorHandler.js';

class PostController {
    /**
     * POST /posts - Crear nuevo post
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    createPost = asyncHandler(async (req, res) => {
        const { content, mediaFile, visibility, communityId, linkPreview } = req.body;
        const post = await postService.createPost(req.user.userId, { content, mediaFile, visibility, communityId, linkPreview });
        res.status(201).json(post);
    });

    /**
     * PATCH /posts/:id - Actualizar post existente
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    updatePost = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
        }
        
        const { content, mediaFile, visibility, communityId, removeMedia, linkPreview } = req.body;
        const post = await postService.updatePost(id, req.user.userId, { content, mediaFile, visibility, communityId, removeMedia, linkPreview });
        res.json(post);
    });

    /**
     * DELETE /posts/:id - Eliminar post (soft delete)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    deletePost = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
        }
        
        await postService.deletePost(id, req.user.userId);
        res.status(204).send();
    });

    /**
     * GET /posts/:id - Obtener post por ID
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getPost = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
        }
        
        const post = await postService.getPostById(id);
        if (!post) {
            return res.status(404).json({ error: 'Not Found', message: 'Post not found' });
        }
        res.json(post);
    });

    /**
     * GET /users/:id/posts - Obtener posts de un usuario específico
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getUserPosts = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'User not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        const result = await postService.getUserPosts(id, parseInt(page), parseInt(limit), currentUserId);
        res.json(result);
    });

    /**
     * GET /posts - Obtener todos los posts (feed público)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getAllPosts = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        const result = await postService.getAllPosts(parseInt(page), parseInt(limit), currentUserId);
        res.json(result);
    });

    /**
     * GET /feed - Obtener feed público
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getFeed = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        const result = await postService.getFeed(parseInt(page), parseInt(limit), currentUserId);
        res.json(result);
    });

    /**
     * GET /users/:id/feed - Obtener feed de usuario específico
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getUserFeed = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'User not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        const result = await postService.getUserFeed(id, parseInt(page), parseInt(limit), currentUserId);
        res.json(result);
    });

    /**
     * GET /users/:id/reactions - Obtener reacciones de usuario
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getUserReactions = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        if (!isValidUUID(id)) {
            return res.status(404).json({ error: 'Not Found', message: 'User not found' });
        }
        
        const { page = 1, limit = 10 } = req.query;
        const result = await postService.getUserReactions(id, parseInt(page), parseInt(limit));
        res.json(result);
    });

}

export default new PostController();