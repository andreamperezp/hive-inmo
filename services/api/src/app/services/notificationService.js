const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4001/api/chat-notification/v1';
const API_KEY = process.env.NOTIFICATION_API_KEY || 'your-api-key';

class NotificationService {
    /**
     * Método base para enviar notificaciones al microservicio
     */
    async sendNotification(payload) {
        try {
            const response = await fetch(`${NOTIFICATION_SERVICE_URL}/notifications`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_KEY}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                console.error('❌ Notification service error:', response.status, await response.text());
            }
        } catch (error) {
            console.error('❌ [NOTIFICATION-SERVICE] Error de conexión:', error.message);
        }
    }

    // ===== NOTIFICACIONES DE CONTACTOS =====
    contactRequest(recipientId, actorName, actorId) {
        return this.sendNotification({
            type: 'contact_request',
            recipientId,
            actorName,
            actorId
        });
    }

    contactAccepted(recipientId, actorName, actorId) {
        return this.sendNotification({
            type: 'contact_accepted',
            recipientId,
            actorName,
            actorId
        });
    }

    // ===== NOTIFICACIONES DE POSTS =====
    postLike(recipientId, actorName, actorId, resourceId) {
        return this.sendNotification({
            type: 'post_like',
            recipientId,
            actorName,
            actorId,
            resourceId
        });
    }

    postComment(recipientId, actorName, actorId, resourceId, metadata = {}) {
        return this.sendNotification({
            type: 'post_comment',
            recipientId,
            actorName,
            actorId,
            resourceId,
            metadata
        });
    }

    commentReply(recipientId, actorName, actorId, resourceId, metadata = {}) {
        return this.sendNotification({
            type: 'comment_reply',
            recipientId,
            actorName,
            actorId,
            resourceId,
            metadata
        });
    }

    postShare(recipientId, actorName, actorId, resourceId, metadata = {}) {
        return this.sendNotification({
            type: 'post_share',
            recipientId,
            actorName,
            actorId,
            resourceId,
            metadata
        });
    }

    // ===== NOTIFICACIONES DE COMUNIDAD =====
    communityPostNew(recipientId, actorName, actorId, resourceId, resourceName, communityId) {
        return this.sendNotification({
            type: 'community_post_new',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId }
        });
    }

    communityPostComment(recipientId, actorName, actorId, resourceId, resourceName, communityId, commentId = null) {
        return this.sendNotification({
            type: 'community_post_comment',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId, commentId }
        });
    }

    communityPostLike(recipientId, actorName, actorId, resourceId, resourceName, communityId) {
        return this.sendNotification({
            type: 'community_post_like',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId }
        });
    }

    communityPostTag(recipientId, actorName, actorId, resourceId, resourceName, communityId) {
        return this.sendNotification({
            type: 'community_post_tag',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId }
        });
    }

    communityPostShare(recipientId, actorName, actorId, resourceId, resourceName, communityId) {
        return this.sendNotification({
            type: 'community_post_share',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId }
        });
    }

    communityMemberJoin(recipientId, actorName, actorId, resourceId, resourceName) {
        return this.sendNotification({
            type: 'community_member_join',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: { communityId: resourceId }
        });
    }

    communityJoin(recipientId, actorName, actorId, resourceId, resourceName) {
        return this.sendNotification({
            type: 'community_join',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName
        });
    }

    communityInvite(recipientId, actorName, actorId, resourceId, resourceName) {
        return this.sendNotification({
            type: 'community_invite',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName
        });
    }

    communityJoinRequest(recipientId, actorName, actorId, resourceId, resourceName) {
        return this.sendNotification({
            type: 'community_join_request',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName
        });
    }

    communityJoinRequestWithHistory(recipientId, actorName, actorId, resourceId, resourceName, historyMessage) {
        return this.sendNotification({
            type: 'community_join_request',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: {
                historyNote: historyMessage
            }
        });
    }

    // ===== NOTIFICACIONES DE MODERACIÓN =====
    contentDeleted(recipientId, actorName, actorId, contentType, contentId, reason) {
        return this.sendNotification({
            type: 'content_deleted',
            recipientId,
            actorName,
            actorId,
            metadata: {
                contentType,
                contentId,
                reason
            }
        });
    }

    communityMemberBlocked(recipientId, actorName, actorId, resourceId, resourceName, reason) {
        return this.sendNotification({
            type: 'community_member_blocked',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: {
                communityId: resourceId,
                reason
            }
        });
    }

    communityMemberRemoved(recipientId, actorName, actorId, resourceId, resourceName) {
        return this.sendNotification({
            type: 'community_member_removed',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: {
                communityId: resourceId
            }
        });
    }

    communityRoleChanged(recipientId, actorName, actorId, resourceId, resourceName, newRole) {
        return this.sendNotification({
            type: 'community_role_changed',
            recipientId,
            actorName,
            actorId,
            resourceId,
            resourceName,
            metadata: {
                communityId: resourceId,
                newRole
            }
        });
    }

    // ===== NOTIFICACIONES DE PAGOS =====
    paymentSubscriptionApproved(recipientId, planName, amount, currency = 'ARS') {
        return this.sendNotification({
            type: 'payment_subscription_approved',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                planName,
                amount,
                currency
            }
        });
    }

    paymentSubscriptionUpgrade(recipientId, oldPlanName, newPlanName, amount, currency = 'ARS') {
        return this.sendNotification({
            type: 'payment_subscription_upgrade',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                oldPlanName,
                newPlanName,
                amount,
                currency
            }
        });
    }

    paymentSubscriptionDowngrade(recipientId, oldPlanName, newPlanName) {
        return this.sendNotification({
            type: 'payment_subscription_downgrade',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                oldPlanName,
                newPlanName
            }
        });
    }

    paymentAdApproved(recipientId, adTitle, amount, currency = 'ARS') {
        return this.sendNotification({
            type: 'payment_ad_approved',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                adTitle,
                amount,
                currency
            }
        });
    }

    paymentFailed(recipientId, paymentType, reason) {
        return this.sendNotification({
            type: 'payment_failed',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                paymentType,
                reason
            }
        });
    }

    subscriptionCancelledByFunds(recipientId, planName) {
        return this.sendNotification({
            type: 'payment_failed',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                paymentType: 'subscription',
                reason: `Suscripción ${planName} cancelada por falta de fondos`
            }
        });
    }

    subscriptionCancelledByMP(recipientId, planName) {
        return this.sendNotification({
            type: 'payment_failed',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                paymentType: 'subscription',
                reason: `Suscripción ${planName} cancelada por MercadoPago`
            }
        });
    }

    subscriptionCancelledByUser(recipientId, planName) {
        return this.sendNotification({
            type: 'payment_failed',
            recipientId,
            actorName: 'Sistema APIA',
            actorId: 'system',
            metadata: {
                paymentType: 'subscription',
                reason: `Suscripción ${planName} cancelada por el usuario`
            }
        });
    }

    // ===== NOTIFICACIONES MASIVAS PARA COMUNIDADES =====
    /**
     * Notificar a todos los miembros de una comunidad (excepto al actor)
     */
    async notifyCommunityMembers(memberIds, actorId, actorName, notificationType, resourceId, resourceName, communityId) {
        const notifications = memberIds
            .filter(memberId => memberId !== actorId)
            .map(memberId => {
                switch (notificationType) {
                    case 'community_post_new':
                        return this.communityPostNew(memberId, actorName, actorId, resourceId, resourceName, communityId);
                    case 'community_post_comment':
                        return this.communityPostComment(memberId, actorName, actorId, resourceId, resourceName, communityId);
                    case 'community_post_like':
                        return this.communityPostLike(memberId, actorName, actorId, resourceId, resourceName, communityId);
                    case 'community_post_share':
                        return this.communityPostShare(memberId, actorName, actorId, resourceId, resourceName, communityId);
                    case 'community_member_join':
                        return this.communityMemberJoin(memberId, actorName, actorId, resourceId, resourceName);
                    default:
                        return Promise.resolve();
                }
            });

        await Promise.allSettled(notifications);
    }
}

export default new NotificationService();