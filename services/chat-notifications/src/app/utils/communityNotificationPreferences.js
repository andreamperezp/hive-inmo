/**
 * Preferencias por defecto para notificaciones de comunidad
 */
const DEFAULT_COMMUNITY_PREFERENCES = {
  community_post_new: true,
  community_post_comment: true,
  community_post_like: false,
  community_post_tag: true,
  community_post_share: true,
  community_member_join: false
};

/**
 * Tipos de notificación válidos para comunidades
 */
const VALID_COMMUNITY_PREFERENCE_TYPES = [
  'community_post_new',
  'community_post_comment',
  'community_post_like',
  'community_post_tag',
  'community_post_share',
  'community_member_join'
];

/**
 * Validar estructura de preferencias de comunidad
 */
const validateCommunityPreferences = (preferences) => {
  if (!preferences || typeof preferences !== 'object') {
    return false;
  }

  for (const [type, value] of Object.entries(preferences)) {
    if (!VALID_COMMUNITY_PREFERENCE_TYPES.includes(type)) {
      return false;
    }
    
    if (typeof value !== 'boolean') {
      return false;
    }
  }
  
  return true;
};

module.exports = {
  DEFAULT_COMMUNITY_PREFERENCES,
  VALID_COMMUNITY_PREFERENCE_TYPES,
  validateCommunityPreferences
};