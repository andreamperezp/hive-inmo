# APIA Social - API Endpoints del Microservicio

## 🎯 Estructura de Endpoints

### **Base URL**
```
http://localhost:3001/api/v1
```

### **Autenticación**
Todos los endpoints requieren autenticación JWT:
```javascript
Headers: {
    "Authorization": "Bearer <jwt_token>",
    "Content-Type": "application/json"
}
```

## 💬 Chat Endpoints

### **GET /api/v1/chats**
Obtener lista de chats del usuario autenticado.

**Query Parameters:**
- `page` (optional): Número de página (default: 1)
- `limit` (optional): Elementos por página (default: 20, max: 100)
- `type` (optional): Tipo de chat ('private' | 'group')

**Response 200:**
```json
{
    "data": [
        {
            "id": "550e8400-e29b-41d4-a716-446655440001",
            "type": "private",
            "name": null,
            "participants": ["user1-uuid", "user2-uuid"],
            "lastMessage": "Hola, ¿cómo estás?",
            "lastMessageAt": "2025-01-15T10:30:00Z",
            "unreadCount": 3,
            "otherParticipant": {
                "id": "user2-uuid",
                "firstName": "Juan",
                "lastName": "Pérez",
                "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg"
            },
            "created_at": "2025-01-10T08:00:00Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 5,
        "pages": 1
    }
}
```

### **POST /api/v1/chats**
Crear nuevo chat.

**Request Body:**
```json
{
    "type": "private",
    "participants": ["user1-uuid", "user2-uuid"]
}
```

**Request Body (Chat Grupal):**
```json
{
    "type": "group",
    "name": "Equipo de Desarrollo",
    "participants": ["user1-uuid", "user2-uuid", "user3-uuid"]
}
```

**Response 201:**
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "type": "private",
    "name": null,
    "participants": ["user1-uuid", "user2-uuid"],
    "createdBy": "user1-uuid",
    "lastMessage": null,
    "lastMessageAt": null,
    "created_at": "2025-01-15T10:30:00Z"
}
```

**Errors:**
- `400`: Datos inválidos
- `409`: Chat privado ya existe entre estos usuarios

### **GET /api/v1/chats/:id**
Obtener información específica de un chat.

**Response 200:**
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "type": "private",
    "name": null,
    "participants": ["user1-uuid", "user2-uuid"],
    "createdBy": "user1-uuid",
    "lastMessage": "Hola, ¿cómo estás?",
    "lastMessageAt": "2025-01-15T10:30:00Z",
    "otherParticipant": {
        "id": "user2-uuid",
        "firstName": "Juan",
        "lastName": "Pérez",
        "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg"
    },
    "created_at": "2025-01-10T08:00:00Z"
}
```

### **PUT /api/v1/chats/:id**
Actualizar chat (solo chats grupales).

**Request Body:**
```json
{
    "name": "Nuevo nombre del grupo"
}
```

