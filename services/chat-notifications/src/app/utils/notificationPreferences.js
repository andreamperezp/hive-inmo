/**
 * Preferencias por defecto para notificaciones de usuario (plataforma)
 * NO incluye notificaciones específicas de comunidad
 */
const DEFAULT_PREFERENCES = {
  contact_request: true,
  contact_accepted: true,
  post_like: true,
  post_share: true,
  post_comment: true,
  comment_reply: true,
  message_new: true,
  message_unread: true,
  community_invite: true,
  community_join: true,
  community_join_request: true
};

/**
 * Tipos de notificación válidos para preferencias de usuario (plataforma)
 * NO incluye notificaciones específicas de comunidad
 */
const VALID_PREFERENCE_TYPES = [
  'contact_request',
  'contact_accepted', 
  'post_like',
  'post_share',
  'post_comment',
  'comment_reply',
  'message_new',
  'message_unread',
  'community_invite',
  'community_join',
  'community_join_request'
];

/**
 * Validar estructura de preferencias
 */
const validatePreferences = (preferences) => {
  if (!preferences || typeof preferences !== 'object') {
    return false;
  }

  for (const [type, value] of Object.entries(preferences)) {
    if (!VALID_PREFERENCE_TYPES.includes(type)) {
      return false;
    }
    
    if (typeof value !== 'boolean') {
      return false;
    }
  }
  
  return true;
};

module.exports = {
  DEFAULT_PREFERENCES,
  VALID_PREFERENCE_TYPES,
  validatePreferences
};