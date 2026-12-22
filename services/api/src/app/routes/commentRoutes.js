import { Router } from 'express';
import commentController from '../controllers/commentController.js';
import { authenticateToken, optionalAuth, requireApproved } from '../middlewares/auth.js';
import { checkCommunityAccess } from '../middlewares/communityAccess.js';
import { validateUpdateComment, validateCreateComment } from '../validators/commentValidators.js';

const router = Router();

// Comments CRUD
router.patch('/comments/:id', authenticateToken, validateUpdateComment, commentController.updateComment);
router.delete('/comments/:id', authenticateToken, commentController.deleteComment);

// Post comments
router.get('/posts/:id/comments', optionalAuth, commentController.getPostComments);
router.post('/posts/:id/comments', authenticateToken, requireApproved, checkCommunityAccess, validateCreateComment, commentController.createComment);

// Share comments
router.get('/shares/:id/comments', optionalAuth, commentController.getShareComments);

// User comments
router.get('/users/:id/comments', optionalAuth, commentController.getUserComments);

export default router;