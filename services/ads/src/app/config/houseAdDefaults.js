/**
 * Anuncio propio de hive: se muestra cuando una posición no tiene un anuncio pago.
 * Las imágenes salen de la web pública (FRONTEND_URL/images/ads/).
 *
 * Dimensiones:
 * - Posiciones 1 y 2: 257x257px (cuadrado)
 * - Posición 3: 393x524px (vertical)
 * - Posición 4: 600x126px (horizontal)
 */
const FRONTEND = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');

export const HOUSE_AD_DEFAULT_CONFIG = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    defaultDuration: 80,
    defaultClickUrl: FRONTEND,
    packageTitle: 'hive',
    isActive: true,
    assetUrl257x257: `${FRONTEND}/images/ads/hive-257x257.png`,
    assetUrl393x524: `${FRONTEND}/images/ads/hive-393x524.png`,
    assetUrl600x126: `${FRONTEND}/images/ads/hive-600x126.png`,
};
