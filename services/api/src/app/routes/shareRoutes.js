import { Router } from 'express';
import shareController from '../controllers/shareController.js';
import reactionController from '../controllers/reactionController.js';
import { authenticateToken, requireApproved } from '../middlewares/auth.js';
import { 
    validateSharePost, 
    validateShareUpdate,
    validatePostId, 
    validateShareId, 
    validateUserId 
} from '../validators/shareValidators.js';
import { validatePagination } from '../validators/paramValidators.js';

const router = Router();

// Compartir post
router.post('/posts/:id/share', 
    authenticateToken, requireApproved,
    validatePostId,
    validateSharePost,
    shareController.sharePost
);

// Compartir share
router.post('/shares/:id/share',
    authenticateToken, requireApproved,
    validateShareId,
    validateSharePost,
    shareController.shareShare
);

// Obtener shares de usuario específico
router.get('/users/:id/shares',
    validateUserId,
    validatePagination,
    shareController.getUserShares
);

// Obtener mis shares (perfil propio)
router.get('/profile/me/shares',
    authenticateToken,
    validatePagination,
    shareController.getMyShares
);

// Obtener share específico
router.get('/shares/:id',
    validateShareId,
    shareController.getShare
);

// Actualizar share
router.patch('/shares/:id',
    authenticateToken,
    validateShareId,
    validateShareUpdate,
    shareController.updateShare
);

// Eliminar share
router.delete('/shares/:id',
    authenticateToken,
    validateShareId,
    shareController.deleteShare
);

// Reacciones de shares
router.get('/shares/:id/reactions', reactionController.getShareReactions);
router.put('/shares/:id/reactions', authenticateToken, requireApproved, reactionController.toggleShareReaction);
router.delete('/shares/:id/reactions', authenticateToken, reactionController.removeShareReaction);

export default router;