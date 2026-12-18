# APIA Social - Sistema de Chat Completo

## 💬 Funcionalidades del Chat

### **Tipos de Chat**
- **Chat Privado (1:1)**: Conversaciones entre dos usuarios
- **Chat Grupal**: Conversaciones con múltiples participantes
- **Estados de Conexión**: Online/Offline en tiempo real
- **Historial Persistente**: Mensajes almacenados en base de datos

### **Características Principales**
- ✅ Mensajes en tiempo real vía WebSocket
- ✅ Indicadores de lectura (leído/no leído)
- ✅ Estados de conexión de usuarios
- ✅ Historial completo de conversaciones
- ✅ Notificaciones de mensajes nuevos
- ✅ Búsqueda en historial de mensajes

## 🏗️ Arquitectura del Chat

### **Flujo de Mensajes**
```
Cliente A                    Microservicio                    Cliente B
    │                             │                             │
    │──── send_message ──────────▶│                             │
    │                             │──── Guardar en BD ────────▶│
    │                             │                             │
    │                             │──── new_message ──────────▶│
    │◀──── message_sent ─────────│                             │
    │                             │                             │
```

### **Gestión de Salas**
```javascript
// Estructura de salas en Socket.IO
user_${userId}           // Sala personal del usuario
chat_${chatId}          // Sala específica del chat
online_users            // Sala de usuarios conectados
```

## 📊 Modelos de Datos

### **Chat Model**
```javascript
const Chat = sequelize.define('Chat', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    type: {
        type: DataTypes.ENUM('private', 'group'),
        allowNull: false,
        defaultValue: 'private'
    },
    name: {
        type: DataTypes.STRING,
        allowNull: true, // Solo para chats grupales
        validate: { len: [1, 100] }
    },
    participants: {
        type: DataTypes.ARRAY(DataTypes.UUID),
        allowNull: false,
        validate: {
            minParticipants(value) {
                if (value.length < 2) {
                    throw new Error('Chat must have at least 2 participants');
                }
            }
        }
    },
    createdBy: {
        type: DataTypes.UUID,
        allowNull: false
    },
    lastMessageAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    lastMessage: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'chats',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
```

### **Message Model**
```javascript
const Message = sequelize.define('Message', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    chatId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'chats', key: 'id' }
    },
    senderId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { len: [1, 5000] }
    },
    type: {
        type: DataTypes.ENUM('text', 'image', 'file'),
        defaultValue: 'text'
    },
    mediaUrl: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    readBy: {
        type: DataTypes.ARRAY(DataTypes.UUID),
        defaultValue: []
    },
    isEdited: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    editedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    deletedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'messages',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
```

### **Asociaciones**
```javascript
// Asociaciones entre modelos
Chat.hasMany(Message, { foreignKey: 'chatId', as: 'messages' });
Message.belongsTo(Chat, { foreignKey: 'chatId', as: 'chat' });
```

## 🔌 WebSocket Events

### **Eventos del Cliente**
```javascript
// Conectar a chat específico
socket.emit('join_chat', { chatId: 'uuid' });

// Enviar mensaje
socket.emit('send_message', {
    chatId: 'uuid',
    content: 'Hola, ¿cómo estás?',
    type: 'text'
});

// Marcar mensajes como leídos
socket.emit('mark_as_read', {
    chatId: 'uuid',
    messageIds: ['uuid1', 'uuid2']
});

// Indicar que está escribiendo
socket.emit('typing_start', { chatId: 'uuid' });
socket.emit('typing_stop', { chatId: 'uuid' });

// Salir del chat
socket.emit('leave_chat', { chatId: 'uuid' });
```

### **Eventos del Servidor**
```javascript
// Nuevo mensaje recibido
socket.on('new_message', (message) => {
    console.log('Nuevo mensaje:', message);
});

// Mensaje enviado confirmado
socket.on('message_sent', (message) => {
    console.log('Mensaje enviado:', message);
});

// Usuario escribiendo
socket.on('user_typing', ({ userId, chatId, isTyping }) => {
    console.log(`Usuario ${userId} está escribiendo: ${isTyping}`);
});

// Mensajes marcados como leídos
socket.on('messages_read', ({ chatId, messageIds, readBy }) => {
    console.log('Mensajes leídos:', messageIds);
});

// Estado de conexión de usuarios
socket.on('user_status_changed', ({ userId, isOnline }) => {
    console.log(`Usuario ${userId} está ${isOnline ? 'online' : 'offline'}`);
});
```

## 🎯 Endpoints HTTP

