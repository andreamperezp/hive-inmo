# APIA Social - Sistema WebSocket Completo

## 🔌 Arquitectura WebSocket

### **Socket.IO Implementation**
```javascript
// server.js - Configuración principal
import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './src/app/index.js';
import { setupSocketHandlers } from './src/app/sockets/index.js';

const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true,
        methods: ["GET", "POST"]
    },
    transports: ['websocket', 'polling']
});

// Configurar handlers de socket
setupSocketHandlers(io);

server.listen(process.env.PORT || 3001);
```

### **Estructura de Salas**
```javascript
// Organización de salas en Socket.IO
user_${userId}              // Sala personal del usuario
chat_${chatId}             // Sala específica de chat
community_${communityId}   // Sala de comunidad
online_users              // Usuarios conectados
admin_room               // Sala de administradores
```

## 🔐 Autenticación WebSocket

### **Socket Authentication Middleware**
```javascript
// middlewares/socketAuth.js
import jwt from 'jsonwebtoken';

export const authenticateSocket = (socket, next) => {
    try {
        // Obtener token del handshake
        const token = socket.handshake.auth.token || 
                     socket.handshake.headers.authorization?.split(' ')[1];

        if (!token) {
            return next(new Error('Authentication token required'));
        }

        // Verificar JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Agregar datos del usuario al socket
        socket.userId = decoded.userId;
        socket.userEmail = decoded.email;
        socket.userRole = decoded.roleId;
        
        console.log(`Socket authenticated for user: ${socket.userId}`);
        next();
    } catch (error) {
        console.error('Socket authentication failed:', error.message);
        next(new Error('Authentication failed'));
    }
};
```

