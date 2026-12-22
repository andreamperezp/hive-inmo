import { Router } from 'express';
import reactionController from '../controllers/reactionController.js';
import { authenticateToken, requireApproved } from '../middlewares/auth.js';
import { checkCommunityAccess } from '../middlewares/communityAccess.js';
import { validateReaction, validateTargetId } from '../validators/reactionValidators.js';

const router = Router();

// Reacciones para comentarios
router.get('/comments/:id/reactions', reactionController.getCommentReactions);
router.put('/comments/:id/reactions', 
    authenticateToken, requireApproved, 
    checkCommunityAccess,
    validateTargetId, 
    validateReaction, 
    reactionController.toggleCommentReaction
);

router.delete('/comments/:id/reactions', 
    authenticateToken, 
    validateTargetId, 
    reactionController.removeCommentReaction
);



// Post reactions
router.get('/posts/:id/reactions', reactionController.getPostReactions);
router.put('/posts/:id/reactions', authenticateToken, requireApproved, checkCommunityAccess, validateReaction, reactionController.togglePostReaction);
router.delete('/posts/:id/reactions', authenticateToken, checkCommunityAccess, reactionController.removePostReaction);

export default router;