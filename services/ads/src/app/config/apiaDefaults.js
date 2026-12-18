/**
 * Configuración por defecto del anuncio institucional de APIA
 * 
 * Dimensiones de banners:
 * - Posiciones 1 y 2: 257x257px (cuadrado)
 * - Posiciones 3 : 393x524px (vertical)
 * - Posición 4: 600x126px (horizontal)
 */
export const APIA_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://apia.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'APIA - Asociación de Parques Industriales de Argentina',
    isActive: true,
    // Assets por dimensión
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764338988613-1764338988613.png', // Posiciones 1 y 2
    assetUrl393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764339062058-1764339062058.png', // Posiciones 3 
    assetUrl600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764338956287-1764338956288.png'  // Posición 4
};

export const HUS_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://hus.com.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'HUS - Soluciones Industriales',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455760726-1765455760729.gif',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455900371-1765455900371.gif',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455960262-1765455960262.gif'
};

export const ELEMENTOS_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://www.elementosconstruccion.com.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'Elementos Construcción',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456119528-1765456119529.png',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456165707-1765456165708.png',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456224008-1765456224009.png'
};

export const ELEMENTAL_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://www.elementalconstructora.com.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'Elemental Constructora',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456499975-1765456499976.png',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456530602-1765456530604.png',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456562861-1765456562862.png'
};

export const DESARROLLOS_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://desarrollosdelsud.com.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'Desarrollos del Sud',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765457192652-1765457192652.jpg',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765457219653-1765457219653.jpg',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765457250670-1765457250670.jpg'
};

export const MERCI_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://mercibroker.com.ar/',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'Merci Broker de Seguros',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895485398-1765895485399.gif',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895398443-1765895398446.gif',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895540446-1765895540446.gif'
};

export const TRUST_DEFAULT_CONFIG = {
    defaultDuration: 80,
    defaultClickUrl: 'https://www.trustfund.com.ar/plan-home',
    autoRotateEnabled: false,
    rotateIntervalHours: 24,
    fallbackMessage: 'Trust Fund - Planes de Ahorro',
    isActive: true,
    assetUrl257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895821756-1765895821759.gif',
    assetUrl257x514: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895664691-1765895664694.gif',
    assetUrl802x160: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895690079-1765895690079.gif'
};