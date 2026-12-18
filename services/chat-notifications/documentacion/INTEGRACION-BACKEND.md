# APIA Social - Integración con Backend Principal

## 🔄 Arquitectura de Integración

### **Comunicación Inter-Servicios**
```
Backend Principal (Puerto 3000)    ←→    Microservicio (Puerto 3001)
├── Autenticación                         ├── Chat en tiempo real
├── Posts y contenido                     ├── Notificaciones
├── Usuarios y perfiles                   ├── WebSockets
├── Comunidades                           └── Emails
├── Contactos                             
└── Administración                        
```

### **Flujos de Integración**
1. **Backend → Microservicio**: Eventos de negocio (posts, comentarios, etc.)
2. **Microservicio → Backend**: Consultas de información de usuarios
3. **Ambos servicios**: Autenticación JWT compartida

## 🔐 Autenticación Compartida

### **JWT Token Validation**
```javascript
// middlewares/auth.js (Microservicio)
import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1] || 
                 req.cookies?.accessToken;

    if (!token) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Access token required'
        });
    }

    try {
        // Usar la misma SECRET_JWT_KEY que el backend principal
        const decoded = jwt.verify(token, process.env.SECRET_JWT_KEY);
        req.user = decoded; // { userId, email, roleId }
        next();
    } catch (error) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Invalid or expired token'
        });
    }
};
```

### **Variables de Entorno Compartidas**
```bash
# .env (Ambos servicios deben tener la misma clave)
SECRET_JWT_KEY=your-shared-secret-key
```

## 📡 API de Comunicación Interna

### **Backend Principal → Microservicio**

#### **Crear Notificación**
```javascript
// Backend Principal - services/notificationIntegration.js
class NotificationIntegration {
    constructor() {
        this.microserviceUrl = process.env.MICROSERVICE_URL || 'http://localhost:3001';
    }

    async sendNotification(notificationData) {
        try {
            const response = await fetch(`${this.microserviceUrl}/api/v1/internal/notifications`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`
                },
                body: JSON.stringify(notificationData)
            });

            if (!response.ok) {
                throw new Error(`Microservice error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Failed to send notification to microservice:', error);
            // No lanzar error para no afectar el flujo principal
        }
    }

    // Notificación de nuevo comentario
    async notifyNewComment(comment, post, author) {
        if (post.userId === comment.userId) return; // No notificar al autor del post

        await this.sendNotification({
            userId: post.userId,
            type: 'new_comment',
            title: 'Nuevo comentario en tu post',
            message: `${author.firstName} ${author.lastName} comentó en tu post`,
            data: {
                postId: post.id,
                commentId: comment.id,
                authorId: author.id,
                authorName: `${author.firstName} ${author.lastName}`,
                authorAvatar: author.avatarUrl,
                commentContent: comment.content.substring(0, 100)
            },
            priority: 'normal',
            channels: ['websocket', 'email', 'push']
        });
    }

    // Notificación de nueva reacción
    async notifyNewReaction(reaction, post, author) {
        if (post.userId === reaction.userId) return; // No notificar al autor del post

        await this.sendNotification({
            userId: post.userId,
            type: 'new_reaction',
            title: 'Nueva reacción en tu post',
            message: `A ${author.firstName} ${author.lastName} le gustó tu post`,
            data: {
                postId: post.id,
                reactionId: reaction.id,
                reactionType: reaction.type,
                authorId: author.id,
                authorName: `${author.firstName} ${author.lastName}`,
                authorAvatar: author.avatarUrl
            },
            priority: 'low',
            channels: ['websocket', 'push']
        });
    }

    // Notificación de solicitud de contacto
    async notifyContactRequest(request, sender) {
        await this.sendNotification({
            userId: request.receiverId,
            type: 'contact_request',
            title: 'Nueva solicitud de contacto',
            message: `${sender.firstName} ${sender.lastName} quiere conectar contigo`,
            data: {
                requestId: request.id,
                senderId: sender.id,
                senderName: `${sender.firstName} ${sender.lastName}`,
                senderAvatar: sender.avatarUrl,
                senderCompany: sender.company
            },
            priority: 'normal',
            channels: ['websocket', 'email', 'push']
        });
    }

    // Notificación de invitación a comunidad
    async notifyCommunityInvite(invite, community, inviter) {
        await this.sendNotification({
            userId: invite.userId,
            type: 'community_invite',
            title: 'Invitación a comunidad',
            message: `${inviter.firstName} te invitó a unirte a ${community.name}`,
            data: {
                inviteId: invite.id,
                communityId: community.id,
                communityName: community.name,
                inviterId: inviter.id,
                inviterName: `${inviter.firstName} ${inviter.lastName}`
            },
            priority: 'normal',
            channels: ['websocket', 'email', 'push']
        });
    }
}

export default new NotificationIntegration();
```

### **Microservicio → Backend Principal**

#### **Obtener Información de Usuario**
```javascript
// Microservicio - services/backendIntegration.js
class BackendIntegration {
    constructor() {
        this.backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    }

    async getUserInfo(userId) {
        try {
            const response = await fetch(`${this.backendUrl}/api/v1/internal/users/${userId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`
                }
            });

            if (!response.ok) {
                throw new Error(`Backend error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`Failed to get user info for ${userId}:`, error);
            return {
                id: userId,
                firstName: 'Usuario',
                lastName: 'Desconocido',
                email: null,
                avatarUrl: null
            };
        }
    }

    async getMultipleUsersInfo(userIds) {
        try {
            const response = await fetch(`${this.backendUrl}/api/v1/internal/users/bulk`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`
                },
                body: JSON.stringify({ userIds })
            });

            if (!response.ok) {
                throw new Error(`Backend error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Failed to get multiple users info:', error);
            return userIds.map(id => ({
                id,
                firstName: 'Usuario',
                lastName: 'Desconocido',
                email: null,
                avatarUrl: null
            }));
        }
    }
}

