/**
 * CORS Configuration
 * Configuración de Cross-Origin Resource Sharing para la API
 */

// Obtener orígenes permitidos desde variables de entorno
const buildAllowedOrigins = () => {
    const origins = [];
    
    // Agregar FRONTEND_URL si existe
    if (process.env.FRONTEND_URL) {
        origins.push(process.env.FRONTEND_URL);
    }
    
    // Agregar ALLOWED_ORIGINS si existe (separados por coma)
    if (process.env.ALLOWED_ORIGINS) {
        const envOrigins = process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim());
        origins.push(...envOrigins);
    }
    
    // Agregar localhost para desarrollo si no hay orígenes configurados
    if (origins.length === 0) {
        origins.push('http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173');
    }
    
    return [...new Set(origins)]; // Eliminar duplicados
};

const allowedOrigins = buildAllowedOrigins();

/**
 * Configuración de CORS
 */
export const corsOptions = {
    origin: function (origin, callback) {
        // Permitir requests sin origin (Postman, mobile apps, curl)
        if (!origin) return callback(null, true);
        
        // Permitir requests de localhost para desarrollo
        if (origin && origin.startsWith('http://localhost:')) {
            return callback(null, true);
        }
        
        // Verificar orígenes permitidos
        if (allowedOrigins.indexOf(origin) !== -1) {
            return callback(null, true);
        }
        
        const msg = 'The CORS policy for this site does not allow access from the specified origin.';
        return callback(new Error(msg), false);
    },
    credentials: true, // Permitir cookies y headers de autenticación
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

/**
 * Agregar un nuevo origen permitido
 * @param {string} origin - URL del origen a agregar
 */
export const addAllowedOrigin = (origin) => {
    if (!allowedOrigins.includes(origin)) {
        allowedOrigins.push(origin);
    }
};

/**
 * Obtener la lista de orígenes permitidos
 * @returns {string[]} Array de orígenes permitidos
 */
export const getAllowedOrigins = () => [...allowedOrigins];

/**
 * Log de orígenes permitidos para debugging
 */
if (process.env.NODE_ENV === 'development') {
    console.log('🌐 CORS - Allowed origins:', allowedOrigins);
}

export default corsOptions;