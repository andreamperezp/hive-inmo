# APIA Social - Arquitectura del Microservicio

## 🏗️ Arquitectura General

### **Patrón de Microservicio**
```
┌─────────────────────────────────────────────────────────────┐
│                    APIA Social Platform                     │
├─────────────────────────────────────────────────────────────┤
│                      API Gateway                            │
├─────────────────────────────────────────────────────────────┤
│  Backend Principal          │  Chat & Notification Service  │
│  ┌─────────────────────┐   │  ┌─────────────────────────┐   │
│  │ • Autenticación     │   │  │ • Chat en tiempo real   │   │
│  │ • Posts y contenido │   │  │ • Notificaciones        │   │
│  │ • Usuarios          │   │  │ • WebSockets            │   │
│  │ • Comunidades       │   │  │ • Emails                │   │
│  │ • Contactos         │   │  │ • Preferencias          │   │
│  └─────────────────────┘   │  └─────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  PostgreSQL Main DB         │  PostgreSQL Microservice DB   │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Stack Tecnológico

### **Core Technologies**
- **Node.js 18+** - Runtime de JavaScript
- **Express.js** - Framework web
- **Socket.IO** - WebSockets para tiempo real
- **Sequelize** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos principal

### **Librerías Principales**
```json
{
  "express": "^4.18.2",
  "socket.io": "^4.7.2",
  "sequelize": "^6.32.1",
  "pg": "^8.11.3",
  "jsonwebtoken": "^9.0.2",

  "cors": "^2.8.5",
  "dotenv": "^16.3.1"
}
```

## 📁 Estructura del Proyecto

```
apia-social-chat-and-notification-microservice/
├── src/
│   ├── app/
│   │   ├── config/
│   │   │   ├── cors.js
│   │   │   ├── socket.js

│   │   ├── controllers/
│   │   │   ├── chatController.js
│   │   │   ├── notificationController.js
│   │   │   └── preferenceController.js
│   │   ├── services/
│   │   │   ├── chatService.js
│   │   │   ├── notificationService.js

│   │   │   └── socketService.js
│   │   ├── middlewares/
│   │   │   ├── auth.js
│   │   │   ├── socketAuth.js
│   │   │   └── validation.js
│   │   ├── routes/
│   │   │   ├── chatRoutes.js
│   │   │   ├── notificationRoutes.js
│   │   │   └── index.js
│   │   ├── sockets/
│   │   │   ├── chatSocket.js
│   │   │   ├── notificationSocket.js
│   │   │   └── connectionHandler.js
│   │   ├── validators/
│   │   │   ├── chatValidators.js
│   │   │   └── notificationValidators.js
│   │   └── utils/
│   │       ├── eventEmitter.js
│   │       ├── logger.js
│   │       └── constants.js
│   └── database/
│       ├── config/
│       │   └── config.js
│       ├── models/
│       │   ├── chat.js
│       │   ├── message.js
│       │   ├── notification.js
│       │   └── notificationPreference.js
│       ├── migrations/
│       └── seeders/

├── documentacion/
├── .env
├── .env.example
├── package.json
└── server.js
```

## 🔄 Flujo de Comunicación

### **1. Comunicación HTTP**
```javascript
// Cliente → Microservicio
POST /api/v1/chat/messages
GET /api/v1/notifications
PUT /api/v1/preferences

// Microservicio → Backend Principal
POST http://backend:3000/api/v1/internal/events
GET http://backend:3000/api/v1/internal/users/:id
```

### **2. Comunicación WebSocket**
```javascript
// Cliente conecta
socket.connect('ws://microservice:3001');

// Eventos en tiempo real
socket.emit('join_chat', { chatId });
socket.emit('send_message', { chatId, content });
socket.on('new_message', (message) => {});
socket.on('new_notification', (notification) => {});
```

### **3. Comunicación Inter-Servicios**
```javascript
// Backend Principal → Microservicio
POST /api/v1/internal/notifications
{
  "type": "new_post",
  "userId": "uuid",
  "data": { "postId": "uuid", "authorName": "Juan" }
}

