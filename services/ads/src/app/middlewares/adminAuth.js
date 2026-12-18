import clientService from '../services/clientService.js';

/**
 * Middleware para validar que el usuario sea super_admin
 */
export const validateSuperAdmin = async (req, res, next) => {
    try {
        const { adminId } = req.body || req.query;
        
        if (!adminId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Admin ID is required'
            });
        }

        // Validar usuario en backend principal
        const userInfo = await clientService.validateClient(adminId);
        
        // Verificar que el rol sea super_admin
        if (userInfo.role !== 'super_admin') {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Only super administrators can access this resource'
            });
        }

        // Agregar info del admin al request
        req.adminInfo = userInfo;
        next();
    } catch (error) {
        if (error.message === 'Client not found') {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Administrator not found'
            });
        }
        
        if (error.message === 'Backend service unavailable') {
            return res.status(503).json({
                error: 'Service Unavailable',
                message: 'Authentication service temporarily unavailable'
            });
        }
        
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication validation failed'
        });
    }
};

/**
 * Middleware para adminId como parámetro de URL
 */
export const validateSuperAdminParam = async (req, res, next) => {
    try {
        const adminId = req.params.adminId;
        
        if (!adminId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Admin ID is required in URL path'
            });
        }

        const userInfo = await clientService.validateClient(adminId);
        
        if (userInfo.role !== 'super_admin') {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Only super administrators can access this resource'
            });
        }

        req.adminInfo = userInfo;
        next();
    } catch (error) {
        if (error.message === 'Client not found') {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Administrator not found'
            });
        }
        
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication validation failed'
        });
    }
};