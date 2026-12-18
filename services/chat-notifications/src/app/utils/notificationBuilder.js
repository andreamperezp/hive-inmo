/**
 * Tipos de notificación válidos
 */
const VALID_NOTIFICATION_TYPES = [
    'contact_request', 'contact_accepted', 'post_like', 'post_comment', 'post_share',
    'comment_reply', 'message_unread', 'message_new', 'community_invite', 'community_join',
    // Tipos específicos de comunidad
    'community_post_new', 'community_post_comment', 'community_post_like',
    'community_post_tag', 'community_post_share', 'community_member_join',
    'community_join_request',
    // Moderación
    'content_deleted', 'community_member_blocked', 'community_member_removed',
    // Comunidad - Roles
    'community_role_changed',
    // Pagos - Suscripciones
    'payment_subscription_approved', 'payment_subscription_upgrade', 'payment_subscription_downgrade',
    'payment_subscription_cancelled', 'payment_subscription_expired',
    // Pagos - Anuncios
    'payment_ad_approved', 'payment_ad_rejected',
    // Pagos - General
    'payment_failed'
];

/**
 * Estructura estándar del body para todas las notificaciones
 * {
 *   "type": "notification_type",
 *   "recipientId": "uuid",
 *   "actorName": "string",
 *   "actorId": "uuid",
 *   "resourceId": "uuid", // postId, communityId, chatId, etc.
 *   "resourceName": "string", // communityName, messagePreview, etc.
 *   "metadata": {} // datos adicionales específicos
 * }
 */

/**
 * Construir datos de notificación con estructura unificada
 */