// Microservicio procesa y envía notificación
```

## 🔐 Autenticación y Autorización

### **JWT Token Validation**
```javascript
// middlewares/auth.js
export const authenticateToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Token required' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};
```

### **Socket Authentication**
```javascript
// middlewares/socketAuth.js
export const authenticateSocket = (socket, next) => {
    const token = socket.handshake.auth.token;
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.userId;
        next();
    } catch (error) {
        next(new Error('Authentication error'));
    }
};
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
        allowNull: true // Solo para chats grupales
    },
    participants: {
        type: DataTypes.ARRAY(DataTypes.UUID),
        allowNull: false
    },
    lastMessageAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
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
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM('text', 'image', 'file'),
        defaultValue: 'text'
    },
    readBy: {
        type: DataTypes.ARRAY(DataTypes.UUID),
        defaultValue: []
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
});
```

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
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM(
            'new_message', 'new_post', 'new_comment', 
            'new_reaction', 'contact_request', 'community_invite'
        ),
        allowNull: false
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    data: {
        type: DataTypes.JSONB,
        allowNull: true
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    sentAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
});
```

## 🔄 Event-Driven Architecture

### **Event Emitter Pattern**
```javascript
// utils/eventEmitter.js
import { EventEmitter } from 'events';

class MicroserviceEventEmitter extends EventEmitter {
    constructor() {
        super();
        this.setMaxListeners(100);
    }
    
    // Emitir evento de nuevo mensaje
    emitNewMessage(chatId, message) {
        this.emit('new_message', { chatId, message });
    }
    
    // Emitir evento de nueva notificación
    emitNewNotification(userId, notification) {
        this.emit('new_notification', { userId, notification });
    }
}

export default new MicroserviceEventEmitter();
```

### **Event Handlers**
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
        
        // Escuchar nuevas notificaciones
        eventEmitter.on('new_notification', ({ userId, notification }) => {
            this.io.to(`user_${userId}`).emit('new_notification', notification);
        });
    }
}
```

## 🚀 Escalabilidad y Performance

### **Connection Pooling**
```javascript
// database/connection.js
export const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: 'postgres',
        pool: {
            max: 20,
            min: 5,
            acquire: 30000,
            idle: 10000
        }
    }
);
```

### **Socket.IO Clustering**
```javascript
// config/socket.js
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

export const setupSocketIO = (server) => {
    const io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true
        }
    });
    
    // Redis adapter para clustering
    if (process.env.REDIS_URL) {
        const pubClient = createClient({ url: process.env.REDIS_URL });
        const subClient = pubClient.duplicate();
        io.adapter(createAdapter(pubClient, subClient));
    }
    
    return io;
};
```

## 🔍 Monitoring y Logging

### **Request Logging**
```javascript
// middlewares/logger.js
export const requestLogger = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log({
            method: req.method,
            url: req.url,
            status: res.statusCode,
            duration: `${duration}ms`,
            timestamp: new Date().toISOString()
        });
    });
    
    next();
};
```

### **Socket Connection Monitoring**
```javascript
// sockets/connectionHandler.js
export const handleConnection = (socket) => {
    console.log(`User connected: ${socket.userId}`);
    
    // Unirse a sala personal
    socket.join(`user_${socket.userId}`);
    
    // Manejar desconexión
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.userId}`);
    });
};
```

## 🔧 Configuración de Entorno

### **Variables de Entorno**
```bash
# Servidor
PORT=3001
NODE_ENV=development

# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=apia_microservice
DB_USER=postgres
DB_PASSWORD=password

# JWT
JWT_SECRET=your-secret-key

# Backend principal
BACKEND_URL=http://localhost:3000

# Internal API
INTERNAL_API_KEY=your-internal-api-key
```

## 📈 Métricas y KPIs

### **Métricas de Performance**
- **Latencia de mensajes**: < 100ms
- **Conexiones concurrentes**: 1000+
- **Throughput de notificaciones**: 10,000/min
- **Uptime**: 99.9%

### **Métricas de Negocio**
- **Mensajes enviados por día**
- **Notificaciones entregadas**
- **Usuarios activos en chat**
- **Tasa de apertura de emails**

Esta arquitectura garantiza escalabilidad, mantenibilidad y performance óptima para el sistema de chat y notificaciones de APIA Social.