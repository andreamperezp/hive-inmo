import jwt from 'jsonwebtoken';
import { TOKEN_CONFIG } from '../config/tokens.js';

export const authenticateToken = async (req, res, next) => {
    // Check if token is in the cookie first, then in authorization header
    const authHeader = req.headers['authorization'];
    const token = req.cookies?.accessToken || 
                 (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

    if (!token) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Access token required'
        });
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.ACCESS_TOKEN_SECRET);
        
        // Verificar estado del usuario en BD
        const dbManager = (await import('../../database/manager.js')).default;
        const { User } = dbManager.models;
        
        const user = await User.scope('includeDeleted').findByPk(decoded.userId, {
            attributes: ['id', 'isActive', 'isDeleted', 'approvalStatus']
        });
        
        if (!user) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'User not found'
            });
        }
        
        // Bloquear acceso si usuario está eliminado o inactivo
        if (user.isDeleted) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Account has been deleted'
            });
        }
        
        if (!user.isActive) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Account has been suspended'
            });
        }
        
        req.user = { ...decoded, approvalStatus: user.approvalStatus || 'approved' };
        next();
    } catch (err) {
        let message = 'Invalid or expired token';
        if (err.name === 'TokenExpiredError') {
            message = 'Access token expired';
        } else if (err.name === 'JsonWebTokenError') {
            message = 'Invalid access token';
        }
        
        return res.status(401).json({
            error: 'Unauthorized',
            message
        });
    }
};

export const optionalAuth = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = req.cookies?.accessToken || 
                 (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

    if (!token) {
        req.user = null;
        return next();
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.ACCESS_TOKEN_SECRET);
        
        // Verificar estado del usuario en BD
        const dbManager = (await import('../../database/manager.js')).default;
        const { User } = dbManager.models;
        
        const user = await User.scope('includeDeleted').findByPk(decoded.userId, {
            attributes: ['id', 'isActive', 'isDeleted']
        });
        
        // Si usuario no existe, está eliminado o inactivo, no autenticar
        if (!user || user.isDeleted || !user.isActive) {
            req.user = null;
        } else {
            req.user = decoded;
        }
    } catch (err) {
        req.user = null;
    }
    
    next();
};

export const requireRole = (allowedRoles) => {
    return async (req, res, next) => {
        try {
            // Importar Database Manager dinámicamente
            const dbManager = (await import('../../database/manager.js')).default;
            const { User, Role } = dbManager.models;
            
            const user = await User.findByPk(req.user.userId, {
                include: [{ model: Role, as: 'role' }],
                attributes: ['id', 'isActive', 'isDeleted']
            });

            if (!user) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'User not found'
                });
            }
            
            // Verificar estado del usuario
            if (user.isDeleted) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Account has been deleted'
                });
            }
            
            if (!user.isActive) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Account has been suspended'
                });
            }
            
            if (!allowedRoles.includes(user.role.key)) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Insufficient permissions'
                });
            }

            req.userRole = user.role.key;
            next();
        } catch (error) {
            return res.status(500).json({
                error: 'Internal Server Error',
                message: 'Authorization check failed'
            });
        }
    };
};
/**
 * Etapa 2: una cuenta en revisión puede mirar pero no interactuar.
 * Va después de authenticateToken (que carga approvalStatus).
 */
export const requireApproved = (req, res, next) => {
    const status = req.user?.approvalStatus || 'approved';
    if (status === 'approved') return next();
    return res.status(403).json({
        error: 'Forbidden',
        code: status === 'rejected' ? 'ACCOUNT_REJECTED' : 'ACCOUNT_PENDING',
        message: 'Tu cuenta está en revisión. Vas a poder hacer esto cuando el equipo la apruebe.'
    });
};
