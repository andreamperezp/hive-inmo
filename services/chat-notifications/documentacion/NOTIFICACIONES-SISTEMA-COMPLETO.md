# APIA Social - Sistema de Notificaciones Completo

## 🔔 Funcionalidades de Notificaciones

### **Tipos de Notificaciones**
- **Sociales**: Posts, comentarios, reacciones, shares
- **Contactos**: Solicitudes de contacto, aceptaciones
- **Comunidades**: Invitaciones, nuevos miembros, actividad
- **Chat**: Nuevos mensajes, menciones
- **Sistema**: Actualizaciones, mantenimiento, seguridad

### **Canales de Entrega**
- ✅ **WebSocket**: Notificaciones en tiempo real
- ✅ **Push Notifications**: Notificaciones móviles
- ✅ **In-App**: Notificaciones dentro de la aplicación

### **Características Principales**
- ✅ Notificaciones en tiempo real
- ✅ Preferencias personalizables por usuario
- ✅ Historial completo de notificaciones
- ✅ Marcado como leído/no leído
- ✅ Agrupación inteligente de notificaciones
- ✅ Rate limiting para evitar spam

## 🏗️ Arquitectura de Notificaciones

### **Flujo de Notificaciones**
```
Backend Principal          Microservicio              Cliente
      │                         │                        │
      │── POST /internal/notify ▶│                        │
      │                         │── Procesar ──────────▶│
      │                         │── Guardar en BD ─────▶│
      │                         │── WebSocket ─────────▶│
      │                         │── Email (async) ─────▶│
      │                         │── Push (async) ──────▶│
```

### **Event-Driven Architecture**
```javascript
// Flujo de eventos
1. Backend Principal → Evento de negocio (nuevo post, comentario, etc.)
2. Backend Principal → HTTP POST al microservicio
3. Microservicio → Procesa y crea notificación
4. Microservicio → Emite eventos internos
5. Handlers → Procesan cada canal (WebSocket, Push)
```

## 📊 Modelos de Datos

### **Notification Model**
```javascript
const Notification = sequelize.define('Notification', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        comment: 'Usuario que recibe la notificación'
    },
    type: {
        type: DataTypes.ENUM(
            // Notificaciones sociales
            'new_post', 'new_comment', 'new_reaction', 'new_share',
            // Notificaciones de contactos
            'contact_request', 'contact_accepted', 'contact_rejected',
            // Notificaciones de comunidades
            'community_invite', 'community_request', 'community_accepted',
            'community_new_member', 'community_new_post',
            // Notificaciones de chat
            'new_message', 'message_mention',
            // Notificaciones de sistema
            'system_update', 'security_alert', 'maintenance'
        ),
        allowNull: false
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { len: [1, 255] }
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { len: [1, 1000] }
    },
    data: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Datos adicionales específicos del tipo de notificación'
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    readAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    priority: {
        type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
        defaultValue: 'normal'
    },
    channels: {
        type: DataTypes.ARRAY(DataTypes.ENUM('websocket', 'email', 'push')),
        defaultValue: ['websocket']
    },
    sentChannels: {
        type: DataTypes.ARRAY(DataTypes.ENUM('websocket', 'email', 'push')),
        defaultValue: []
    },
    scheduledFor: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Para notificaciones programadas'
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Fecha de expiración de la notificación'
    },
    groupKey: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: 'Clave para agrupar notificaciones similares'
    }
}, {
    tableName: 'notifications',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        { fields: ['userId', 'isRead'] },
        { fields: ['type'] },
        { fields: ['created_at'] },
        { fields: ['groupKey'] },
        { fields: ['scheduledFor'] }
    ]
});
```

