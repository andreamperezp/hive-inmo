import { Router } from 'express';
import postController from '../controllers/postController.js';
import commentController from '../controllers/commentController.js';
import userController from '../controllers/userController.js';
import profileController from '../controllers/profileController.js';
import { validateUserId } from '../validators/profileValidators.js';
import { optionalAuth, authenticateToken } from '../middlewares/auth.js';


const router = Router();

// User
router.get('/', userController.getUsers);
// User for chat - Endpoint específico con autenticación
router.get('/get-users-chat', userController.getUserForChat);
// Admins for chat - Endpoint para obtener todos los admins
router.get('/get-admins-chat', userController.getAdminsForChat);
// User posts
router.get('/:id/posts', optionalAuth, postController.getUserPosts);
// User comments
router.get('/:id/comments', commentController.getUserComments);
// User reactions
router.get('/:id/reactions', postController.getUserReactions);
// User profile (public access)
router.get('/:id/profile', 
    authenticateToken,
    validateUserId, 
    profileController.getUserProfile
);

export default router;