### **Connection Handler**
```javascript
// sockets/connectionHandler.js
import { authenticateSocket } from '../middlewares/socketAuth.js';

export const handleConnection = (io) => {
    // Middleware de autenticación
    io.use(authenticateSocket);

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.userId}`);

        // Unirse a sala personal
        socket.join(`user_${socket.userId}`);
        
        // Unirse a sala de usuarios online
        socket.join('online_users');

        // Notificar estado online
        socket.broadcast.emit('user_status_changed', {
            userId: socket.userId,
            isOnline: true,
            timestamp: new Date().toISOString()
        });

        // Manejar desconexión
        socket.on('disconnect', (reason) => {
            console.log(`User disconnected: ${socket.userId}, reason: ${reason}`);
            
            // Notificar estado offline
            socket.broadcast.emit('user_status_changed', {
                userId: socket.userId,
                isOnline: false,
                timestamp: new Date().toISOString()
            });
        });

        // Manejar errores
        socket.on('error', (error) => {
            console.error(`Socket error for user ${socket.userId}:`, error);
        });
    });
};
```

## 💬 Chat WebSocket Events

### **Chat Socket Handler**
```javascript
// sockets/chatSocket.js
export const handleChatEvents = (socket) => {
    // Unirse a un chat específico
    socket.on('join_chat', async ({ chatId }) => {
        try {
            // Verificar acceso al chat
            const hasAccess = await chatService.verifyUserAccess(socket.userId, chatId);
            if (!hasAccess) {
                socket.emit('error', { 
                    type: 'ACCESS_DENIED',
                    message: 'No tienes acceso a este chat' 
                });
                return;
            }

            // Unirse a la sala del chat
            socket.join(`chat_${chatId}`);
            
            // Confirmar unión
            socket.emit('joined_chat', { 
                chatId,
                timestamp: new Date().toISOString()
            });

            // Notificar a otros participantes
            socket.to(`chat_${chatId}`).emit('user_joined_chat', {
                userId: socket.userId,
                chatId,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            socket.emit('error', { 
                type: 'JOIN_CHAT_ERROR',
                message: error.message 
            });
        }
    });

    // Enviar mensaje
    socket.on('send_message', async ({ chatId, content, type = 'text', mediaUrl = null }) => {
        try {
            // Validar contenido
            if (!content || content.trim().length === 0) {
                socket.emit('error', { 
                    type: 'VALIDATION_ERROR',
                    message: 'El contenido del mensaje no puede estar vacío' 
                });
                return;
            }

            // Crear mensaje
            const message = await chatService.sendMessage(socket.userId, chatId, {
                content: content.trim(),
                type,
                mediaUrl
            });

            // Confirmar al remitente
            socket.emit('message_sent', {
                messageId: message.id,
                timestamp: message.created_at
            });

            // Enviar a todos los participantes del chat
            const formattedMessage = await chatService.formatMessageResponse(message);
            io.to(`chat_${chatId}`).emit('new_message', formattedMessage);

        } catch (error) {
            socket.emit('error', { 
                type: 'SEND_MESSAGE_ERROR',
                message: error.message 
            });
        }
    });

    // Indicador de escritura
    socket.on('typing_start', ({ chatId }) => {
        socket.to(`chat_${chatId}`).emit('user_typing', {
            userId: socket.userId,
            chatId,
            isTyping: true,
            timestamp: new Date().toISOString()
        });
    });

    socket.on('typing_stop', ({ chatId }) => {
        socket.to(`chat_${chatId}`).emit('user_typing', {
            userId: socket.userId,
            chatId,
            isTyping: false,
            timestamp: new Date().toISOString()
        });
    });

    // Marcar mensajes como leídos
    socket.on('mark_messages_read', async ({ chatId, messageIds }) => {
        try {
            await chatService.markMessagesAsRead(socket.userId, messageIds);
            
            // Notificar a otros participantes
            socket.to(`chat_${chatId}`).emit('messages_read', {
                chatId,
                messageIds,
                readBy: socket.userId,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            socket.emit('error', { 
                type: 'MARK_READ_ERROR',
                message: error.message 
            });
        }
    });

    // Salir del chat
    socket.on('leave_chat', ({ chatId }) => {
        socket.leave(`chat_${chatId}`);
        
        socket.emit('left_chat', { 
            chatId,
            timestamp: new Date().toISOString()
        });

        // Notificar a otros participantes
        socket.to(`chat_${chatId}`).emit('user_left_chat', {
            userId: socket.userId,
            chatId,
            timestamp: new Date().toISOString()
        });
    });
};
```

## 🔔 Notification WebSocket Events

### **Notification Socket Handler**
```javascript
// sockets/notificationSocket.js
export const handleNotificationEvents = (socket) => {
    // Obtener notificaciones no leídas al conectar
    socket.on('get_unread_notifications', async () => {
        try {
            const notifications = await notificationService.getUserNotifications(
                socket.userId,
                { isRead: false, limit: 50 }
            );
            
            socket.emit('unread_notifications', {
                notifications: notifications.data,
                count: notifications.summary.unreadCount,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            socket.emit('error', { 
                type: 'GET_NOTIFICATIONS_ERROR',
                message: error.message 
            });
        }
    });

    // Marcar notificación como leída
    socket.on('mark_notification_read', async ({ notificationId }) => {
        try {
            await notificationService.markAsRead(socket.userId, [notificationId]);
            
            socket.emit('notification_read', { 
                notificationId,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            socket.emit('error', { 
                type: 'MARK_NOTIFICATION_ERROR',
                message: error.message 
            });
        }
    });

    // Marcar todas las notificaciones como leídas
    socket.on('mark_all_notifications_read', async () => {
        try {
            const unreadNotifications = await Notification.findAll({
                where: { 
                    userId: socket.userId, 
                    isRead: false 
                },
                attributes: ['id']
            });
            
            const notificationIds = unreadNotifications.map(n => n.id);
            
            if (notificationIds.length > 0) {
                await notificationService.markAsRead(socket.userId, notificationIds);
            }
            
            socket.emit('all_notifications_read', { 
                count: notificationIds.length,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            socket.emit('error', { 
                type: 'MARK_ALL_READ_ERROR',
                message: error.message 
            });
        }
    });

    // Suscribirse a notificaciones de un tipo específico
    socket.on('subscribe_notification_type', ({ type }) => {
        socket.join(`notifications_${type}`);
        
        socket.emit('subscribed_to_notifications', { 
            type,
            timestamp: new Date().toISOString()
        });
    });

    // Desuscribirse de notificaciones de un tipo específico
    socket.on('unsubscribe_notification_type', ({ type }) => {
        socket.leave(`notifications_${type}`);
        
        socket.emit('unsubscribed_from_notifications', { 
            type,
            timestamp: new Date().toISOString()
        });
    });
};
```

## 🎯 Event Emitter Integration

### **Global Event Emitter**
```javascript
// utils/eventEmitter.js
import { EventEmitter } from 'events';

class MicroserviceEventEmitter extends EventEmitter {
    constructor() {
        super();
        this.setMaxListeners(100);
    }

    // Eventos de chat
    emitNewMessage(chatId, message) {
        this.emit('new_message', { chatId, message });
    }

    emitMessageRead(chatId, messageIds, userId) {
        this.emit('messages_read', { chatId, messageIds, userId });
    }

    // Eventos de notificaciones
    emitNewNotification(userId, notification) {
        this.emit('new_notification', { userId, notification });
    }

    emitNotificationRead(userId, notificationIds) {
        this.emit('notifications_read', { userId, notificationIds });
    }

    // Eventos de sistema
    emitUserStatusChange(userId, isOnline) {
        this.emit('user_status_changed', { userId, isOnline });
    }

    emitSystemNotification(message, priority = 'normal') {
        this.emit('system_notification', { message, priority });
    }
}

export default new MicroserviceEventEmitter();
```

### **Socket Service Integration**
```javascript
// services/socketService.js
import eventEmitter from '../utils/eventEmitter.js';

class SocketService {
    constructor(io) {
        this.io = io;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Escuchar nuevos mensajes
        eventEmitter.on('new_message', ({ chatId, message }) => {
            this.io.to(`chat_${chatId}`).emit('new_message', message);
        });

        // Escuchar mensajes leídos
        eventEmitter.on('messages_read', ({ chatId, messageIds, userId }) => {
            this.io.to(`chat_${chatId}`).emit('messages_read', {
                chatId,
                messageIds,
                readBy: userId,
                timestamp: new Date().toISOString()
            });
        });

        // Escuchar nuevas notificaciones
        eventEmitter.on('new_notification', ({ userId, notification }) => {
            this.io.to(`user_${userId}`).emit('new_notification', notification);
        });

        // Escuchar notificaciones leídas
        eventEmitter.on('notifications_read', ({ userId, notificationIds }) => {
            this.io.to(`user_${userId}`).emit('notifications_read', {
                notificationIds,
                timestamp: new Date().toISOString()
            });
        });

        // Escuchar cambios de estado de usuario
        eventEmitter.on('user_status_changed', ({ userId, isOnline }) => {
            this.io.emit('user_status_changed', {
                userId,
                isOnline,
                timestamp: new Date().toISOString()
            });
        });

        // Escuchar notificaciones del sistema
        eventEmitter.on('system_notification', ({ message, priority }) => {
            this.io.emit('system_notification', {
                message,
                priority,
                timestamp: new Date().toISOString()
            });
        });
    }

    // Enviar mensaje a usuario específico
    sendToUser(userId, event, data) {
        this.io.to(`user_${userId}`).emit(event, {
            ...data,
            timestamp: new Date().toISOString()
        });
    }

    // Enviar mensaje a chat específico
    sendToChat(chatId, event, data) {
        this.io.to(`chat_${chatId}`).emit(event, {
            ...data,
            timestamp: new Date().toISOString()
        });
    }

    // Broadcast a todos los usuarios conectados
    broadcast(event, data) {
        this.io.emit(event, {
            ...data,
            timestamp: new Date().toISOString()
        });
    }

    // Obtener usuarios conectados
    getConnectedUsers() {
        const connectedUsers = [];
        
        for (const [socketId, socket] of this.io.sockets.sockets) {
            if (socket.userId) {
                connectedUsers.push({
                    socketId,
                    userId: socket.userId,
                    connectedAt: socket.handshake.time
                });
            }
        }
        
        return connectedUsers;
    }

    // Obtener estadísticas de conexiones
    getConnectionStats() {
        const totalConnections = this.io.sockets.sockets.size;
        const authenticatedConnections = this.getConnectedUsers().length;
        
        return {
            total: totalConnections,
            authenticated: authenticatedConnections,
            anonymous: totalConnections - authenticatedConnections
        };
    }
}

export default SocketService;
```

## 🔧 Socket Configuration

### **Advanced Socket.IO Configuration**
```javascript
// config/socket.js
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

export const setupSocketIO = (server) => {
    const io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL || "http://localhost:3000",
            credentials: true,
            methods: ["GET", "POST"]
        },
        transports: ['websocket', 'polling'],
        pingTimeout: 60000,
        pingInterval: 25000,
        upgradeTimeout: 10000,
        maxHttpBufferSize: 1e6, // 1MB
        allowEIO3: true
    });

    // Redis adapter para clustering (opcional)
    if (process.env.REDIS_URL) {
        const pubClient = createClient({ url: process.env.REDIS_URL });
        const subClient = pubClient.duplicate();
        
        Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
            io.adapter(createAdapter(pubClient, subClient));
            console.log('Redis adapter configured for Socket.IO');
        });
    }

    // Middleware de logging
    io.use((socket, next) => {
        console.log(`Socket connection attempt: ${socket.id}`);
        next();
    });

    // Middleware de rate limiting
    io.use((socket, next) => {
        // Implementar rate limiting si es necesario
        next();
    });

    return io;
};
```

## 📊 Monitoring y Metrics

### **Socket Monitoring**
```javascript
// utils/socketMonitor.js
class SocketMonitor {
    constructor(io) {
        this.io = io;
        this.metrics = {
            connections: 0,
            messages: 0,
            errors: 0,
            startTime: Date.now()
        };
        
        this.setupMonitoring();
    }

    setupMonitoring() {
        this.io.on('connection', (socket) => {
            this.metrics.connections++;
            
            socket.on('disconnect', () => {
                this.metrics.connections--;
            });

            socket.onAny((event, ...args) => {
                this.metrics.messages++;
                
                // Log eventos importantes
                if (['send_message', 'new_notification'].includes(event)) {
                    console.log(`Socket event: ${event} from user: ${socket.userId}`);
                }
            });

            socket.on('error', (error) => {
                this.metrics.errors++;
                console.error(`Socket error from user ${socket.userId}:`, error);
            });
        });

        // Reportar métricas cada minuto
        setInterval(() => {
            this.reportMetrics();
        }, 60000);
    }

    reportMetrics() {
        const uptime = Date.now() - this.metrics.startTime;
        
        console.log('Socket.IO Metrics:', {
            connections: this.metrics.connections,
            totalMessages: this.metrics.messages,
            totalErrors: this.metrics.errors,
            uptime: `${Math.floor(uptime / 1000)}s`,
            messagesPerSecond: (this.metrics.messages / (uptime / 1000)).toFixed(2)
        });
    }

    getMetrics() {
        return {
            ...this.metrics,
            uptime: Date.now() - this.metrics.startTime
        };
    }
}

export default SocketMonitor;
```

## 🧪 WebSocket Testing

### **Socket Testing Utilities**
```javascript
// tests/utils/socketTestUtils.js
import { io as Client } from 'socket.io-client';

export class SocketTestClient {
    constructor(serverUrl = 'http://localhost:3001', token = null) {
        this.serverUrl = serverUrl;
        this.token = token;
        this.client = null;
    }

    async connect() {
        return new Promise((resolve, reject) => {
            this.client = Client(this.serverUrl, {
                auth: { token: this.token },
                transports: ['websocket']
            });

            this.client.on('connect', () => {
                resolve(this.client);
            });

            this.client.on('connect_error', (error) => {
                reject(error);
            });
        });
    }

    async disconnect() {
        if (this.client) {
            this.client.disconnect();
            this.client = null;
        }
    }

    emit(event, data) {
        return this.client.emit(event, data);
    }

    on(event, callback) {
        return this.client.on(event, callback);
    }

    waitForEvent(event, timeout = 5000) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error(`Event ${event} not received within ${timeout}ms`));
            }, timeout);

            this.client.once(event, (data) => {
                clearTimeout(timer);
                resolve(data);
            });
        });
    }
}
```

### **Integration Tests**
```javascript
// tests/integration/socket.test.js
import { SocketTestClient } from '../utils/socketTestUtils.js';