### **Chat Management**
```javascript
// GET /api/v1/chats - Listar chats del usuario
GET /api/v1/chats?page=1&limit=20

Response:
{
    "data": [
        {
            "id": "uuid",
            "type": "private",
            "name": null,
            "participants": ["uuid1", "uuid2"],
            "lastMessage": "Hola, ¿cómo estás?",
            "lastMessageAt": "2025-01-15T10:30:00Z",
            "unreadCount": 3,
            "otherParticipant": {
                "id": "uuid2",
                "firstName": "Juan",
                "lastName": "Pérez",
                "avatarUrl": "https://..."
            }
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 5,
        "pages": 1
    }
}

// POST /api/v1/chats - Crear nuevo chat
POST /api/v1/chats
{
    "type": "private",
    "participants": ["uuid1", "uuid2"]
}

// POST /api/v1/chats - Crear chat grupal
POST /api/v1/chats
{
    "type": "group",
    "name": "Equipo de Desarrollo",
    "participants": ["uuid1", "uuid2", "uuid3"]
}

// GET /api/v1/chats/:id - Obtener chat específico
GET /api/v1/chats/uuid

// PUT /api/v1/chats/:id - Actualizar chat (solo grupales)
PUT /api/v1/chats/uuid
{
    "name": "Nuevo nombre del grupo"
}

// DELETE /api/v1/chats/:id - Eliminar/salir del chat
DELETE /api/v1/chats/uuid
```

### **Message Management**
```javascript
// GET /api/v1/chats/:id/messages - Obtener mensajes del chat
GET /api/v1/chats/uuid/messages?page=1&limit=50

Response:
{
    "data": [
        {
            "id": "uuid",
            "chatId": "uuid",
            "senderId": "uuid",
            "content": "Hola, ¿cómo estás?",
            "type": "text",
            "mediaUrl": null,
            "readBy": ["uuid1"],
            "isEdited": false,
            "created_at": "2025-01-15T10:30:00Z",
            "sender": {
                "id": "uuid",
                "firstName": "Juan",
                "lastName": "Pérez",
                "avatarUrl": "https://..."
            }
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 50,
        "total": 150,
        "pages": 3
    }
}

// POST /api/v1/chats/:id/messages - Enviar mensaje
POST /api/v1/chats/uuid/messages
{
    "content": "Hola, ¿cómo estás?",
    "type": "text"
}

// PUT /api/v1/messages/:id - Editar mensaje
PUT /api/v1/messages/uuid
{
    "content": "Mensaje editado"
}

// DELETE /api/v1/messages/:id - Eliminar mensaje
DELETE /api/v1/messages/uuid

// PATCH /api/v1/messages/mark-read - Marcar mensajes como leídos
PATCH /api/v1/messages/mark-read
{
    "messageIds": ["uuid1", "uuid2", "uuid3"]
}
```

## 🔧 Implementación del Chat Service