const buildNotificationData = (standardPayload) => {
    const { type, recipientId, actorName, actorId, resourceId, resourceName, metadata = {} } = standardPayload;

    // Validar que no se notifique a sí mismo (excepto mensajes)
    if (recipientId === actorId && !type.includes('message')) {
        return null;
    }

    const baseNotification = {
        userId: recipientId,
        type,
        data: { actorId, resourceId, ...metadata }
    };

    switch (type) {
        case 'contact_request':
            return {
                ...baseNotification,
                title: 'Nueva solicitud de contacto',
                content: `${actorName} quiere conectar contigo`,
                link: `/red/solicitudes`
            };

        case 'contact_accepted':
            return {
                ...baseNotification,
                title: 'Solicitud aceptada',
                content: `${actorName} aceptó tu solicitud de contacto`,
                link: `/perfil/${actorId}`
            };

        case 'post_like':
            return {
                ...baseNotification,
                title: 'Le gustó tu post',
                content: `A ${actorName} le gustó tu publicación`,
                link: `/inicio?post=${resourceId}`
            };

        case 'post_comment':
            return {
                ...baseNotification,
                title: 'Nuevo comentario',
                content: `${actorName} comentó tu publicación`,
                link: `/inicio?post=${resourceId}`
            };

        case 'post_share':
            return {
                ...baseNotification,
                title: 'Post compartido',
                content: `${actorName} compartió tu publicación`,
                link: `/inicio?post=${resourceId}`
            };

        case 'comment_reply':
            return {
                ...baseNotification,
                title: 'Respuesta a tu comentario',
                content: `${actorName} respondió a tu comentario`,
                link: `/inicio?post=${resourceId}`
            };

        case 'message_unread':
            return {
                ...baseNotification,
                title: 'Mensajes sin leer',
                content: `Tienes ${metadata.messageCount || 1} mensaje(s) sin leer de ${actorName}`,
                link: `/mensajes`
            };

        case 'message_new':
            return {
                ...baseNotification,
                title: 'Nuevo mensaje',
                content: `${actorName}: ${resourceName || 'Nuevo mensaje'}`,
                link: `/mensajes`
            };

        case 'community_invite':
            return {
                ...baseNotification,
                title: 'Invitación a comunidad',
                content: `${actorName} te invitó a unirte a ${resourceName}`,
                link: `/comunidades/invitaciones`
            };

        case 'community_join':
            return {
                ...baseNotification,
                title: 'Agregado a comunidad',
                content: `Has sido agregado a la comunidad ${resourceName}`,
                link: `/comunidades/${resourceId}`
            };

        case 'community_post_new':
            return {
                ...baseNotification,
                title: 'Nuevo post en comunidad',
                content: `${actorName} publicó en ${resourceName}`,
                link: `/comunidades/${metadata.communityId}?post=${resourceId}`,
                data: { actorId, resourceId, communityId: metadata.communityId, ...metadata }
            };

        case 'community_post_comment':
            return {
                ...baseNotification,
                title: 'Comentario en comunidad',
                content: `${actorName} comentó un post en ${resourceName}`,
                link: `/comunidades/${metadata.communityId}?post=${resourceId}`,
                data: { actorId, resourceId, communityId: metadata.communityId, ...metadata }
            };

        case 'community_post_like':
            return {
                ...baseNotification,
                title: 'Like en comunidad',
                content: `A ${actorName} le gustó un post en ${resourceName}`,
                link: `/comunidades/${metadata.communityId}?post=${resourceId}`,
                data: { actorId, resourceId, communityId: metadata.communityId, ...metadata }
            };

        case 'community_post_tag':
            return {
                ...baseNotification,
                title: 'Te mencionaron en comunidad',
                content: `${actorName} te mencionó en un post de ${resourceName}`,
                link: `/comunidades/${metadata.communityId}?post=${resourceId}`,
                data: { actorId, resourceId, communityId: metadata.communityId, ...metadata }
            };

        case 'community_post_share':
            return {
                ...baseNotification,
                title: 'Post compartido en comunidad',
                content: `${actorName} compartió un post en ${resourceName}`,
                link: `/comunidades/${metadata.communityId}?post=${resourceId}`,
                data: { actorId, resourceId, communityId: metadata.communityId, ...metadata }
            };

        case 'community_member_join':
            return {
                ...baseNotification,
                title: 'Nuevo miembro en comunidad',
                content: `${actorName} se unió a ${resourceName}`,
                link: `/comunidades/${resourceId}`,
                data: { actorId, resourceId, communityId: resourceId, ...metadata }
            };

        case 'community_join_request':
            return {
                ...baseNotification,
                title: 'Solicitud de unión a comunidad',
                content: `${actorName} quiere unirse a ${resourceName}`,
                link: `/comunidades/gestion?tab=invitaciones`
            };

        case 'content_deleted':
            return {
                ...baseNotification,
                title: 'Contenido eliminado por moderación',
                content: `Bloqueamos tu ${metadata.contentType === 'post' ? 'publicación' : 'compartido'} porque no cumple con nuestras Normas. Razón: ${metadata.reason || 'Contenido inapropiado'}`,
                link: `/inicio`
            };

        case 'community_member_blocked':
            return {
                ...baseNotification,
                title: 'Bloqueado de comunidad',
                content: `Has sido bloqueado de la comunidad "${resourceName}".`,
                link: `/comunidades`,
                data: { actorId, resourceId, communityId: resourceId, ...metadata }
            };

        case 'community_member_removed':
            return {
                ...baseNotification,
                title: 'Expulsado de comunidad',
                content: `Has sido expulsado de la comunidad "${resourceName}" por un moderador.`,
                link: `/comunidades`,
                data: { actorId, resourceId, communityId: resourceId, ...metadata }
            };

        case 'community_role_changed':
            return {
                ...baseNotification,
                title: 'Cambio de rol en comunidad',
                content: `Tu rol en la comunidad "${resourceName}" ha sido cambiado a ${metadata.newRole}`,
                link: `/comunidades/${resourceId}`,
                data: { actorId, resourceId, communityId: resourceId, ...metadata }
            };

        case 'payment_subscription_approved':
            return {
                ...baseNotification,
                title: 'Pago de suscripción aprobado',
                content: `Tu suscripción al plan ${metadata.planName} ha sido activada. Monto: $${metadata.amount} ${metadata.currency}`,
                link: `/planes`
            };

        case 'payment_subscription_upgrade':
            return {
                ...baseNotification,
                title: 'Upgrade de plan exitoso',
                content: `Tu plan ha sido actualizado de ${metadata.oldPlanName} a ${metadata.newPlanName}. Nuevo precio: $${metadata.amount} ${metadata.currency}`,
                link: `/planes`
            };

        case 'payment_subscription_downgrade':
            return {
                ...baseNotification,
                title: 'Cambio de plan realizado',
                content: `Tu plan ha sido cambiado de ${metadata.oldPlanName} a ${metadata.newPlanName}`,
                link: `/planes`
            };

        case 'payment_subscription_cancelled':
            return {
                ...baseNotification,
                title: 'Suscripción cancelada',
                content: `Tu suscripción al plan ${metadata.planName} ha sido cancelada`,
                link: `/planes`
            };

        case 'payment_subscription_expired':
            return {
                ...baseNotification,
                title: 'Suscripción expirada',
                content: `Tu suscripción al plan ${metadata.planName} ha expirado`,
                link: `/planes`
            };

        case 'payment_ad_approved':
            return {
                ...baseNotification,
                title: 'Pago de anuncio aprobado',
                content: `Tu anuncio "${metadata.adTitle}" ha sido activado. Monto: $${metadata.amount} ${metadata.currency}`,
                link: `/anuncios`
            };

        case 'payment_ad_rejected':
            return {
                ...baseNotification,
                title: 'Pago de anuncio rechazado',
                content: `Tu anuncio "${metadata.adTitle}" no pudo ser procesado`,
                link: `/anuncios`
            };

        case 'payment_failed':
            return {
                ...baseNotification,
                title: 'Pago rechazado',
                content: `Tu pago de ${metadata.paymentType === 'subscription' ? 'suscripción' : 'anuncio'} no pudo ser procesado. Razón: ${metadata.reason}`,
                link: metadata.paymentType === 'subscription' ? `/planes` : `/anuncios`
            };
    }
};

module.exports = {
    VALID_NOTIFICATION_TYPES,
    buildNotificationData
};