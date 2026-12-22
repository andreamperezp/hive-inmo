/**
 * Middleware para autenticación interna entre servicios
 * Reutiliza la API_KEY existente del microservicio
 */
export const internalAuth = (req, res, next) => {
    const apiKey = req.header('X-Internal-API-Key');
    const expectedKey = process.env.API_KEY;
    
    if (!apiKey || apiKey !== expectedKey) {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Invalid or missing internal API key'
        });
    }
    
    next();
};