### **Chat Service**
```javascript
// services/chatService.js
import { Chat, Message } from '../database/models/index.js';
import eventEmitter from '../utils/eventEmitter.js';

class ChatService {
    /**
     * Crear nuevo chat
     */
    async createChat(userId, { type, participants, name = null }) {
        // Validar participantes
        if (!participants.includes(userId)) {
            participants.push(userId);
        }

        if (type === 'private' && participants.length !== 2) {
            throw new Error('Private chat must have exactly 2 participants');
        }

        // Verificar si ya existe chat privado entre estos usuarios
        if (type === 'private') {
            const existingChat = await Chat.findOne({
                where: {
                    type: 'private',
                    participants: participants.sort(),
                    isActive: true
                }
            });

            if (existingChat) {
                return existingChat;
            }
        }

        const chat = await Chat.create({
            type,
            name,
            participants,
            createdBy: userId
        });

        return chat;
    }

    /**
     * Obtener chats del usuario
     */
    async getUserChats(userId, page = 1, limit = 20) {
        const offset = (page - 1) * limit;

        const { count, rows } = await Chat.findAndCountAll({
            where: {
                participants: { [Op.contains]: [userId] },
                isActive: true
            },
            include: [{
                model: Message,
                as: 'messages',
                limit: 1,
                order: [['created_at', 'DESC']],
                required: false
            }],
            order: [['lastMessageAt', 'DESC']],
            limit,
            offset
        });

        // Formatear respuesta con información adicional
        const formattedChats = await Promise.all(
            rows.map(chat => this.formatChatResponse(chat, userId))
        );

        return {
            data: formattedChats,
            pagination: {
                page,
                limit,
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Enviar mensaje
     */
    async sendMessage(userId, chatId, { content, type = 'text', mediaUrl = null }) {
        // Verificar que el usuario pertenece al chat
        const chat = await Chat.findOne({
            where: {
                id: chatId,
                participants: { [Op.contains]: [userId] },
                isActive: true
            }
        });

        if (!chat) {
            throw new Error('Chat not found or access denied');
        }

        // Crear mensaje
        const message = await Message.create({
            chatId,
            senderId: userId,
            content,
            type,
            mediaUrl,
            readBy: [userId] // El remitente ya lo ha "leído"
        });

        // Actualizar último mensaje del chat
        await chat.update({
            lastMessage: content,
            lastMessageAt: new Date()
        });

        // Emitir evento para WebSocket
        eventEmitter.emit('new_message', {
            chatId,
            message: await this.formatMessageResponse(message)
        });

        return message;
    }

    /**
     * Marcar mensajes como leídos
     */
    async markMessagesAsRead(userId, messageIds) {
        const messages = await Message.findAll({
            where: {
                id: messageIds,
                readBy: { [Op.not]: { [Op.contains]: [userId] } }
            }
        });

        for (const message of messages) {
            await message.update({
                readBy: [...message.readBy, userId]
            });
        }

        // Emitir evento de mensajes leídos
        eventEmitter.emit('messages_read', {
            messageIds,
            readBy: userId
        });

        return { success: true, readCount: messages.length };
    }

    /**
     * Formatear respuesta de chat
     */
    async formatChatResponse(chat, currentUserId) {
        const plainChat = chat.get({ plain: true });
        
        // Obtener información del otro participante (para chats privados)
        let otherParticipant = null;
        if (plainChat.type === 'private') {
            const otherUserId = plainChat.participants.find(id => id !== currentUserId);
            // Aquí harías una llamada al backend principal para obtener datos del usuario
            otherParticipant = await this.getUserInfo(otherUserId);
        }

        // Contar mensajes no leídos
        const unreadCount = await Message.count({
            where: {
                chatId: plainChat.id,
                readBy: { [Op.not]: { [Op.contains]: [currentUserId] } },
                senderId: { [Op.ne]: currentUserId }
            }
        });

        return {
            id: plainChat.id,
            type: plainChat.type,
            name: plainChat.name,
            participants: plainChat.participants,
            lastMessage: plainChat.lastMessage,
            lastMessageAt: plainChat.lastMessageAt,
            unreadCount,
            otherParticipant,
            created_at: plainChat.created_at
        };
    }

    /**
     * Formatear respuesta de mensaje
     */
    async formatMessageResponse(message) {
        const plainMessage = message.get({ plain: true });
        const sender = await this.getUserInfo(plainMessage.senderId);

        return {
            id: plainMessage.id,
            chatId: plainMessage.chatId,
            senderId: plainMessage.senderId,
            content: plainMessage.content,
            type: plainMessage.type,
            mediaUrl: plainMessage.mediaUrl,
            readBy: plainMessage.readBy,
            isEdited: plainMessage.isEdited,
            created_at: plainMessage.created_at,
            sender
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
                firstName: 'Usuario',
                lastName: 'Desconocido',
                avatarUrl: null
            };
        }
    }
}

export default new ChatService();
```

## 🔌 Socket Implementation

### **Chat Socket Handler**
```javascript
// sockets/chatSocket.js
import chatService from '../services/chatService.js';
import eventEmitter from '../utils/eventEmitter.js';

export const handleChatEvents = (socket) => {
    // Unirse a un chat
    socket.on('join_chat', async ({ chatId }) => {
        try {
            // Verificar acceso al chat
            const hasAccess = await chatService.verifyUserAccess(socket.userId, chatId);
            if (!hasAccess) {
                socket.emit('error', { message: 'Access denied to chat' });
                return;
            }

            socket.join(`chat_${chatId}`);
            socket.emit('joined_chat', { chatId });
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Enviar mensaje
    socket.on('send_message', async ({ chatId, content, type = 'text' }) => {
        try {
            const message = await chatService.sendMessage(socket.userId, chatId, {
                content,
                type
            });

            // Confirmar al remitente
            socket.emit('message_sent', message);

            // El evento se emite automáticamente desde el service
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Marcar como leído
    socket.on('mark_as_read', async ({ chatId, messageIds }) => {
        try {
            await chatService.markMessagesAsRead(socket.userId, messageIds);
            
            // Notificar a otros participantes
            socket.to(`chat_${chatId}`).emit('messages_read', {
                chatId,
                messageIds,
                readBy: socket.userId
            });
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Indicador de escritura
    socket.on('typing_start', ({ chatId }) => {
        socket.to(`chat_${chatId}`).emit('user_typing', {
            userId: socket.userId,
            chatId,
            isTyping: true
        });
    });

    socket.on('typing_stop', ({ chatId }) => {
        socket.to(`chat_${chatId}`).emit('user_typing', {
            userId: socket.userId,
            chatId,
            isTyping: false
        });
    });

    // Salir del chat
    socket.on('leave_chat', ({ chatId }) => {
        socket.leave(`chat_${chatId}`);
        socket.emit('left_chat', { chatId });
    });
};
```

