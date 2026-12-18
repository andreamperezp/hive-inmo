# APIA Social - Chat & Notification Microservice

**Microservicio de chat en tiempo real y notificaciones** usando Socket.IO y WebSockets para la plataforma APIA Social.

## 🚀 Inicio Rápido

### Instalación

```bash
# Clonar repositorio
cd apia-social-chat-and-notification-microservice

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones

# Configurar base de datos
npm run migrate
npm run seeders

# Iniciar servidor
npm run dev
```

### Scripts Disponibles

```bash
# Desarrollo
npm run dev                    # Servidor con nodemon
npm start                      # Servidor producción

# Base de datos
npm run migrate               # Ejecutar migraciones
npm run migrate:rollback      # Deshacer última migración
npm run migrate:rollback:all  # Deshacer todas las migraciones
npm run seeders               # Ejecutar seeders
npm run seeders:rollback      # Deshacer último seeder
npm run seeders:rollback:all  # Deshacer todos los seeders
```

## 🏗️ Arquitectura

### Stack Tecnológico

- **Node.js 18+** - Runtime de JavaScript
- **Express.js** - Framework web
- **Socket.IO** - WebSockets para tiempo real
- **Sequelize** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos del microservicio
- **JWT** - Autenticación compartida con backend principal

### Patrón de Microservicio

```
┌─────────────────────────────────────────────────────────────┐
│                    APIA Social Platform                     │
├─────────────────────────────────────────────────────────────┤
│  Frontend (Next.js)  │  Dashboard (React)  │  Mobile App   │
├─────────────────────────────────────────────────────────────┤
│                    API Gateway / Load Balancer              │
├─────────────────────────────────────────────────────────────┤
│  Backend Principal   │  Chat & Notification Microservice   │
│  (Express.js)        │  (Express.js + Socket.IO)           │
├─────────────────────────────────────────────────────────────┤
│  PostgreSQL Main DB  │  PostgreSQL Microservice DB         │
└─────────────────────────────────────────────────────────────┘
```

### Estructura del Proyecto

```
src/
├── app/
│   ├── config/
│   │   ├── cors.js                    # Configuración CORS
│   │   └── socket.js                  # Configuración Socket.IO
│   ├── controllers/
│   │   ├── chatController.js          # Gestión de chats
│   │   ├── notificationController.js  # Gestión de notificaciones
│   │   └── preferenceController.js    # Preferencias de usuario
│   ├── services/
│   │   ├── chatService.js             # Lógica de chat
│   │   ├── notificationService.js     # Lógica de notificaciones
│   │   ├── emailService.js            # Envío de emails
│   │   └── socketService.js           # Gestión de WebSockets
│   ├── middlewares/
│   │   ├── auth.js                    # Autenticación JWT
│   │   ├── socketAuth.js              # Autenticación WebSocket
│   │   └── validation.js              # Validaciones
│   ├── routes/
│   │   ├── chatRoutes.js              # Rutas de chat
│   │   ├── notificationRoutes.js      # Rutas de notificaciones
│   │   └── index.js                   # Router principal
│   ├── sockets/
│   │   ├── chatSocket.js              # Eventos de chat
│   │   ├── notificationSocket.js      # Eventos de notificaciones
│   │   └── connectionHandler.js       # Manejo de conexiones
│   ├── validators/
│   │   ├── chatValidators.js          # Validaciones de chat
│   │   └── notificationValidators.js  # Validaciones de notificaciones
│   └── utils/
│       ├── eventEmitter.js            # Event emitter interno
│       ├── logger.js                  # Sistema de logging
│       └── constants.js               # Constantes del sistema
└── database/
    ├── config/
    │   └── config.js                  # Configuración de BD
    ├── models/
    │   ├── chat.js                    # Modelo de chats
    │   ├── message.js                 # Modelo de mensajes
    │   ├── notification.js            # Modelo de notificaciones
    │   └── notificationPreference.js  # Preferencias de notificación
    ├── migrations/                    # Migraciones de BD
    └── seeders/                       # Seeders de datos
```

## 🎯 Funcionalidades

### 💬 Sistema de Chat

