import { Router } from 'express';
import postController from '../controllers/postController.js';
import { authenticateToken, optionalAuth, requireApproved } from '../middlewares/auth.js';
import { checkCommunityAccess } from '../middlewares/communityAccess.js';
import { validateCreatePost, validateUpdatePost, validateCreateComment, validateReaction } from '../validators/postValidators.js';

const router = Router();

// Posts
router.post('/', authenticateToken, requireApproved, checkCommunityAccess, validateCreatePost, postController.createPost);
router.patch('/:id', authenticateToken, requireApproved, validateUpdatePost, postController.updatePost);
router.delete('/:id', authenticateToken, postController.deletePost);
router.get('/:id', optionalAuth, postController.getPost);
router.get('/', optionalAuth, postController.getAllPosts); // Público con auth opcional





export default router;