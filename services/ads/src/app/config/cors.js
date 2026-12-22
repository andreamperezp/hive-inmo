// Orígenes permitidos unificados para CORS y Socket.IO
export const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    process.env.DASHBOARD_URL || 'http://localhost:3001',
    process.env.BACKEND_URL || 'http://localhost:8000',
    'http://localhost:2125',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    // Dominios extra (web y panel publicados), separados por coma
    ...(process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
];

// Configuración CORS para Express
export const corsOptions = {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
    exposedHeaders: ['Set-Cookie']
};

// Configuración CORS para Socket.IO
export const socketCorsOptions = {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true
};