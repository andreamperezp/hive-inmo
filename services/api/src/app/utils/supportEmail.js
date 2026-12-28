// Correo de soporte que figura en los mails que manda hive.
// Se puede cambiar con SUPPORT_EMAIL en el .env.
// ⚠️ PRODUCCIÓN: este correo es SOLO DE PRUEBA. Antes de publicar, reemplazarlo por el
// correo de soporte oficial de hive (acá o en SUPPORT_EMAIL).
export const supportEmail = () => process.env.SUPPORT_EMAIL || 'andreaperez@grupodelsud.com';
