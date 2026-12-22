import { Router } from 'express';
import chatController from '../controllers/chatController.js';
import { authenticateToken, requireApproved } from '../middlewares/auth.js';
import { validateChatAccess } from '../middlewares/chatAccess.js';
import { validateUUIDParam } from '../validators/paramValidators.js';

const router = Router();

/**
 * @route POST /chat/create
 * @desc Crear nuevo chat (validar acceso según plan)
 * @access Private
 */
router.post('/create', 
    authenticateToken, requireApproved,
    validateChatAccess, // Middleware que valida plan GRATUITO
    chatController.createChat
);

/**
 * @route GET /chat/validate/:chatId
 * @desc Validar acceso a chat existente
 * @access Private
 */
router.get('/validate/:chatId',
    authenticateToken,
    validateUUIDParam('chatId'),
    chatController.validateChatAccess
);

export default router;