**Response 200:**
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Nuevo nombre del grupo",
    "updated_at": "2025-01-15T10:30:00Z"
}
```

### **DELETE /api/v1/chats/:id**
Eliminar/salir del chat.

**Response 200:**
```json
{
    "message": "Chat eliminado exitosamente"
}
```

## 📨 Message Endpoints

### **GET /api/v1/chats/:id/messages**
Obtener mensajes de un chat específico.

**Query Parameters:**
- `page` (optional): Número de página (default: 1)
- `limit` (optional): Elementos por página (default: 50, max: 100)
- `before` (optional): Obtener mensajes antes de esta fecha (ISO string)

**Response 200:**
```json
{
    "data": [
        {
            "id": "message-uuid",
            "chatId": "chat-uuid",
            "senderId": "user-uuid",
            "content": "Hola, ¿cómo estás?",
            "type": "text",
            "mediaUrl": null,
            "readBy": ["user1-uuid"],
            "isEdited": false,
            "editedAt": null,
            "created_at": "2025-01-15T10:30:00Z",
            "sender": {
                "id": "user-uuid",
                "firstName": "Juan",
                "lastName": "Pérez",
                "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg"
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
```

### **POST /api/v1/chats/:id/messages**
Enviar mensaje a un chat.

**Request Body:**
```json
{
    "content": "Hola, ¿cómo estás?",
    "type": "text"
}
```

**Request Body (Con Media):**
```json
{
    "content": "Mira esta imagen",
    "type": "image",
    "mediaUrl": "https://bucket.s3.amazonaws.com/image.jpg"
}
```

**Response 201:**
```json
{
    "id": "message-uuid",
    "chatId": "chat-uuid",
    "senderId": "user-uuid",
    "content": "Hola, ¿cómo estás?",
    "type": "text",
    "mediaUrl": null,
    "readBy": ["user-uuid"],
    "isEdited": false,
    "created_at": "2025-01-15T10:30:00Z"
}
```

### **PUT /api/v1/messages/:id**
Editar mensaje (solo el remitente).

**Request Body:**
```json
{
    "content": "Mensaje editado"
}
```

**Response 200:**
```json
{
    "id": "message-uuid",
    "content": "Mensaje editado",
    "isEdited": true,
    "editedAt": "2025-01-15T10:35:00Z"
}
```

### **DELETE /api/v1/messages/:id**
Eliminar mensaje (solo el remitente).

**Response 200:**
```json
{
    "message": "Mensaje eliminado exitosamente"
}
```

### **PATCH /api/v1/messages/mark-read**
Marcar mensajes como leídos.

**Request Body:**
```json
{
    "messageIds": ["message1-uuid", "message2-uuid", "message3-uuid"]
}
```

**Response 200:**
```json
{
    "success": true,
    "readCount": 3
}
```

## 🔔 Notification Endpoints

### **GET /api/v1/notifications**
Obtener notificaciones del usuario.

**Query Parameters:**
- `page` (optional): Número de página (default: 1)
- `limit` (optional): Elementos por página (default: 20, max: 100)
- `type` (optional): Filtrar por tipo de notificación
- `isRead` (optional): Filtrar por estado de lectura (true/false)
- `priority` (optional): Filtrar por prioridad ('low', 'normal', 'high', 'urgent')

**Response 200:**
```json
{
    "data": [
        {
            "id": "notification-uuid",
            "type": "new_comment",
            "title": "Nuevo comentario en tu post",
            "message": "Juan Pérez comentó en tu post: 'Excelente contenido!'",
            "data": {
                "postId": "post-uuid",
                "commentId": "comment-uuid",
                "authorId": "user-uuid",
                "authorName": "Juan Pérez",
                "authorAvatar": "https://bucket.s3.amazonaws.com/avatar.jpg"
            },
            "isRead": false,
            "readAt": null,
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
        "totalCount": 45,
        "byType": {
            "new_comment": 5,
            "new_reaction": 3,
            "contact_request": 2,
            "new_message": 2
        }
    }
}
```

### **GET /api/v1/notifications/unread-count**
Obtener contador de notificaciones no leídas.

**Response 200:**
```json
{
    "count": 12,
    "byType": {
        "new_comment": 5,
        "new_reaction": 3,
        "contact_request": 2,
        "new_message": 2
    },
    "byPriority": {
        "urgent": 1,
        "high": 2,
        "normal": 8,
        "low": 1
    }
}
```

### **PATCH /api/v1/notifications/:id/read**
Marcar notificación específica como leída.

**Response 200:**
```json
{
    "id": "notification-uuid",
    "isRead": true,
    "readAt": "2025-01-15T10:35:00Z"
}
```

### **PATCH /api/v1/notifications/mark-all-read**
Marcar todas las notificaciones como leídas.

**Response 200:**
```json
{
    "message": "Todas las notificaciones marcadas como leídas",
    "count": 12
}
```

### **PATCH /api/v1/notifications/bulk-read**
Marcar múltiples notificaciones como leídas.

**Request Body:**
```json
{
    "notificationIds": ["notif1-uuid", "notif2-uuid", "notif3-uuid"]
}
```

**Response 200:**
```json
{
    "success": true,
    "readCount": 3
}
```

### **DELETE /api/v1/notifications/:id**
Eliminar notificación específica.

**Response 200:**
```json
{
    "message": "Notificación eliminada exitosamente"
}
```

### **DELETE /api/v1/notifications/clear-all**
Limpiar todas las notificaciones.

**Query Parameters:**
- `olderThan` (optional): Eliminar solo notificaciones más antiguas que X días ('7days', '30days', etc.)

**Response 200:**
```json
{
    "message": "Notificaciones eliminadas exitosamente",
    "count": 25
}
```

## ⚙️ Notification Preferences Endpoints

### **GET /api/v1/notifications/preferences**
Obtener preferencias de notificaciones del usuario.

**Response 200:**
```json
{
    "preferences": {
        "new_post": { "websocket": true, "email": false, "push": true },
        "new_comment": { "websocket": true, "email": true, "push": true },
        "new_reaction": { "websocket": true, "email": false, "push": false },
        "new_share": { "websocket": true, "email": true, "push": true },
        "contact_request": { "websocket": true, "email": true, "push": true },
        "contact_accepted": { "websocket": true, "email": true, "push": true },
        "community_invite": { "websocket": true, "email": true, "push": true },
        "community_new_post": { "websocket": true, "email": false, "push": false },
        "new_message": { "websocket": true, "email": false, "push": true },
        "message_mention": { "websocket": true, "email": true, "push": true },
        "system_update": { "websocket": true, "email": true, "push": false },
        "security_alert": { "websocket": true, "email": true, "push": true }
    },
    "emailFrequency": "immediate",
    "quietHours": {
        "enabled": true,
        "start": "22:00",
        "end": "08:00",
        "timezone": "America/Argentina/Buenos_Aires"
    },
    "isActive": true
}
```

### **PUT /api/v1/notifications/preferences**
Actualizar preferencias de notificaciones.

**Request Body:**
```json
{
    "preferences": {
        "new_comment": { "websocket": true, "email": false, "push": true },
        "new_reaction": { "websocket": false, "email": false, "push": false }
    },
    "emailFrequency": "daily",
    "quietHours": {
        "enabled": true,
        "start": "23:00",
        "end": "07:00",
        "timezone": "America/Argentina/Buenos_Aires"
    }
}
```

**Response 200:**
```json
{
    "message": "Preferencias actualizadas exitosamente",
    "preferences": {
        // ... preferencias actualizadas
    }
}
```

### **PATCH /api/v1/notifications/preferences/type/:type**
Actualizar preferencias para un tipo específico de notificación.

**Request Body:**
```json
{
    "websocket": true,
    "email": false,
    "push": true
}
```

**Response 200:**
```json
{
    "message": "Preferencias actualizadas para new_comment",
    "type": "new_comment",
    "preferences": {
        "websocket": true,
        "email": false,
        "push": true
    }
}
```

## 🔒 Internal API Endpoints

### **POST /api/v1/internal/notifications**
Crear notificación (solo para backend principal).

**Headers:**
```javascript
{
    "Authorization": "Bearer <internal_api_key>",
    "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
    "userId": "user-uuid",
    "type": "new_comment",
    "title": "Nuevo comentario en tu post",
    "message": "Juan Pérez comentó en tu post",
    "data": {
        "postId": "post-uuid",
        "commentId": "comment-uuid",
        "authorId": "user-uuid",
        "authorName": "Juan Pérez",
        "authorAvatar": "https://bucket.s3.amazonaws.com/avatar.jpg"
    },
    "priority": "normal",
    "channels": ["websocket", "email", "push"]
}
```

**Response 201:**
```json
{
    "id": "notification-uuid",
    "userId": "user-uuid",
    "type": "new_comment",
    "title": "Nuevo comentario en tu post",
    "message": "Juan Pérez comentó en tu post",
    "created_at": "2025-01-15T10:30:00Z"
}
```

### **POST /api/v1/internal/notifications/bulk**
Crear múltiples notificaciones.

**Request Body:**
```json
{
    "notifications": [
        {
            "userId": "user1-uuid",
            "type": "new_post",
            "title": "Nuevo post en tu comunidad",
            "message": "Se publicó un nuevo post en Desarrolladores APIA",
            "data": {
                "postId": "post-uuid",
                "communityId": "community-uuid",
                "authorName": "María García"
            }
        },
        {
            "userId": "user2-uuid",
            "type": "new_post",
            "title": "Nuevo post en tu comunidad",
            "message": "Se publicó un nuevo post en Desarrolladores APIA",
            "data": {
                "postId": "post-uuid",
                "communityId": "community-uuid",
                "authorName": "María García"
            }
        }
    ]
}
```

**Response 201:**
```json
{
    "message": "Notificaciones creadas exitosamente",
    "count": 2,
    "notifications": [
        {
            "id": "notification1-uuid",
            "userId": "user1-uuid",
            "created_at": "2025-01-15T10:30:00Z"
        },
        {
            "id": "notification2-uuid",
            "userId": "user2-uuid",
            "created_at": "2025-01-15T10:30:00Z"
        }
    ]
}
```

### **GET /api/v1/internal/users/:id**
Obtener información básica de usuario (para el microservicio).

**Response 200:**
```json
{
    "id": "user-uuid",
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan.perez@example.com",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg"
}
```

## 📊 System Endpoints

### **GET /api/v1/health**
Health check del microservicio.

**Response 200:**
```json
{
    "status": "healthy",
    "timestamp": "2025-01-15T10:30:00Z",
    "uptime": 3600,
    "services": {
        "database": "connected",
        "websocket": "active",
        "email": "connected"
    },
    "memory": {
        "used": "45 MB",
        "total": "128 MB"
    },
    "connections": {
        "websocket": 25,
        "database": 8
    }
}
```

### **GET /api/v1/metrics**
Métricas del microservicio (solo admin).

**Response 200:**
```json
{
    "websocket": {
        "totalConnections": 25,
        "authenticatedConnections": 23,
        "messagesPerMinute": 150,
        "errorsPerMinute": 2
    },
    "notifications": {
        "sentToday": 1250,
        "emailsSentToday": 45,
        "pushNotificationsSentToday": 890
    },
    "chat": {
        "activeChats": 12,
        "messagesPerMinute": 35,
        "averageResponseTime": "2.3s"
    },
    "database": {
        "activeConnections": 8,
        "queryTime": "15ms",
        "totalQueries": 5420
    }
}
```

## 🚨 Error Responses

### **Error Format**
```json
{
    "error": "Error Type",
    "message": "Descripción del error",
    "details": ["Detalle específico 1", "Detalle específico 2"],
    "timestamp": "2025-01-15T10:30:00Z"
}
```

### **Common Error Codes**
- `400 Bad Request`: Datos de entrada inválidos
- `401 Unauthorized`: Token de autenticación requerido o inválido
- `403 Forbidden`: Sin permisos para realizar la acción
- `404 Not Found`: Recurso no encontrado
- `409 Conflict`: Conflicto con el estado actual del recurso
- `422 Unprocessable Entity`: Error de validación
- `429 Too Many Requests`: Rate limit excedido
- `500 Internal Server Error`: Error interno del servidor
- `503 Service Unavailable`: Servicio temporalmente no disponible

### **Rate Limiting**
```json
{
    "error": "Too Many Requests",
    "message": "Rate limit exceeded",
    "retryAfter": 60,
    "limit": 100,
    "remaining": 0,
    "resetTime": "2025-01-15T10:31:00Z"
}
```

## 📝 Request/Response Examples

### **Ejemplo Completo: Crear Chat y Enviar Mensaje**

1. **Crear Chat:**
```bash
POST /api/v1/chats
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
    "type": "private",
    "participants": ["user1-uuid", "user2-uuid"]
}
```

2. **Enviar Mensaje:**
```bash
POST /api/v1/chats/550e8400-e29b-41d4-a716-446655440001/messages
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
    "content": "¡Hola! ¿Cómo estás?",
    "type": "text"
}
```

3. **Marcar como Leído:**
```bash
PATCH /api/v1/messages/mark-read
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
    "messageIds": ["message-uuid"]
}
```

Esta documentación cubre todos los endpoints disponibles en el microservicio de Chat y Notificaciones de APIA Social.