import {
    isValidEmail,
    isValidLength,
    createValidationError
} from './baseValidator.js';

/**
 * Tipos de consulta válidos
 */
const VALID_CONSULTATION_TYPES = [
    'Facturacion electronica',
    'Contabilidad',
    'Recursos Humanos',
    'Impuestos',
    'Legal',
    'Otros'
];

/**
 * Validar creación de consultoría
 */
export const validateConsultancyCreation = (req, res, next) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        industry,
        company,
        consultationType,
        message,
        contactByPhone
    } = req.body;

    const errors = [];

    // Campos obligatorios
    if (!firstName) {
        errors.push('El nombre es requerido');
    } else if (!isValidLength(firstName, 1, 100)) {
        errors.push('El nombre debe tener entre 1 y 100 caracteres');
    }

    if (!lastName) {
        errors.push('El apellido es requerido');
    } else if (!isValidLength(lastName, 1, 100)) {
        errors.push('El apellido debe tener entre 1 y 100 caracteres');
    }

    if (!email) {
        errors.push('El correo electrónico es requerido');
    } else {
        // Normalizar email
        req.body.email = email.toLowerCase().trim();
        
        if (!isValidEmail(req.body.email)) {
            errors.push('Formato de correo electrónico inválido');
        }
    }

    if (!consultationType) {
        errors.push('El tipo de consulta es requerido');
    } else if (!VALID_CONSULTATION_TYPES.includes(consultationType)) {
        errors.push(`Tipo de consulta inválido. Debe ser uno de: ${VALID_CONSULTATION_TYPES.join(', ')}`);
    }

    // Campos opcionales
    if (industry && !isValidLength(industry, 1, 100)) {
        errors.push('El rubro debe tener entre 1 y 100 caracteres');
    }

    if (company && !isValidLength(company, 1, 255)) {
        errors.push('La empresa debe tener entre 1 y 255 caracteres');
    }

    // Validar boolean
    if (contactByPhone !== undefined && typeof contactByPhone !== 'boolean') {
        errors.push('Contacto por teléfono debe ser verdadero o falso');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};