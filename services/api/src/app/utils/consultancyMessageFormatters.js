/**
 * Formatters para mensajes de consultoría
 */

/**
 * Mapeo de tipos de consultoría con descripciones
 */
const CONSULTANCY_TYPES = {
    'facturacion_electronica': '<strong style="color:blue;">Facturación electrónica:</strong> Emisión y recepción de facturas electrónicas de forma segura y eficiente.',
    'contabilidad': '<strong style="color:blue;">Contabilidad:</strong> Gestión de la contabilidad financiera y administrativa de la empresa.',
    'recursos_humanos': '<strong style="color:blue;">Recursos humanos:</strong> Administración de nóminas, gestión de empleados y control de asistencia.',
    'impuestos': '<strong style="color:blue;">Impuestos:</strong> Cálculo y presentación de impuestos de forma precisa y oportuna.',
    'legal': '<strong style="color:blue;">Legal:</strong> Asesoría legal y gestión de trámites legales.',
    'otros': '<strong style="color:blue;">Otros:</strong> Consultoría especializada en otras áreas no especificadas.'
};

/**
 * Formatear mensaje inicial de consultoría para chat
 * @param {Object} consultancyData - Datos de la consultoría
 * @returns {string} Mensaje formateado en HTML
 */
export const formatConsultancyMessage = (consultancyData) => {
    return `
        <p><strong>¡Nueva consulta!</strong></p>
        <br>
        <p><strong>Nombre:</strong> ${consultancyData.firstName}<br>
        <strong>Apellido:</strong> ${consultancyData.lastName}<br>
        <strong>Correo electrónico:</strong> ${consultancyData.email}<br>
        ${consultancyData.phone ? `<strong>Teléfono:</strong> ${consultancyData.phone}<br>` : ''}
        ${consultancyData.industry ? `<strong>Rubro:</strong> ${consultancyData.industry}<br>` : ''}
        ${consultancyData.company ? `<strong>Empresa:</strong> ${consultancyData.company}<br>` : ''}</p>
        <br>
        <p><strong>Tipo de consulta:</strong><br>
        ${CONSULTANCY_TYPES[consultancyData.consultationType] || consultancyData.consultationType}</p>
        <br>
        <p><strong>Mensaje:</strong><br>
        ${consultancyData.message}</p>
        <br>    
        ${consultancyData.contactByPhone ? `<p style="color:blue;" ><strong>*Contactar por teléfono.</strong></p>` : ''}
        `;
};