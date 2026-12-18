/**
 * Filtrar campos de perfil según plan de suscripción
 * @param {Object} user - Usuario con todos los campos
 * @param {string} observerPlanKey - Plan del usuario que observa (free, basic, full)
 * @returns {Object} Usuario con campos filtrados según plan
 */
export const filterUserFieldsByPlan = (user, observerPlanKey = 'free') => {
    // Copiar objeto completo
    const filtered = { ...user };

    // Plan FREE: eliminar solo campos sensibles
    if (observerPlanKey === 'free') {
        delete filtered.phone;
        delete filtered.email;
        delete filtered.emailVerified;
        delete filtered.websiteUrl;
        delete filtered.linkedinUrl;
        delete filtered.bio;
        
        // Filtrar campos dentro de profile
        if (filtered.profile) {
            filtered.profile = { ...filtered.profile };
            delete filtered.profile.websiteUrl;
            delete filtered.profile.linkedinUrl;
            delete filtered.profile.address; // address solo para BASIC y FULL
            delete filtered.profile.representative; // representative solo para BASIC y FULL
        }
    }

    // Plan BASIC: eliminar solo phone y email
    if (observerPlanKey === 'basic') {
        delete filtered.phone;
        delete filtered.email;
        delete filtered.emailVerified;
    }

    // Plan FULL: mantener todos los campos (no eliminar nada)

    return filtered;
};

/**
 * Filtrar array de usuarios según plan
 * @param {Array} users - Array de usuarios
 * @param {string} observerPlanKey - Plan del observador
 * @returns {Array} Array de usuarios filtrados
 */
export const filterUsersArrayByPlan = (users, observerPlanKey = 'free') => {
    return users.map(user => filterUserFieldsByPlan(user, observerPlanKey));
};