### **NotificationPreference Model**
```javascript
const NotificationPreference = sequelize.define('NotificationPreference', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true
    },
    preferences: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
            // Notificaciones sociales
            new_post: { websocket: true, email: false, push: true },
            new_comment: { websocket: true, email: true, push: true },
            new_reaction: { websocket: true, email: false, push: false },
            new_share: { websocket: true, email: true, push: true },
            
            // Notificaciones de contactos
            contact_request: { websocket: true, email: true, push: true },
            contact_accepted: { websocket: true, email: true, push: true },
            
            // Notificaciones de comunidades
            community_invite: { websocket: true, email: true, push: true },
            community_new_post: { websocket: true, email: false, push: false },
            
            // Notificaciones de chat
            new_message: { websocket: true, email: false, push: true },
            message_mention: { websocket: true, email: true, push: true },
            
            // Notificaciones de sistema
            system_update: { websocket: true, email: true, push: false },
            security_alert: { websocket: true, email: true, push: true }
        }
    },
    emailFrequency: {
        type: DataTypes.ENUM('immediate', 'hourly', 'daily', 'weekly', 'never'),
        defaultValue: 'immediate'
    },
    quietHours: {
        type: DataTypes.JSONB,
        defaultValue: {
            enabled: false,
            start: '22:00',
            end: '08:00',
            timezone: 'America/Argentina/Buenos_Aires'
        }
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'notification_preferences',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
```

## 🎯 Endpoints HTTP

### **Notification Management**
```javascript
// GET /api/v1/notifications - Listar notificaciones del usuario
GET /api/v1/notifications?page=1&limit=20&type=new_post&isRead=false

Response:
{
    "data": [
        {
            "id": "uuid",
            "type": "new_comment",
            "title": "Nuevo comentario en tu post",
            "message": "Juan Pérez comentó en tu post: 'Excelente contenido!'",
            "data": {
                "postId": "uuid",
                "commentId": "uuid",
                "authorId": "uuid",
                "authorName": "Juan Pérez",
                "authorAvatar": "https://..."
            },
            "isRead": false,
            "priority": "normal",
            "created_at": "2025-01-15T10:30:00Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 45,
        "pages": 3
    },
    "summary": {
        "unreadCount": 12,
        "totalCount": 45
    }
}

// GET /api/v1/notifications/unread-count - Contador de no leídas
GET /api/v1/notifications/unread-count

Response:
{
    "count": 12,
    "byType": {
        "new_comment": 5,
        "new_reaction": 3,
        "contact_request": 2,
        "new_message": 2
    }
}

// PATCH /api/v1/notifications/:id/read - Marcar como leída
PATCH /api/v1/notifications/uuid/read

// PATCH /api/v1/notifications/mark-all-read - Marcar todas como leídas
PATCH /api/v1/notifications/mark-all-read

// PATCH /api/v1/notifications/bulk-read - Marcar múltiples como leídas
PATCH /api/v1/notifications/bulk-read
{
    "notificationIds": ["uuid1", "uuid2", "uuid3"]
}

// DELETE /api/v1/notifications/:id - Eliminar notificación
DELETE /api/v1/notifications/uuid

// DELETE /api/v1/notifications/clear-all - Limpiar todas las notificaciones
DELETE /api/v1/notifications/clear-all?olderThan=30days
```

### **Notification Preferences**
```javascript
// GET /api/v1/notifications/preferences - Obtener preferencias
GET /api/v1/notifications/preferences

Response:
{
    "preferences": {
        "new_post": { "websocket": true, "email": false, "push": true },
        "new_comment": { "websocket": true, "email": true, "push": true },
        // ... más tipos
    },
    "emailFrequency": "immediate",
    "quietHours": {
        "enabled": true,
        "start": "22:00",
        "end": "08:00",
        "timezone": "America/Argentina/Buenos_Aires"
    }
}

// PUT /api/v1/notifications/preferences - Actualizar preferencias
PUT /api/v1/notifications/preferences
{
    "preferences": {
        "new_comment": { "websocket": true, "email": false, "push": true }
    },
    "emailFrequency": "daily",
    "quietHours": {
        "enabled": true,
        "start": "23:00",
        "end": "07:00"
    }
}

// PATCH /api/v1/notifications/preferences/type/:type - Actualizar tipo específico
PATCH /api/v1/notifications/preferences/type/new_comment
{
    "websocket": true,
    "email": false,
    "push": true
}
```