- **Chat privado 1:1** - Mensajes entre usuarios
- **Chat grupal** - Conversaciones grupales
- **Estados de conexión** - Online/offline en tiempo real
- **Historial de mensajes** - Persistencia de conversaciones
- **Indicadores de lectura** - Mensajes leídos/no leídos
- **Tipos de mensaje** - Texto, imágenes, archivos

### 🔔 Sistema de Notificaciones

- **Notificaciones en tiempo real** - Vía WebSocket
- **Tipos de notificación**:
  - `new_message` - Nuevo mensaje de chat
  - `new_post` - Nueva publicación
  - `new_comment` - Nuevo comentario
  - `new_reaction` - Nueva reacción
  - `new_share` - Nuevo compartido
  - `contact_request` - Solicitud de contacto
  - `contact_accepted` - Contacto aceptado
  - `community_invite` - Invitación a comunidad
  - `community_new_post` - Nuevo post en comunidad
  - `system_update` - Actualización del sistema
  - `security_alert` - Alerta de seguridad

### ⚙️ Preferencias de Usuario

- **Configuración personalizable** por tipo de notificación
- **Canales de entrega**:
  - WebSocket (tiempo real)
  - Email (delegado al backend principal)
  - Push (delegado al backend principal)
- **Horarios de silencio**
- **Filtros por importancia**

### 🔄 Integración con Backend Principal

- **Recepción de eventos** del backend principal
- **Procesamiento de notificaciones** en tiempo real
- **Sincronización de datos** de usuarios
- **Delegación de emails** al sistema principal

## 🚀 API Endpoints

### 💬 Chat

```
GET    /api/v1/chats                   # Listar chats del usuario 🔒
POST   /api/v1/chats                   # Crear nuevo chat 🔒
GET    /api/v1/chats/:id               # Obtener chat específico 🔒
GET    /api/v1/chats/:id/messages      # Mensajes del chat 🔒
POST   /api/v1/chats/:id/messages      # Enviar mensaje 🔒
PUT    /api/v1/messages/:id            # Editar mensaje 🔒
DELETE /api/v1/messages/:id            # Eliminar mensaje 🔒
POST   /api/v1/messages/:id/read       # Marcar como leído 🔒
```

### 🔔 Notificaciones

```
GET    /api/v1/notifications           # Listar notificaciones 🔒
POST   /api/v1/notifications           # Crear notificación (interno)
PUT    /api/v1/notifications/:id/read  # Marcar como leída 🔒
DELETE /api/v1/notifications/:id       # Eliminar notificación 🔒
POST   /api/v1/notifications/mark-all-read # Marcar todas como leídas 🔒
```

### ⚙️ Preferencias

```
GET    /api/v1/preferences             # Obtener preferencias 🔒
PUT    /api/v1/preferences             # Actualizar preferencias 🔒
POST   /api/v1/preferences/reset       # Resetear a valores por defecto 🔒
```

### 🔄 Endpoints Internos

```
POST   /api/v1/internal/notifications  # Crear notificación (backend principal)
POST   /api/v1/internal/events         # Procesar evento (backend principal)
GET    /api/v1/health                  # Health check
```

## 🔌 WebSocket Events

### Conexión y Autenticación

```javascript
// Conectar con autenticación
const socket = io('ws://localhost:3001', {
  auth: {
    token: 'jwt-token-here'
  }
});

// Eventos de conexión
socket.on('connect', () => {
  console.log('Conectado al microservicio');
});

socket.on('authenticated', (data) => {
  console.log('Autenticado:', data.userId);
});
```

### Eventos de Chat

```javascript
// Unirse a un chat
socket.emit('join_chat', { chatId: 'uuid' });

// Enviar mensaje
socket.emit('send_message', {
  chatId: 'uuid',
  content: 'Hola mundo',
  type: 'text'
});

// Recibir mensajes
socket.on('new_message', (message) => {
  console.log('Nuevo mensaje:', message);
});

// Estados de conexión
socket.on('user_online', ({ userId }) => {
  console.log(`Usuario ${userId} está online`);
});

socket.on('user_offline', ({ userId }) => {
  console.log(`Usuario ${userId} está offline`);
});
```

### Eventos de Notificaciones

```javascript
// Recibir notificaciones
socket.on('new_notification', (notification) => {
  console.log('Nueva notificación:', notification);
});

// Marcar notificación como leída
socket.emit('mark_notification_read', { notificationId: 'uuid' });

// Recibir confirmación
socket.on('notification_read', ({ notificationId }) => {
  console.log(`Notificación ${notificationId} marcada como leída`);
});
```

