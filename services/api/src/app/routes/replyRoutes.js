import { Router } from 'express';
import replyController from '../controllers/replyController.js';
import { authenticateToken, requireApproved } from '../middlewares/auth.js';
import { checkCommunityAccess } from '../middlewares/communityAccess.js';
import { validateCreateComment, validateReaction } from '../validators/postValidators.js';

const router = Router();

// Replies de comentarios
router.get('/comments/:id/replies', replyController.getCommentReplies);
router.post('/comments/:id/replies', authenticateToken, requireApproved, checkCommunityAccess, validateCreateComment, replyController.createReply);

// CRUD de replies
router.put('/replies/:id', authenticateToken, validateCreateComment, replyController.updateReply);
router.patch('/replies/:id', authenticateToken, validateCreateComment, replyController.updateReply);
router.delete('/replies/:id', authenticateToken, replyController.deleteReply);

// Reacciones de replies
router.get('/replies/:id/reactions', replyController.getReplyReactions);
router.put('/replies/:id/reactions', authenticateToken, requireApproved, checkCommunityAccess, validateReaction, replyController.toggleReplyReaction);
router.delete('/replies/:id/reactions', authenticateToken, checkCommunityAccess, replyController.removeReplyReaction);

export default router;