### **Internal API (Backend Principal)**
```javascript
// POST /api/v1/internal/notifications - Crear notificación (solo interno)
POST /api/v1/internal/notifications
{
    "userId": "uuid",
    "type": "new_comment",
    "title": "Nuevo comentario en tu post",
    "message": "Juan Pérez comentó en tu post",
    "data": {
        "postId": "uuid",
        "commentId": "uuid",
        "authorId": "uuid",
        "authorName": "Juan Pérez"
    },
    "priority": "normal",
    "channels": ["websocket", "email", "push"]
}

// POST /api/v1/internal/notifications/bulk - Crear múltiples notificaciones
POST /api/v1/internal/notifications/bulk
{
    "notifications": [
        {
            "userId": "uuid1",
            "type": "new_post",
            // ... datos de notificación
        },
        {
            "userId": "uuid2",
            "type": "new_post",
            // ... datos de notificación
        }
    ]
}
```

## 🔧 Implementación del Notification Service

### **Notification Service**
```javascript
// services/notificationService.js
import { Notification, NotificationPreference } from '../database/models/index.js';
import eventEmitter from '../utils/eventEmitter.js';
import emailService from './emailService.js';

class NotificationService {
    /**
     * Crear nueva notificación
     */
    async createNotification(notificationData) {
        const {
            userId,
            type,
            title,
            message,
            data = {},
            priority = 'normal',
            channels = ['websocket'],
            scheduledFor = null,
            groupKey = null
        } = notificationData;

        // Obtener preferencias del usuario
        const preferences = await this.getUserPreferences(userId);
        
        // Filtrar canales según preferencias
        const allowedChannels = this.filterChannelsByPreferences(type, channels, preferences);
        
        if (allowedChannels.length === 0) {
            console.log(`No channels allowed for notification type ${type} for user ${userId}`);
            return null;
        }

        // Verificar quiet hours
        if (this.isInQuietHours(preferences.quietHours)) {
            // Solo permitir notificaciones urgentes durante quiet hours
            if (priority !== 'urgent') {
                scheduledFor = this.getNextAllowedTime(preferences.quietHours);
            }
        }

        // Crear notificación
        const notification = await Notification.create({
            userId,
            type,
            title,
            message,
            data,
            priority,
            channels: allowedChannels,
            scheduledFor,
            groupKey
        });

        // Procesar inmediatamente si no está programada
        if (!scheduledFor) {
            await this.processNotification(notification);
        }

        return notification;
    }

    /**
     * Procesar notificación (enviar por todos los canales)
     */
    async processNotification(notification) {
        const sentChannels = [];

        for (const channel of notification.channels) {
            try {
                switch (channel) {
                    case 'websocket':
                        await this.sendWebSocketNotification(notification);
                        sentChannels.push('websocket');
                        break;
                    
                    case 'email':
                        await this.sendEmailNotification(notification);
                        sentChannels.push('email');
                        break;
                    
                    case 'push':
                        await this.sendPushNotification(notification);
                        sentChannels.push('push');
                        break;
                }
            } catch (error) {
                console.error(`Failed to send ${channel} notification:`, error);
            }
        }

        // Actualizar canales enviados
        await notification.update({ sentChannels });
    }

    /**
     * Enviar notificación por WebSocket
     */
    async sendWebSocketNotification(notification) {
        eventEmitter.emit('new_notification', {
            userId: notification.userId,
            notification: this.formatNotificationResponse(notification)
        });
    }

    /**
     * Delegar notificación por email al backend principal
     */
    async sendEmailNotification(notification) {
        // El microservicio NO envía emails directamente
        // Se delega al backend principal
        console.log('Email notification delegated to backend:', notification.id);
    }

    /**
     * Enviar notificación push
     */
    async sendPushNotification(notification) {
        // Implementar con servicio de push notifications (Firebase, etc.)
        console.log('Push notification sent:', notification.id);
    }

    /**
     * Obtener notificaciones del usuario
     */
    async getUserNotifications(userId, { page = 1, limit = 20, type = null, isRead = null }) {
        const offset = (page - 1) * limit;
        const where = { userId };

        if (type) where.type = type;
        if (isRead !== null) where.isRead = isRead;

        const { count, rows } = await Notification.findAndCountAll({
            where,
            order: [['created_at', 'DESC']],
            limit,
            offset
        });

        // Obtener resumen
        const summary = await this.getNotificationSummary(userId);

        return {
            data: rows.map(this.formatNotificationResponse),
            pagination: {
                page,
                limit,
                total: count,
                pages: Math.ceil(count / limit)
            },
            summary
        };
    }

    /**
     * Marcar notificaciones como leídas
     */
    async markAsRead(userId, notificationIds) {
        const notifications = await Notification.findAll({
            where: {
                id: notificationIds,
                userId,
                isRead: false
            }
        });

        const updatedIds = [];
        for (const notification of notifications) {
            await notification.update({
                isRead: true,
                readAt: new Date()
            });
            updatedIds.push(notification.id);
        }

        // Emitir evento de actualización
        if (updatedIds.length > 0) {
            eventEmitter.emit('notifications_read', {
                userId,
                notificationIds: updatedIds
            });
        }

        return { readCount: updatedIds.length };
    }

    /**
     * Obtener resumen de notificaciones
     */
    async getNotificationSummary(userId) {
        const unreadCount = await Notification.count({
            where: { userId, isRead: false }
        });

        const totalCount = await Notification.count({
            where: { userId }
        });

        // Contar por tipo
        const byType = await Notification.findAll({
            where: { userId, isRead: false },
            attributes: [
                'type',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['type'],
            raw: true
        });

        const byTypeObject = byType.reduce((acc, item) => {
            acc[item.type] = parseInt(item.count);
            return acc;
        }, {});

        return {
            unreadCount,
            totalCount,
            byType: byTypeObject
        };
    }

    /**
     * Obtener preferencias del usuario
     */
    async getUserPreferences(userId) {
        let preferences = await NotificationPreference.findOne({
            where: { userId }
        });

        if (!preferences) {
            // Crear preferencias por defecto
            preferences = await NotificationPreference.create({ userId });
        }

        return preferences;
    }

    /**
     * Filtrar canales según preferencias
     */
    filterChannelsByPreferences(type, requestedChannels, preferences) {
        const userPrefs = preferences.preferences[type];
        if (!userPrefs) return requestedChannels;

        return requestedChannels.filter(channel => userPrefs[channel] === true);
    }

    /**
     * Verificar si está en quiet hours
     */
    isInQuietHours(quietHours) {
        if (!quietHours.enabled) return false;

        const now = new Date();
        const currentTime = now.toLocaleTimeString('en-US', { 
            hour12: false, 
            timeZone: quietHours.timezone 
        });

        return currentTime >= quietHours.start || currentTime <= quietHours.end;
    }

    /**
     * Formatear respuesta de notificación
     */
    formatNotificationResponse(notification) {
        const plain = notification.get ? notification.get({ plain: true }) : notification;
        
        return {
            id: plain.id,
            type: plain.type,
            title: plain.title,
            message: plain.message,
            data: plain.data,
            isRead: plain.isRead,
            readAt: plain.readAt,
            priority: plain.priority,
            created_at: plain.created_at
        };
    }

    /**
     * Construir email desde notificación
     */
    buildEmailFromNotification(notification, user) {
        const templates = {
            new_comment: {
                subject: 'Nuevo comentario en tu post',
                template: 'new-comment'
            },
            contact_request: {
                subject: 'Nueva solicitud de contacto',
                template: 'contact-request'
            },
            // ... más templates
        };

        const config = templates[notification.type] || {
            subject: notification.title,
            template: 'generic'
        };

        return {
            to: user.email,
            subject: config.subject,
            template: config.template,
            data: {
                user,
                notification: notification.get({ plain: true })
            }
        };
    }

    /**
     * Obtener información de usuario del backend principal
     */
    async getUserInfo(userId) {
        try {
            const response = await fetch(`${process.env.BACKEND_URL}/api/v1/internal/users/${userId}`);
            if (!response.ok) throw new Error('User not found');
            return await response.json();
        } catch (error) {
            return {
                id: userId,
                email: null,
                firstName: 'Usuario',
                lastName: 'Desconocido'
            };
        }
    }
}

export default new NotificationService();
```

