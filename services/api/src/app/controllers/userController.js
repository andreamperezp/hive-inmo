import userService from '../services/userService.js';
import { asyncHandler } from '../utils/errorHandler.js';

/**
 * User Controller
 */
class UserController {
    /**
     * GET /users - Get users
     */
    async getUsers(req, res) {
        try {
            const filters = req.query;
            const result = await userService.findUsers(filters);
            res.json(result);
        } catch (error) {
            console.error('Get users error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to get users'
            });
        }
    }

    /**
     * GET /user/get-users-chat - Obtener usuario para chat
     */
    getUserForChat = asyncHandler(async (req, res) => {
        const { security, id } = req.query;
        
        if (!security) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Security parameter is required'
            });
        }

        if (!id) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'User ID is required'
            });
        }

        const user = await userService.getUserForChat(security, id);
        
        // Si no se encuentra el usuario, retornar 404
        if (!user) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'User not found',
                user: null
            });
        }
        
        res.status(200).json({
            message: 'User retrieved successfully',
            user
        });
    });

    /**
     * GET /users/get-admins-chat - Obtener todos los admins para chat
     */
    getAdminsForChat = asyncHandler(async (req, res) => {
        const { security } = req.query;
        
        if (!security) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Security parameter is required'
            });
        }

        const admins = await userService.getAdminsForChat(security);
        
        res.status(200).json({
            message: 'Admins retrieved successfully',
            data: admins,
            count: admins.length
        });
    });
}

export default new UserController();
