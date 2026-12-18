import { isValidUUID, isValidRole, createValidationError } from './baseValidator.js';

/**
 * Validar parámetro UUID para admin
 */
export const validateAdminUUIDParam = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid user ID format'
        });
    }

    next();
};

/**
 * Validar cambio de estado de usuario
 */
export const validateUserStatusChange = (req, res, next) => {
    const { isActive } = req.body;
    const errors = [];

    if (isActive === undefined || isActive === null) {
        errors.push('isActive field is required');
    } else if (typeof isActive !== 'boolean') {
        errors.push('isActive must be a boolean value');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar cambio de rol
 */
export const validateRoleChange = (req, res, next) => {
    const { roleKey } = req.body;
    const errors = [];

    if (!roleKey) {
        errors.push('roleKey is required');
    } else if (!isValidRole(roleKey)) {
        errors.push('Invalid role key. Must be one of: persona, empresa, parque_industrial, super_admin');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar cambio de plan
 */
export const validatePlanChange = (req, res, next) => {
    const { planActual } = req.body;
    const errors = [];

    if (!planActual) {
        errors.push('planActual is required');
    } else if (!['free', 'basic', 'full'].includes(planActual)) {
        errors.push('Invalid plan. Must be one of: free, basic, full');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar filtros de búsqueda de usuarios
 */
export const validateUserFilters = (req, res, next) => {
    const { role, status, emailVerified, search } = req.query;
    const errors = [];

    // Validar filtro de rol
    if (role && !isValidRole(role)) {
        errors.push('Invalid role filter');
    }

    // Validar filtro de estado
    if (status && !['active', 'inactive', 'deleted'].includes(status)) {
        errors.push('Invalid status filter. Must be: active, inactive, or deleted');
    }

    // Validar filtro de verificación de email
    if (emailVerified && !['true', 'false'].includes(emailVerified)) {
        errors.push('Invalid emailVerified filter. Must be: true or false');
    }

    // Validar término de búsqueda
    if (search && (typeof search !== 'string' || search.length < 1 || search.length > 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar filtros de publicaciones
 */
export const validatePostFilters = (req, res, next) => {
    const { visibility, hasMedia, authorRole, search } = req.query;
    const errors = [];

    // Validar filtro de visibilidad
    if (visibility && !['public', 'private', 'connections'].includes(visibility)) {
        errors.push('Invalid visibility filter. Must be: public, private, or connections');
    }

    // Validar filtro de media
    if (hasMedia && !['true', 'false'].includes(hasMedia)) {
        errors.push('Invalid hasMedia filter. Must be: true or false');
    }

    // Validar filtro de rol de autor
    if (authorRole && !isValidRole(authorRole)) {
        errors.push('Invalid authorRole filter');
    }

    // Validar término de búsqueda
    if (search && (typeof search !== 'string' || search.length < 1 || search.length > 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar razón de eliminación de post
 */
export const validatePostDeletion = (req, res, next) => {
    const { reason } = req.body || {};
    const errors = [];

    // Razón es opcional, pero si se proporciona debe ser válida
    if (reason && (typeof reason !== 'string' || reason.length < 5 || reason.length > 200)) {
        errors.push('Reason must be between 5 and 200 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar período de actividad para reportes
 */
export const validateActivityPeriod = (req, res, next) => {
    const { period } = req.query;
    const errors = [];

    if (period && !['1d', '7d', '30d', '90d'].includes(period)) {
        errors.push('Invalid period. Must be: 1d, 7d, 30d, or 90d');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar tipo de exportación
 */
export const validateExportType = (req, res, next) => {
    const { type } = req.params;
    const { format } = req.query;
    const errors = [];

    if (!['users', 'posts', 'moderation'].includes(type)) {
        errors.push('Invalid export type. Must be: users, posts, or moderation');
    }

    if (format && !['csv', 'json'].includes(format)) {
        errors.push('Invalid format. Must be: csv or json');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar moderación de post
 */
export const validatePostModeration = (req, res, next) => {
    const { action, content, reason } = req.body;
    const errors = [];

    // Validar acción
    if (!action) {
        errors.push('Action is required');
    } else if (!['edit', 'hide', 'delete', 'approve', 'reject'].includes(action)) {
        errors.push('Invalid action. Must be: edit, hide, delete, approve, or reject');
    }

    // Validar contenido para acción edit
    if (action === 'edit') {
        if (!content) {
            errors.push('Content is required for edit action');
        } else if (typeof content !== 'string' || content.length < 1 || content.length > 5000) {
            errors.push('Content must be between 1 and 5000 characters');
        }
    }

    // Validar razón (opcional pero recomendada)
    if (reason && (typeof reason !== 'string' || reason.length > 500)) {
        errors.push('Reason must be a string with max 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar actualización de perfil de usuario por admin
 */
export const validateAdminProfileUpdate = (req, res, next) => {
    const updateData = req.body;
    const errors = [];

    // Validar campos de usuario
    if (updateData.firstName && (typeof updateData.firstName !== 'string' || updateData.firstName.length > 100)) {
        errors.push('First name must be a string with max 100 characters');
    }

    if (updateData.lastName && (typeof updateData.lastName !== 'string' || updateData.lastName.length > 100)) {
        errors.push('Last name must be a string with max 100 characters');
    }

    if (updateData.phone && (typeof updateData.phone !== 'string' || updateData.phone.length > 20)) {
        errors.push('Phone must be a string with max 20 characters');
    }

    if (updateData.bio && (typeof updateData.bio !== 'string' || updateData.bio.length > 500)) {
        errors.push('Bio must be a string with max 500 characters');
    }

    if (updateData.province && (typeof updateData.province !== 'string' || updateData.province.length > 100)) {
        errors.push('Province must be a string with max 100 characters');
    }

    if (updateData.city && (typeof updateData.city !== 'string' || updateData.city.length > 100)) {
        errors.push('City must be a string with max 100 characters');
    }

    if (updateData.industry && (typeof updateData.industry !== 'string' || updateData.industry.length > 100)) {
        errors.push('Industry must be a string with max 100 characters');
    }

    if (updateData.company && (typeof updateData.company !== 'string' || updateData.company.length > 255)) {
        errors.push('Company must be a string with max 255 characters');
    }

    // Validar campos de perfil de negocio
    if (updateData.businessProfile) {
        const bp = updateData.businessProfile;

        if (bp.businessName && (typeof bp.businessName !== 'string' || bp.businessName.length > 255)) {
            errors.push('Business name must be a string with max 255 characters');
        }

        if (bp.representative && (typeof bp.representative !== 'string' || bp.representative.length > 255)) {
            errors.push('Representative must be a string with max 255 characters');
        }

        if (bp.employeesCount && (!Number.isInteger(bp.employeesCount) || bp.employeesCount < 0)) {
            errors.push('Employees count must be a positive integer');
        }
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar creación de plan de suscripción
 */
export const validatePlanCreation = (req, res, next) => {
    const { name, key, price, currency, durationDays, priority, features } = req.body;
    const errors = [];

    // Campos obligatorios
    if (!name) {
        errors.push('Name is required');
    } else if (typeof name !== 'string' || name.length < 1 || name.length > 100) {
        errors.push('Name must be between 1 and 100 characters');
    }

    if (!key) {
        errors.push('Key is required');
    } else if (typeof key !== 'string' || !/^[a-z_]+$/.test(key)) {
        errors.push('Key must contain only lowercase letters and underscores');
    }

    if (price === undefined || price === null) {
        errors.push('Price is required');
    } else if (typeof price !== 'number' || price < 0) {
        errors.push('Price must be a positive number');
    }

    if (!durationDays) {
        errors.push('Duration days is required');
    } else if (!Number.isInteger(durationDays) || durationDays < 1) {
        errors.push('Duration days must be a positive integer');
    }

    // Campos opcionales
    if (currency && (typeof currency !== 'string' || currency.length !== 3)) {
        errors.push('Currency must be a 3-character code (e.g., ARS, USD)');
    }

    if (priority !== undefined && (!Number.isInteger(priority) || priority < 0)) {
        errors.push('Priority must be a positive integer');
    }

    if (features && typeof features !== 'object') {
        errors.push('Features must be an object');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};