export default new BackendIntegration();
```

## 🔧 Endpoints Internos

### **Backend Principal - Internal API**

#### **GET /api/v1/internal/users/:id**
```javascript
// Backend Principal - controllers/internalController.js
class InternalController {
    // Obtener información básica de usuario para el microservicio
    getUserInfo = asyncHandler(async (req, res) => {
        const { id } = req.params;

        const user = await User.findByPk(id, {
            attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl'],
            include: [{
                model: Role,
                as: 'role',
                attributes: ['key']
            }]
        });

        if (!user) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'User not found'
            });
        }

        res.status(200).json({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            avatarUrl: user.avatarUrl,
            role: user.role.key
        });
    });

    // Obtener múltiples usuarios
    getMultipleUsers = asyncHandler(async (req, res) => {
        const { userIds } = req.body;

        const users = await User.findAll({
            where: { id: userIds },
            attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl'],
            include: [{
                model: Role,
                as: 'role',
                attributes: ['key']
            }]
        });

        const formattedUsers = users.map(user => ({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            avatarUrl: user.avatarUrl,
            role: user.role.key
        }));

        res.status(200).json(formattedUsers);
    });
}
```

### **Microservicio - Internal API**

#### **POST /api/v1/internal/notifications**
```javascript
// Microservicio - controllers/internalController.js
class InternalController {
    // Crear notificación desde el backend principal
    createNotification = asyncHandler(async (req, res) => {
        const notificationData = req.body;

        const notification = await notificationService.createNotification(notificationData);

        if (!notification) {
            return res.status(200).json({
                message: 'Notification filtered by user preferences'
            });
        }

        res.status(201).json({
            id: notification.id,
            userId: notification.userId,
            type: notification.type,
            created_at: notification.created_at
        });
    });

    // Crear múltiples notificaciones
    createBulkNotifications = asyncHandler(async (req, res) => {
        const { notifications } = req.body;
        const createdNotifications = [];

        for (const notificationData of notifications) {
            try {
                const notification = await notificationService.createNotification(notificationData);
                if (notification) {
                    createdNotifications.push({
                        id: notification.id,
                        userId: notification.userId,
                        created_at: notification.created_at
                    });
                }
            } catch (error) {
                console.error('Failed to create notification:', error);
            }
        }

        res.status(201).json({
            message: 'Bulk notifications processed',
            count: createdNotifications.length,
            notifications: createdNotifications
        });
    });
}
```

## 🔒 Middleware de Autenticación Interna

### **Internal API Key Validation**
```javascript
// middlewares/internalAuth.js
export const authenticateInternalAPI = (req, res, next) => {
    const apiKey = req.headers.authorization?.split(' ')[1];

    if (!apiKey) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Internal API key required'
        });
    }

    if (apiKey !== process.env.INTERNAL_API_KEY) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Invalid internal API key'
        });
    }

    next();
};
```

## 📊 Integración de Eventos

### **Event-Driven Integration**
```javascript
// Backend Principal - services/eventService.js
import notificationIntegration from './notificationIntegration.js';

