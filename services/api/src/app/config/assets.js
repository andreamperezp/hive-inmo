/**
 * Configuración de assets para emails
 */
// Logo de hive para los correos. Por defecto se toma de la web pública
// (FRONTEND_URL/images/brand/hive-horiz.png); se puede pisar con EMAIL_LOGO_URL.
const FRONTEND = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

export const EMAIL_ASSETS = {
  LOGO: process.env.EMAIL_LOGO_URL || `${FRONTEND}/images/brand/hive-horiz.png`,
  ICON_CHECK: `${FRONTEND}/images/email/icon-check.png`,
  ICON_OFF: `${FRONTEND}/images/email/icon-off.png`,
  INSIGNIA_EMPRESA: `${FRONTEND}/images/email/insignia-verificado.png`,
  INSIGNIA_PARQUE: `${FRONTEND}/images/email/insignia-verificado.png`,
  FALLBACK_IMAGE: `${FRONTEND}/images/email/imagen-generica.png`,
};

export default EMAIL_ASSETS;