## 📊 Base de Datos

### Modelos Principales

#### **Chats**
- `id` (UUID) - Identificador único
- `type` - `private` | `group`
- `name` - Nombre del chat (solo grupos)
- `participants` - Array de UUIDs de participantes
- `lastMessageAt` - Timestamp del último mensaje
- `isActive` - Estado del chat

#### **Messages**
- `id` (UUID) - Identificador único
- `chatId` (FK) - Chat al que pertenece
- `senderId` (UUID) - Usuario que envió el mensaje
- `content` - Contenido del mensaje
- `type` - `text` | `image` | `file`
- `readBy` - Array de UUIDs que leyeron el mensaje
- `isDeleted` - Soft delete

#### **Notifications**
- `id` (UUID) - Identificador único
- `userId` (UUID) - Usuario destinatario
- `type` - Tipo de notificación
- `title` - Título de la notificación
- `message` - Mensaje de la notificación
- `data` - Datos adicionales (JSON)
- `isRead` - Estado de lectura
- `sentAt` - Timestamp de envío

#### **NotificationPreferences**
- `id` (UUID) - Identificador único
- `userId` (UUID) - Usuario propietario
- `type` - Tipo de notificación
- `websocket` - Habilitar WebSocket
- `email` - Habilitar email
- `push` - Habilitar push
- `isActive` - Estado de la preferencia

## 🔧 Configuración

### Variables de Entorno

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

# JWT (compartido con backend principal)
JWT_SECRET=your-secret-key

# Backend principal
BACKEND_URL=http://localhost:3000
INTERNAL_API_KEY=your-internal-api-key

# SendGrid (para emails)
SENDGRID_API_KEY=your-sendgrid-key
FROM_EMAIL=noreply@apia.com

# CORS
FRONTEND_URL=http://localhost:3000
DASHBOARD_URL=http://localhost:3002

# Redis (opcional, para clustering)
REDIS_URL=redis://localhost:6379
```

### Integración con Backend Principal

El microservicio se integra con el backend principal mediante:

1. **JWT compartido** - Misma clave secreta para validación
2. **API interna** - Endpoints para recibir eventos
3. **Base de datos separada** - Independiente pero sincronizada
4. **Delegación de emails** - El backend principal maneja SendGrid

## 🌐 Puertos y URLs

- **Desarrollo**: `http://localhost:3001`
- **WebSocket**: `ws://localhost:3001`
- **Producción**: Configurar según entorno

## 📚 Documentación Completa

Ver [documentación completa](./documentacion/README.md) que incluye:

- 🏗️ **Arquitectura del microservicio** detallada
- 💬 **Sistema de chat completo** con WebSockets
- 🔔 **Sistema de notificaciones** en tiempo real
- 🔄 **Integración con backend principal**
- 📊 **Modelos de base de datos** específicos
- 🔌 **Eventos WebSocket** completos
- 🔧 **Configuración y deployment**
- 🐛 **Debug y troubleshooting**

## 🚀 Estado del Proyecto

### ✅ Funcionalidades Implementadas
- 💬 **Sistema de chat completo** (privado y grupal)
- 🔔 **Notificaciones en tiempo real** (10+ tipos)
- ⚙️ **Preferencias personalizables** por usuario
- 🔌 **WebSocket con Socket.IO** para tiempo real
- 🔐 **Autenticación JWT** compartida
- 📊 **Base de datos PostgreSQL** independiente
- 🔄 **Integración con backend principal**
- 📧 **Delegación de emails** al sistema principal
- 🛡️ **Middleware de seguridad** y validaciones
- 📈 **Logging y monitoreo** de conexiones

---

## 📞 Soporte

Para dudas técnicas o contribuciones:
- 📧 **Email**: dev@apia.com
- 📱 **Slack**: #apia-microservice
- 🐛 **Issues**: GitHub Issues
- 📖 **Documentación**: [./documentacion/](./documentacion/)

---

*Documentación actualizada: Enero 2025*  
*Versión del Sistema: 1.0.0*  
*Estado: ✅ Producción Ready - Chat y Notificaciones en Tiempo Real*