/**
 * Validaciones reutilizables
 */

export const validateCreateAdData = (data) => {
    const { title, assetFile, position, contractDays, startDate, dailyMinutes } = data;
    const errors = [];

    if (!title || !assetFile || !position || !contractDays || !startDate) {
        errors.push('Missing required fields: title, assetFile, position, contractDays, startDate');
    }

    // Validar formato de fecha
    const start = new Date(startDate);
    if (isNaN(start.getTime())) {
        errors.push('Invalid startDate format. Use YYYY-MM-DD');
    }

    // Validar que la fecha no sea en el pasado
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
        errors.push('startDate cannot be in the past');
    }

    if (![1, 2, 3, 4].includes(position)) {
        errors.push('Position must be 1, 2, 3, or 4');
    }

    const validMinutes = [80, 160, 240, 320, 400];
    if (dailyMinutes && !validMinutes.includes(dailyMinutes)) {
        errors.push('dailyMinutes must be one of: 80, 160, 240, 320, 400');
    }

    if (contractDays < 1 || contractDays > 365) {
        errors.push('contractDays must be between 1 and 365');
    }

    return errors;
};

export const validateAvailabilityParams = (params) => {
    const { position, dailyMinutes, startDate, endDate } = params;
    const errors = [];

    if (!position || ![1, 2, 3, 4].includes(parseInt(position))) {
        errors.push('Position is required and must be 1, 2, 3, or 4');
    }

    const validMinutes = [80, 160, 240, 320, 400];
    if (!validMinutes.includes(parseInt(dailyMinutes))) {
        errors.push('dailyMinutes must be one of: 80, 160, 240, 320, 400');
    }

    if (!startDate || !endDate) {
        errors.push('startDate and endDate are required (YYYY-MM-DD format)');
    }

    // Validar formato de fechas
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        errors.push('Invalid date format. Use YYYY-MM-DD');
    }

    if (start > end) {
        errors.push('startDate must be before or equal to endDate');
    }

    return errors;
};

export const validateClientId = (clientId) => {
    if (!clientId) {
        throw new Error('clientId is required');
    }
};

/**
 * Validar formato UUID
 */
export const isValidUUID = (id) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(id);
};

export const validateUUID = (id, fieldName = 'ID') => {
    if (!id) {
        throw new Error(`${fieldName} is required`);
    }
    
    if (!isValidUUID(id)) {
        throw new Error(`Invalid ${fieldName} format`);
    }
};