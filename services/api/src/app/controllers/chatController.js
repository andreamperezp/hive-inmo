import { asyncHandler } from '../utils/errorHandler.js';

class ChatController {
    /**
     * Crear nuevo chat - Endpoint para el microservicio
     * POST /api/v1/chat/create
     */
    createChat = asyncHandler(async (req, res) => {
        const { participantId } = req.body;
        const currentUserId = req.user.userId;

        // Este endpoint será llamado por el microservicio después de validar acceso
        // Aquí solo retornamos confirmación para que el microservicio proceda
        res.status(200).json({
            message: 'Chat access validated',
            currentUserId,
            participantId,
            canCreateChat: true
        });
    });

    /**
     * Validar acceso a chat existente
     * GET /api/v1/chat/validate/:chatId
     */
    validateChatAccess = asyncHandler(async (req, res) => {
        const { chatId } = req.params;
        const currentUserId = req.user.userId;

        // Validación básica - el microservicio manejará la lógica completa
        res.status(200).json({
            message: 'Chat access validated',
            chatId,
            userId: currentUserId,
            hasAccess: true
        });
    });
}

export default new ChatController();