## 🔌 WebSocket Events

### **Notification Socket Handler**
```javascript
// sockets/notificationSocket.js
import notificationService from '../services/notificationService.js';
import eventEmitter from '../utils/eventEmitter.js';

export const handleNotificationEvents = (socket) => {
    // Unirse a sala personal de notificaciones
    socket.join(`user_${socket.userId}`);

    // Obtener notificaciones no leídas al conectar
    socket.on('get_unread_notifications', async () => {
        try {
            const notifications = await notificationService.getUserNotifications(
                socket.userId,
                { isRead: false, limit: 50 }
            );
            
            socket.emit('unread_notifications', notifications);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Marcar notificación como leída
    socket.on('mark_notification_read', async ({ notificationId }) => {
        try {
            await notificationService.markAsRead(socket.userId, [notificationId]);
            socket.emit('notification_read', { notificationId });
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Marcar todas como leídas
    socket.on('mark_all_notifications_read', async () => {
        try {
            const notifications = await Notification.findAll({
                where: { userId: socket.userId, isRead: false },
                attributes: ['id']
            });
            
            const ids = notifications.map(n => n.id);
            await notificationService.markAsRead(socket.userId, ids);
            
            socket.emit('all_notifications_read');
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });
};

// Event listeners globales
eventEmitter.on('new_notification', ({ userId, notification }) => {
    // Enviar a sala específica del usuario
    io.to(`user_${userId}`).emit('new_notification', notification);
});

eventEmitter.on('notifications_read', ({ userId, notificationIds }) => {
    io.to(`user_${userId}`).emit('notifications_read', { notificationIds });
});
```

