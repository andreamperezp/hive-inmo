// Interruptores de funcionalidades de la plataforma.
//
// PAYMENTS_ENABLED: planes pagos, suscripciones y MercadoPago.
// En hive están apagados (todos los usuarios tienen acceso completo).
// El código queda inactivo; para volver a encenderlo: PAYMENTS_ENABLED=true en el .env.
export const PAYMENTS_ENABLED = process.env.PAYMENTS_ENABLED === 'true';

// Plan que se le asigna a todos mientras los pagos están apagados.
export const UNLIMITED_PLAN_KEY = 'full';

// Nivel de datos de contacto visibles entre usuarios cuando no hay planes:
// se ve bio, web y LinkedIn; teléfono y email quedan privados.
export const CONTACT_VISIBILITY_PLAN_KEY = 'basic';