## 🧪 Testing del Chat

### **Unit Tests**
```javascript
// tests/unit/chatService.test.js
import chatService from '../../src/app/services/chatService.js';

describe('ChatService', () => {
    describe('createChat', () => {
        it('should create private chat between two users', async () => {
            const userId = 'user1';
            const chatData = {
                type: 'private',
                participants: ['user1', 'user2']
            };

            const chat = await chatService.createChat(userId, chatData);

            expect(chat.type).toBe('private');
            expect(chat.participants).toHaveLength(2);
            expect(chat.participants).toContain('user1');
            expect(chat.participants).toContain('user2');
        });

        it('should not create duplicate private chat', async () => {
            const userId = 'user1';
            const chatData = {
                type: 'private',
                participants: ['user1', 'user2']
            };

            const chat1 = await chatService.createChat(userId, chatData);
            const chat2 = await chatService.createChat(userId, chatData);

            expect(chat1.id).toBe(chat2.id);
        });
    });

    describe('sendMessage', () => {
        it('should send message to existing chat', async () => {
            const userId = 'user1';
            const chatId = 'existing-chat-id';
            const messageData = {
                content: 'Hello world',
                type: 'text'
            };

            const message = await chatService.sendMessage(userId, chatId, messageData);

            expect(message.content).toBe('Hello world');
            expect(message.senderId).toBe(userId);
            expect(message.chatId).toBe(chatId);
        });
    });
});
```

### **Integration Tests**
```javascript
// tests/integration/chat.test.js
import request from 'supertest';
import app from '../../src/app/index.js';

describe('Chat API', () => {
    let authToken;

    beforeEach(async () => {
        // Setup auth token
        authToken = 'valid-jwt-token';
    });

    describe('GET /api/v1/chats', () => {
        it('should return user chats', async () => {
            const response = await request(app)
                .get('/api/v1/chats')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(response.body).toHaveProperty('pagination');
            expect(Array.isArray(response.body.data)).toBe(true);
        });
    });

    describe('POST /api/v1/chats', () => {
        it('should create new private chat', async () => {
            const chatData = {
                type: 'private',
                participants: ['user1', 'user2']
            };

            const response = await request(app)
                .post('/api/v1/chats')
                .set('Authorization', `Bearer ${authToken}`)
                .send(chatData)
                .expect(201);

            expect(response.body.type).toBe('private');
            expect(response.body.participants).toHaveLength(2);
        });
    });
});
```

## 📱 Frontend Integration

### **Chat Hook (React)**
```javascript
// hooks/useChat.js
import { useState, useEffect } from 'react';
import { useSocket } from './useSocket';

export const useChat = (chatId) => {
    const [messages, setMessages] = useState([]);
    const [isTyping, setIsTyping] = useState(false);
    const socket = useSocket();

    useEffect(() => {
        if (!socket || !chatId) return;

        // Unirse al chat
        socket.emit('join_chat', { chatId });

        // Escuchar nuevos mensajes
        socket.on('new_message', (message) => {
            setMessages(prev => [...prev, message]);
        });

        // Escuchar indicador de escritura
        socket.on('user_typing', ({ isTyping }) => {
            setIsTyping(isTyping);
        });

        return () => {
            socket.off('new_message');
            socket.off('user_typing');
            socket.emit('leave_chat', { chatId });
        };
    }, [socket, chatId]);

    const sendMessage = (content) => {
        if (!socket) return;
        
        socket.emit('send_message', {
            chatId,
            content,
            type: 'text'
        });
    };

    const markAsRead = (messageIds) => {
        if (!socket) return;
        
        socket.emit('mark_as_read', {
            chatId,
            messageIds
        });
    };

    return {
        messages,
        isTyping,
        sendMessage,
        markAsRead
    };
};
```

Este sistema de chat proporciona una experiencia completa de mensajería en tiempo real con todas las funcionalidades modernas esperadas en una plataforma social.