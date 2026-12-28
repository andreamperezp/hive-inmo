// Interruptores de secciones. Poner en true para volver a mostrar una sección
// oculta: el código sigue en el repo.

// "Negocios hive" (/consultoria): página de consultoría del modelo anterior.
// También es el destino de los botones "Ayuda".
export const CONSULTORIA_ENABLED = false;

// Planes pagos, suscripciones y MercadoPago. En hive no existen: todos los
// usuarios tienen acceso completo. Apaga el botón "Suscribite", la página
// /planes y la sección de pagos en Ajustes. Va junto con PAYMENTS_ENABLED de la API.
export const PAYMENTS_ENABLED = false;

// Compra de anuncios por parte de los usuarios ("Crear anuncio", /anuncios,
// /crear-anuncio). En hive los anuncios los carga el equipo desde el panel.
export const USER_ADS_ENABLED = false;

// Correo de soporte que se muestra a los usuarios (menú, configuración y textos legales).
// Se puede cambiar con NEXT_PUBLIC_SUPPORT_EMAIL.
// ⚠️ PRODUCCIÓN: este correo es SOLO DE PRUEBA. Antes de publicar, reemplazarlo por el
// correo de soporte oficial de hive (acá o en NEXT_PUBLIC_SUPPORT_EMAIL).
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "andreaperez@grupodelsud.com";