class EventService {
    // Evento: Nuevo post creado
    async onPostCreated(post, author) {
        // Notificar a seguidores/contactos
        const followers = await this.getPostFollowers(post);
        
        for (const follower of followers) {
            await notificationIntegration.sendNotification({
                userId: follower.id,
                type: 'new_post',
                title: 'Nuevo post de tu contacto',
                message: `${author.firstName} ${author.lastName} publicó algo nuevo`,
                data: {
                    postId: post.id,
                    authorId: author.id,
                    authorName: `${author.firstName} ${author.lastName}`,
                    authorAvatar: author.avatarUrl,
                    postContent: post.content.substring(0, 100)
                },
                priority: 'low',
                channels: ['websocket', 'push']
            });
        }
    }

    // Evento: Comentario creado
    async onCommentCreated(comment, post, author) {
        await notificationIntegration.notifyNewComment(comment, post, author);
    }

    // Evento: Reacción creada
    async onReactionCreated(reaction, post, author) {
        await notificationIntegration.notifyNewReaction(reaction, post, author);
    }

    // Evento: Solicitud de contacto
    async onContactRequestCreated(request, sender) {
        await notificationIntegration.notifyContactRequest(request, sender);
    }

    // Evento: Contacto aceptado
    async onContactAccepted(request, accepter) {
        await notificationIntegration.sendNotification({
            userId: request.senderId,
            type: 'contact_accepted',
            title: 'Solicitud de contacto aceptada',
            message: `${accepter.firstName} ${accepter.lastName} aceptó tu solicitud de contacto`,
            data: {
                requestId: request.id,
                accepterId: accepter.id,
                accepterName: `${accepter.firstName} ${accepter.lastName}`,
                accepterAvatar: accepter.avatarUrl
            },
            priority: 'normal',
            channels: ['websocket', 'email', 'push']
        });
    }
}

export default new EventService();
```

## 🧪 Testing de Integración

### **Integration Tests**
```javascript
// tests/integration/backendIntegration.test.js
import request from 'supertest';
import app from '../../src/app/index.js';

describe('Backend Integration', () => {
    const internalApiKey = process.env.INTERNAL_API_KEY;

    describe('POST /api/v1/internal/notifications', () => {
        it('should create notification from backend', async () => {
            const notificationData = {
                userId: 'user-uuid',
                type: 'new_comment',
                title: 'Nuevo comentario',
                message: 'Alguien comentó en tu post',
                data: {
                    postId: 'post-uuid',
                    authorName: 'Juan Pérez'
                }
            };

            const response = await request(app)
                .post('/api/v1/internal/notifications')
                .set('Authorization', `Bearer ${internalApiKey}`)
                .send(notificationData)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body.type).toBe('new_comment');
        });

        it('should reject request without API key', async () => {
            const notificationData = {
                userId: 'user-uuid',
                type: 'new_comment',
                title: 'Test',
                message: 'Test'
            };

            await request(app)
                .post('/api/v1/internal/notifications')
                .send(notificationData)
                .expect(401);
        });
    });
});
```

## 🔄 Sincronización de Datos

### **Data Consistency**
```javascript
// utils/dataSync.js
class DataSyncService {
    // Sincronizar información de usuario cuando cambia en el backend
    async syncUserInfo(userId, updatedData) {
        // Actualizar cache local si existe
        if (this.userCache.has(userId)) {
            this.userCache.set(userId, {
                ...this.userCache.get(userId),
                ...updatedData,
                lastSync: new Date()
            });
        }

        // Notificar a conexiones WebSocket activas del usuario
        eventEmitter.emit('user_info_updated', {
            userId,
            updatedData
        });
    }

    // Cache de usuarios con TTL
    constructor() {
        this.userCache = new Map();
        this.cacheTTL = 5 * 60 * 1000; // 5 minutos
        
        // Limpiar cache periódicamente
        setInterval(() => {
            this.cleanExpiredCache();
        }, 60000); // Cada minuto
    }

    cleanExpiredCache() {
        const now = Date.now();
        for (const [userId, userData] of this.userCache.entries()) {
            if (now - userData.lastSync > this.cacheTTL) {
                this.userCache.delete(userId);
            }
        }
    }
}

export default new DataSyncService();
```

## 📈 Monitoring de Integración

### **Health Checks**
```javascript
// utils/healthCheck.js
class HealthCheckService {
    async checkBackendConnection() {
        try {
            const response = await fetch(`${process.env.BACKEND_URL}/api/v1/health`, {
                timeout: 5000
            });
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    async getIntegrationStatus() {
        const backendStatus = await this.checkBackendConnection();
        
        return {
            backend: backendStatus ? 'connected' : 'disconnected',
            lastCheck: new Date().toISOString()
        };
    }
}

export default new HealthCheckService();
```

Esta integración garantiza comunicación fluida y confiable entre el backend principal y el microservicio de Chat y Notificaciones de APIA Social.