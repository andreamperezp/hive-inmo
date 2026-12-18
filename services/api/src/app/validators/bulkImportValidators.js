import {
    isValidUUID,
    isValidEmail,
    isValidLength,
    createValidationError
} from './baseValidator.js';

/**
 * Validación para carga masiva de usuarios
 */
export const validateBulkImport = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid community ID format'
        });
    }

    next();
};

/**
 * Validación del contenido del archivo Excel
 * Se usa internamente en el servicio
 */
export const validateExcelRow = (row, rowIndex) => {
    const errors = [];

    // Validar email (requerido)
    if (!row.email || typeof row.email !== 'string') {
        errors.push(`El email es requerido`);
    } else if (!isValidEmail(row.email)) {
        errors.push(`El email "${row.email}" no tiene un formato válido`);
    }

    // Validar firstName (requerido)
    if (!row.firstName || typeof row.firstName !== 'string' || row.firstName.trim().length === 0) {
        errors.push(`El nombre es requerido`);
    } else if (!isValidLength(row.firstName, 1, 100)) {
        errors.push(`El nombre no puede tener más de 100 caracteres`);
    }

    // Validar lastName (requerido)
    if (!row.lastName || typeof row.lastName !== 'string' || row.lastName.trim().length === 0) {
        errors.push(`El apellido es requerido`);
    } else if (!isValidLength(row.lastName, 1, 100)) {
        errors.push(`El apellido no puede tener más de 100 caracteres`);
    }

    // Validar phone (opcional)
    if (row.phone && row.phone.length > 20) {
        errors.push(`El teléfono no puede tener más de 20 caracteres`);
    }

    // Validar province (opcional)
    if (row.province && !isValidLength(row.province, 1, 100)) {
        errors.push(`La provincia no puede tener más de 100 caracteres`);
    }

    // Validar city (opcional)
    if (row.city && !isValidLength(row.city, 1, 100)) {
        errors.push(`La ciudad no puede tener más de 100 caracteres`);
    }

    // Validar company (opcional)
    if (row.company && !isValidLength(row.company, 1, 255)) {
        errors.push(`La empresa no puede tener más de 255 caracteres`);
    }

    return errors;
};
