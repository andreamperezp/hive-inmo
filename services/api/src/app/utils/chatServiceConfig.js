// Dirección y clave del servicio de chat y notificaciones (services/chat-notifications).
// En local, si faltan, usa localhost:4001 y la clave de prueba "hive-local-chat".
// En producción NOTIFICATION_SERVICE_URL y NOTIFICATION_API_KEY son obligatorias.
// Son funciones para leer las variables recién cuando se usan (después de cargar el .env).
const BASE_PATH = '/api/chat-notification/v1';
const isProd = () => process.env.NODE_ENV === 'production';

// Acepta tanto "http://host:4001" como "http://host:4001/api/chat-notification/v1".
export const chatServiceUrl = () => {
    const raw = (process.env.NOTIFICATION_SERVICE_URL || (isProd() ? '' : 'http://localhost:4001')).replace(/\/+$/, '');
    return raw && !raw.endsWith(BASE_PATH) ? `${raw}${BASE_PATH}` : raw;
};

export const chatServiceKey = () => process.env.NOTIFICATION_API_KEY || (isProd() ? undefined : 'hive-local-chat');