describe('Socket.IO Integration', () => {
    let client1, client2;
    const token1 = 'valid-jwt-token-user1';
    const token2 = 'valid-jwt-token-user2';

    beforeEach(async () => {
        client1 = new SocketTestClient('http://localhost:3001', token1);
        client2 = new SocketTestClient('http://localhost:3001', token2);
        
        await client1.connect();
        await client2.connect();
    });

    afterEach(async () => {
        await client1.disconnect();
        await client2.disconnect();
    });

    describe('Chat functionality', () => {
        it('should send and receive messages', async () => {
            const chatId = 'test-chat-id';
            
            // Client 2 se une al chat
            client2.emit('join_chat', { chatId });
            await client2.waitForEvent('joined_chat');

            // Client 1 envía mensaje
            client1.emit('send_message', {
                chatId,
                content: 'Hello from client 1'
            });

            // Client 2 debe recibir el mensaje
            const message = await client2.waitForEvent('new_message');
            
            expect(message.content).toBe('Hello from client 1');
            expect(message.chatId).toBe(chatId);
        });

        it('should handle typing indicators', async () => {
            const chatId = 'test-chat-id';
            
            // Ambos clientes se unen al chat
            client1.emit('join_chat', { chatId });
            client2.emit('join_chat', { chatId });
            
            await Promise.all([
                client1.waitForEvent('joined_chat'),
                client2.waitForEvent('joined_chat')
            ]);

            // Client 1 empieza a escribir
            client1.emit('typing_start', { chatId });

            // Client 2 debe recibir indicador
            const typingEvent = await client2.waitForEvent('user_typing');
            
            expect(typingEvent.isTyping).toBe(true);
            expect(typingEvent.chatId).toBe(chatId);
        });
    });

    describe('Notification functionality', () => {
        it('should receive notifications', async () => {
            // Simular nueva notificación desde el backend
            const notification = {
                type: 'new_comment',
                title: 'Nuevo comentario',
                message: 'Alguien comentó en tu post'
            };

            // El microservicio debería enviar la notificación
            const receivedNotification = await client1.waitForEvent('new_notification');
            
            expect(receivedNotification.type).toBe('new_comment');
            expect(receivedNotification.title).toBe('Nuevo comentario');
        });
    });
});
```

## 📱 Frontend Integration

### **React Socket Hook**
```javascript
// hooks/useSocket.js
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';

export const useSocket = () => {
    const { token } = useAuth();
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const socketRef = useRef(null);

    useEffect(() => {
        if (!token) return;

        // Crear conexión
        const newSocket = io(process.env.NEXT_PUBLIC_MICROSERVICE_URL, {
            auth: { token },
            transports: ['websocket', 'polling']
        });

        // Event listeners
        newSocket.on('connect', () => {
            console.log('Socket connected:', newSocket.id);
            setIsConnected(true);
        });

        newSocket.on('disconnect', (reason) => {
            console.log('Socket disconnected:', reason);
            setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Socket connection error:', error);
            setIsConnected(false);
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        return () => {
            newSocket.close();
            setSocket(null);
            setIsConnected(false);
        };
    }, [token]);

    return { socket, isConnected };
};
```

Este sistema WebSocket proporciona comunicación en tiempo real robusta y escalable para todas las funcionalidades del microservicio APIA Social.