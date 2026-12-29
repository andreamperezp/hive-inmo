import { PAYMENTS_ENABLED } from './features.js';
import { MercadoPagoConfig, Preference, Payment, MerchantOrder, PreApproval } from 'mercadopago';

// Configurar cliente MercadoPago
const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN,
    options: {
        timeout: 5000,
        idempotencyKey: 'mp-client'
    }
});

// Instancias de servicios
export const preferenceClient = new Preference(client);
export const paymentClient = new Payment(client);
export const merchantOrderClient = new MerchantOrder(client);
export const preApprovalClient = new PreApproval(client);

// Configuración de URLs
export const MP_CONFIG = {
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
    BACKEND_URL: process.env.BACKEND_URL || 'http://localhost:5000',
    WEBHOOK_URL: `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/v1/payments/webhook`,
    NOTIFICATION_URL: process.env.MP_NOTIFICATION_URL,
    ENVIRONMENT: process.env.NODE_ENV || 'development',
    // URLs de redirección para pagos de MercadoPago
    PAYMENT_REDIRECT_URLS: {
        // Para suscripciones/planes
        PLANS: {
            success: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/planes`,
            failure: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/planes`,
            pending: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/planes`
        },
        // Para anuncios
        ADS: {
            success: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/anuncios`,
            failure: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/anuncios`,
            pending: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/anuncios`
        }
    },
    // Configuración de preapprovals (suscripciones recurrentes)
    PREAPPROVAL_CONFIG: {
        frequency: 1,
        frequency_type: 'months', // Valores válidos: 'days' o 'months'
        start_delay_minutes: 1 // Mínimo 1 minuto (MP requiere fecha futura)
    },
    // Configuración de preferencias (pagos únicos)
    PREFERENCE_CONFIG: {
        auto_return: 'approved',
        installments: 12 // Máximo de cuotas permitidas
    }
};

// Detectar entorno automáticamente desde el token
const isSandboxEnvironment = () => {
    const token = process.env.MP_ACCESS_TOKEN || '';
    const isTest = token.startsWith('TEST-');
    return isTest;
};

export const IS_SANDBOX = isSandboxEnvironment();

// Helper: Obtener email apropiado según entorno
export const getPayerEmail = (userEmail) => {
    // En sandbox, usar el email real del usuario (debe ser usuario de prueba MP)
    return userEmail;
};

// Helper: Calcular start_date para preapproval
export const getPreapprovalStartDate = () => {
    const startDate = new Date();
    startDate.setMinutes(startDate.getMinutes() + MP_CONFIG.PREAPPROVAL_CONFIG.start_delay_minutes);
    return startDate.toISOString();
};

// Validaciones de configuración
// Solo es obligatorio con los pagos encendidos (PAYMENTS_ENABLED=true).
if (PAYMENTS_ENABLED && !process.env.MP_ACCESS_TOKEN) {
    throw new Error('MP_ACCESS_TOKEN is required');
}

if (MP_CONFIG.ENVIRONMENT === 'production' && !MP_CONFIG.WEBHOOK_URL.startsWith('https://')) {
    console.warn('⚠️ WARNING: HTTPS is recommended for webhooks in production');
}

if (MP_CONFIG.ENVIRONMENT === 'production' && !process.env.BACKEND_URL) {
    throw new Error('BACKEND_URL is required in production');
}

// Log de configuración en desarrollo
if (MP_CONFIG.ENVIRONMENT === 'development') {
    console.log('💳 [MP-CONFIG] MercadoPago configurado:', {
        environment: IS_SANDBOX ? 'TEST' : 'PRODUCTION',
        webhook: MP_CONFIG.WEBHOOK_URL,
        preapproval_delay: `${MP_CONFIG.PREAPPROVAL_CONFIG.start_delay_minutes} minutos`
    });
}

export default client;