import { sequelize } from '../../database/connection.js';
import { PAYMENTS_ENABLED } from '../config/features.js';
import UserModel from '../../database/models/user.js';
import RoleModel from '../../database/models/role.js';

// Inicializar modelos
const User = UserModel(sequelize, sequelize.Sequelize.DataTypes);
const Role = RoleModel(sequelize, sequelize.Sequelize.DataTypes);

// Definir asociaciones
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });

/**
 * Middleware para validar acceso a chat según plan
 */
export const validateChatAccess = async (req, res, next) => {
    // Sin planes pagos, todos pueden chatear con todos.
    if (!PAYMENTS_ENABLED) return next();
    try {
        const currentUserId = req.user.userId;
        const { participantId } = req.body; // ID del usuario con quien quiere chatear

        if (!participantId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Participant ID is required'
            });
        }

        // Obtener datos del usuario actual
        const currentUser = await User.findByPk(currentUserId, {
            include: [{ model: Role, as: 'role' }]
        });

        if (!currentUser) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'User not found'
            });
        }

        // Si el usuario tiene plan BÁSICO o FULL, puede chatear con cualquiera
        if (currentUser.planActual === 'BASICO' || currentUser.planActual === 'FULL') {
            return next();
        }

        // Si el usuario tiene plan GRATUITO, solo puede chatear con admins
        if (currentUser.planActual === 'GRATUITO') {
            const participant = await User.findByPk(participantId, {
                include: [{ model: Role, as: 'role' }]
            });

            if (!participant) {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Participant not found'
                });
            }

            // Verificar si el participante es admin
            if (participant.role.key !== 'super_admin') {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Free plan users can only chat with administrators',
                    requiredPlan: 'BASICO',
                    currentPlan: 'GRATUITO'
                });
            }
        }

        next();
    } catch (error) {
        console.error('Chat access validation error:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to validate chat access'
        });
    }
};