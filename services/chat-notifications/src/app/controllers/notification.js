const db = require("@/database/models");
const { onlineUsers } = require("../config");
const { VALID_NOTIFICATION_TYPES, buildNotificationData } = require("../utils/notificationBuilder");
const { DEFAULT_PREFERENCES } = require("../utils/notificationPreferences");
const axios = require('axios');

class NotificationController {
    /**
     * GET /notifications - Obtener notificaciones del usuario
     */
    getNotifications = async (req, res) => {
        try {
            const { userId, page = 1, limit = 20 } = req.query;
            const offset = (page - 1) * limit;

            const { count, rows } = await db.Notification.findAndCountAll({
                where: { user_id: userId, is_deleted: false },
                order: [['created_at', 'DESC']],
                limit: parseInt(limit),
                offset: parseInt(offset)
            });

            // Enriquecer notificaciones con avatarUrl del actor
            const enrichedNotifications = await this.enrichNotificationsWithUserData(rows);

            res.status(200).json({
                data: enrichedNotifications,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /notifications/:id/read - Marcar como leída
     */
    markAsRead = async (req, res) => {
        try {
            const { id } = req.params;
            const { userId } = req.query;

            const notification = await db.Notification.findOne({
                where: { id, user_id: userId }
            });

            if (!notification) {
                return res.status(404).json({ error: 'Notification not found' });
            }

            await notification.update({ is_read: true });
            res.status(200).json({ message: 'Notification marked as read' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /notifications/unread-count - Contador de no leídas
     */
    getUnreadCount = async (req, res) => {
        try {
            const { userId } = req.query;
            
            const count = await db.Notification.count({
                where: { user_id: userId, is_read: false, is_deleted: false }
            });

            res.status(200).json({ unreadCount: count });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /notifications/read-all - Marcar todas como leídas
     */
    markAllAsRead = async (req, res) => {
        try {
            const { userId } = req.query;

            await db.Notification.update(
                { is_read: true },
                { where: { user_id: userId, is_read: false, is_deleted: false } }
            );

            res.status(200).json({ message: 'All notifications marked as read' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /notifications/:id - Eliminar notificación (soft delete)
     */
    deleteNotification = async (req, res) => {
        try {
            const { id } = req.params;
            const { userId } = req.query;

            const notification = await db.Notification.findOne({
                where: { id, user_id: userId, is_deleted: false }
            });

            if (!notification) {
                return res.status(404).json({ error: 'Notification not found' });
            }

            await notification.update({ is_deleted: true });
            res.status(200).json({ message: 'Notification deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /notifications - Eliminar todas las notificaciones (soft delete)
     */
    deleteAllNotifications = async (req, res) => {
        try {
            const { userId } = req.query;

            await db.Notification.update(
                { is_deleted: true },
                { where: { user_id: userId, is_deleted: false } }
            );

            res.status(200).json({ message: 'All notifications deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /notifications - Crear y enviar notificación (ÚNICO ENDPOINT)
     * Body estándar: {
     *   "type": "notification_type",
     *   "recipientId": "uuid",
     *   "actorName": "string",
     *   "actorId": "uuid",
     *   "resourceId": "uuid",
     *   "resourceName": "string",
     *   "metadata": {}
     * }
     */
    createNotification = async (req, res) => {
        try {
            const { type, recipientId, actorName, actorId, resourceId, resourceName, metadata } = req.body;

            // Validar campos obligatorios
            if (!type || !recipientId || !actorName || !actorId) {
                return res.status(400).json({ 
                    error: 'Missing required fields: type, recipientId, actorName, actorId' 
                });
            }

            if (!VALID_NOTIFICATION_TYPES.includes(type)) {
                return res.status(400).json({ 
                    error: `Invalid notification type. Valid types: ${VALID_NOTIFICATION_TYPES.join(', ')}` 
                });
            }

            const standardPayload = {
                type,
                recipientId,
                actorName,
                actorId,
                resourceId,
                resourceName,
                metadata
            };

            const notificationData = buildNotificationData(standardPayload);
            
            if (!notificationData) {
                return res.status(400).json({ 
                    error: 'Cannot create notification (self-notification or invalid data)' 
                });
            }

            const notification = await this.createAndSendNotification(req.io, notificationData);

            res.status(201).json({ 
                message: 'Notification sent successfully',
                notification 
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Método helper para crear y enviar notificación
     */
    async createAndSendNotification(io, notificationData) {
        const { userId, type, title, content, data = {}, link = null } = notificationData;

        // Extraer communityId de data si existe
        const communityId = data.communityId || null;

        // Verificar preferencias del usuario (con communityId para notificaciones de comunidad)
        const shouldSend = await this.checkUserPreferences(userId, type, communityId);
        if (!shouldSend.inApp) {
            console.log(`Notification blocked by preferences: ${type} for user ${userId}${communityId ? ` in community ${communityId}` : ''}`);
            return null; // No enviar notificación in-app
        }

        // Crear en BD
        const notification = await db.Notification.create({
            user_id: userId,
            type,
            title,
            content,
            data,
            link
        });

        // Enviar por WebSocket si está online
        const socketId = onlineUsers.get(userId);
        
        if (socketId) {
            // Enriquecer notificación con avatarUrl antes de emitir
            const enrichedNotifications = await this.enrichNotificationsWithUserData([notification]);
            const enrichedNotification = enrichedNotifications[0];
            
            io.to(userId).emit('new_notification', {
                id: enrichedNotification.id,
                type: enrichedNotification.type,
                title: enrichedNotification.title,
                content: enrichedNotification.content,
                data: enrichedNotification.data,
                link: enrichedNotification.link,
                is_read: false,
                created_at: enrichedNotification.created_at,
                actorAvatarUrl: enrichedNotification.actorAvatarUrl
            });
        }

        return notification;
    }

    /**
     * Verificar preferencias del usuario para un tipo de notificación
     * @param {string} userId - ID del usuario
     * @param {string} notificationType - Tipo de notificación
     * @param {string} communityId - ID de comunidad (opcional)
     */
    async checkUserPreferences(userId, notificationType, communityId = null) {
        try {
            // Notificaciones específicas de comunidad (solo verificar preferencias de comunidad)
            const communitySpecificTypes = [
                'community_post_new',
                'community_post_comment',
                'community_post_like',
                'community_post_tag',
                'community_post_share',
                'community_member_join'
            ];

            // Si es notificación específica de comunidad
            if (communitySpecificTypes.includes(notificationType)) {
                if (!communityId) {
                    console.error(`Community notification ${notificationType} without communityId`);
                    return { inApp: false };
                }

                const communityPrefs = await db.CommunityNotificationPreferences.findOne({
                    where: { 
                        user_id: userId, 
                        community_id: communityId 
                    }
                });

                const { DEFAULT_COMMUNITY_PREFERENCES } = require('../utils/communityNotificationPreferences');
                const communitySettings = communityPrefs 
                    ? communityPrefs.preferences 
                    : DEFAULT_COMMUNITY_PREFERENCES;

                const isEnabled = communitySettings[notificationType] !== undefined
                    ? communitySettings[notificationType]
                    : true;

                return { inApp: isEnabled };
            }

            // Para notificaciones de plataforma (no específicas de comunidad)
            const userPreferences = await db.NotificationPreferences.findOne({
                where: { user_id: userId }
            });

            const preferences = userPreferences ? userPreferences.preferences : DEFAULT_PREFERENCES;
            const isEnabled = preferences[notificationType] !== undefined 
                ? preferences[notificationType] 
                : true;

            return { inApp: isEnabled };
        } catch (error) {
            console.error('Error checking preferences:', error);
            return { inApp: true };
        }
    }

    /**
     * Enriquecer notificaciones con datos del usuario (avatarUrl)
     */
    async enrichNotificationsWithUserData(notifications) {
        try {
            const actorIds = [...new Set(
                notifications
                    .map(n => n.data?.actorId)
                    .filter(id => id)
            )];

            if (actorIds.length === 0) {
                return notifications.map(n => n.toJSON());
            }

            const baseUrl = process.env.MAIN_API_URL || 'http://localhost:3001/api/v1';
            const security = process.env.CHAT_SECURITY_KEY || 'chat-access-2024';
            
            const userDataMap = new Map();
            
            for (const actorId of actorIds) {
                try {
                    const response = await axios.get(`${baseUrl}/users/get-users-chat`, {
                        params: {
                            security,
                            id: actorId
                        },
                        timeout: 3000
                    });
                    
                    if (response.data?.user?.avatarUrl) {
                        userDataMap.set(actorId, {
                            avatarUrl: response.data.user.avatarUrl
                        });
                    }
                } catch (error) {
                    // Silently continue if user data fetch fails
                    continue;
                }
            }

            return notifications.map(notification => {
                const actorId = notification.data?.actorId;
                const userData = userDataMap.get(actorId);
                
                if (userData) {
                    return {
                        ...notification.toJSON(),
                        actorAvatarUrl: userData.avatarUrl  
                    };
                }
                
                return notification.toJSON();
            });
        } catch (error) {
            return notifications.map(n => n.toJSON());
        }
    }
}

module.exports = NotificationController;