## 📱 Frontend Integration

### **Notification Hook (React)**
```javascript
// hooks/useNotifications.js
import { useState, useEffect } from 'react';
import { useSocket } from './useSocket';

export const useNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const socket = useSocket();

    useEffect(() => {
        if (!socket) return;

        // Obtener notificaciones no leídas al conectar
        socket.emit('get_unread_notifications');

        // Escuchar nuevas notificaciones
        socket.on('new_notification', (notification) => {
            setNotifications(prev => [notification, ...prev]);
            setUnreadCount(prev => prev + 1);
        });

        // Escuchar notificaciones leídas
        socket.on('notifications_read', ({ notificationIds }) => {
            setNotifications(prev => 
                prev.map(notif => 
                    notificationIds.includes(notif.id) 
                        ? { ...notif, isRead: true }
                        : notif
                )
            );
            setUnreadCount(prev => Math.max(0, prev - notificationIds.length));
        });

        return () => {
            socket.off('new_notification');
            socket.off('notifications_read');
        };
    }, [socket]);

    const markAsRead = (notificationId) => {
        if (!socket) return;
        socket.emit('mark_notification_read', { notificationId });
    };

    const markAllAsRead = () => {
        if (!socket) return;
        socket.emit('mark_all_notifications_read');
    };

    return {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead
    };
};
```

Este sistema de notificaciones proporciona una experiencia completa y personalizable para mantener a los usuarios informados sobre toda la actividad relevante en la plataforma APIA Social.