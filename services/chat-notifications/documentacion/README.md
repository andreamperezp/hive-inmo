# APIA Social - Chat & Notification Microservice - Documentación

## 📋 Índice de Documentación

### 🏗️ Arquitectura y Configuración
- [**ARQUITECTURA-MICROSERVICIO.md**](./ARQUITECTURA-MICROSERVICIO.md) - Arquitectura completa del microservicio
- [**WEBSOCKETS-SISTEMA-COMPLETO.md**](./WEBSOCKETS-SISTEMA-COMPLETO.md) - Sistema WebSocket con Socket.IO
- [**DATABASE-MICROSERVICE.md**](./DATABASE-MICROSERVICE.md) - Base de datos independiente

### 💬 Sistema de Chat
- [**CHAT-SISTEMA-COMPLETO.md**](./CHAT-SISTEMA-COMPLETO.md) - Chat en tiempo real completo
- [**API-ENDPOINTS-MICROSERVICE.md**](./API-ENDPOINTS-MICROSERVICE.md) - Endpoints REST del microservicio

### 🔔 Sistema de Notificaciones
- [**NOTIFICACIONES-SISTEMA-COMPLETO.md**](./NOTIFICACIONES-SISTEMA-COMPLETO.md) - Notificaciones en tiempo real

### 🔄 Integración y Comunicación
- [**INTEGRACION-BACKEND.md**](./INTEGRACION-BACKEND.md) - Integración con backend principal

### 🧪 Desarrollo y Debug
- [**DEBUG-MICROSERVICE.md**](./DEBUG-MICROSERVICE.md) - Debug y troubleshooting

### 📊 Flujos de Trabajo
- [**flujos/FLUJOS-PRINCIPALES.md**](./flujos/FLUJOS-PRINCIPALES.md) - Diagramas de flujo principales

---

## 🎯 Propósito del Microservicio

El **Chat & Notification Microservice** es un servicio independiente responsable de:

### 💬 **Chat en Tiempo Real**
- **Mensajes privados 1:1** entre usuarios conectados
- **Chats grupales** para conversaciones múltiples
- **Estados de conexión** (online/offline) en tiempo real
- **Historial persistente** de todas las conversaciones
- **Indicadores de lectura** para mensajes
- **Tipos de mensaje** (texto, imágenes, archivos)

### 🔔 **Sistema de Notificaciones Avanzado**
- **Notificaciones en tiempo real** vía WebSocket
- **10+ tipos de notificación** del ecosistema APIA:
  - `new_message` - Nuevos mensajes de chat
  - `new_post` - Nuevas publicaciones
  - `new_comment` - Nuevos comentarios
  - `new_reaction` - Nuevas reacciones
  - `new_share` - Nuevos compartidos
  - `contact_request` - Solicitudes de contacto
  - `contact_accepted` - Contactos aceptados
  - `community_invite` - Invitaciones a comunidades
  - `community_new_post` - Posts en comunidades
  - `system_update` - Actualizaciones del sistema
  - `security_alert` - Alertas de seguridad

### ⚙️ **Preferencias Personalizables**
- **Configuración granular** por tipo de notificación
- **Múltiples canales** de entrega:
  - WebSocket (tiempo real)
  - Email (delegado al backend principal)
  - Push (delegado al backend principal)
- **Horarios de silencio** personalizables
- **Filtros por importancia** y categoría

### 🔄 **Integración Seamless**
- **Recepción de eventos** del backend principal
- **Procesamiento automático** de notificaciones
- **Sincronización de datos** de usuarios
- **Delegación inteligente** de emails al sistema principal

---

## 🏗️ Arquitectura del Microservicio

### **Patrón de Separación de Responsabilidades**

```
┌─────────────────────────────────────────────────────────────┐
│                    APIA Social Platform                     │
├─────────────────────────────────────────────────────────────┤
│                      API Gateway                            │
├─────────────────────────────────────────────────────────────┤
│  Backend Principal          │  Chat & Notification Service  │
│  ┌─────────────────────┐   │  ┌─────────────────────────┐   │
│  │ • Autenticación     │◄──┤  │ • Chat tiempo real      │   │
│  │ • Posts y contenido │   │  │ • Notificaciones        │   │
│  │ • Usuarios          │   │  │ • WebSockets            │   │
│  │ • Comunidades       │   │  │ • Preferencias          │   │
│  │ • Contactos         │   │  │ • Event Processing      │   │
│  │ • Emails (SendGrid) │   │  │ • Estado de conexiones  │   │
│  └─────────────────────┘   │  └─────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  PostgreSQL Main DB         │  PostgreSQL Microservice DB   │
│  • 25+ tablas principales   │  • 4 tablas especializadas    │
│  • Usuarios, posts, etc.    │  • Chats, mensajes, etc.      │
└─────────────────────────────────────────────────────────────┘
```

### **Stack Tecnológico Especializado**

- **Node.js 18+** - Runtime optimizado para I/O intensivo
- **Express.js** - Framework web ligero
- **Socket.IO** - WebSockets con fallbacks automáticos
- **Sequelize** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos independiente
- **JWT** - Autenticación compartida con backend principal
- **Event Emitters** - Comunicación interna asíncrona

---

## 📊 Modelos de Datos Especializados

### **Chats** - Conversaciones
```javascript
{
  id: UUID,
  type: 'private' | 'group',
  name: String, // Solo para grupos
  participants: [UUID], // Array de participantes
  lastMessageAt: Date,
  isActive: Boolean
}
```

### **Messages** - Mensajes
```javascript
{
  id: UUID,
  chatId: UUID,
  senderId: UUID,
  content: Text,
  type: 'text' | 'image' | 'file',
  readBy: [UUID], // Array de usuarios que leyeron
  isDeleted: Boolean
}
```

### **Notifications** - Notificaciones
```javascript
{
  id: UUID,
  userId: UUID,
  type: 'new_message' | 'new_post' | ...,
  title: String,
  message: Text,
  data: JSONB, // Datos adicionales específicos
  isRead: Boolean,
  sentAt: Date
}
```

### **NotificationPreferences** - Preferencias
```javascript
{
  id: UUID,
  userId: UUID,
  type: String, // Tipo de notificación
  websocket: Boolean,
  email: Boolean,
  push: Boolean,
  isActive: Boolean
}
```

---

## 🔌 Comunicación en Tiempo Real

### **WebSocket Events - Cliente**

```javascript
// Conexión con autenticación
const socket = io('ws://localhost:3001', {
  auth: { token: 'jwt-token' }
});

// Chat events
socket.emit('join_chat', { chatId });
socket.emit('send_message', { chatId, content, type });
socket.on('new_message', (message) => {});
socket.on('message_read', ({ messageId, userId }) => {});

// Notification events
socket.on('new_notification', (notification) => {});
socket.emit('mark_notification_read', { notificationId });

// Connection events
socket.on('user_online', ({ userId }) => {});
socket.on('user_offline', ({ userId }) => {});
```

### **API REST - Endpoints**

```bash
# Chat Management
GET    /api/v1/chats                   # Listar chats 🔒
POST   /api/v1/chats                   # Crear chat 🔒
GET    /api/v1/chats/:id/messages      # Mensajes 🔒
POST   /api/v1/chats/:id/messages      # Enviar mensaje 🔒

# Notifications
GET    /api/v1/notifications           # Listar notificaciones 🔒
PUT    /api/v1/notifications/:id/read  # Marcar como leída 🔒
POST   /api/v1/notifications/mark-all-read # Todas leídas 🔒

# Preferences
GET    /api/v1/preferences             # Obtener preferencias 🔒
PUT    /api/v1/preferences             # Actualizar preferencias 🔒

# Internal (Backend Principal)
POST   /api/v1/internal/notifications  # Crear notificación
POST   /api/v1/internal/events         # Procesar evento
```

---

## 🔄 Flujos de Integración

### **1. Flujo de Notificación**
```
Backend Principal → Microservicio → WebSocket → Frontend
     │                    │              │
     │                    │              └─ Notificación en tiempo real
     │                    └─ Procesa y almacena
     └─ Evento (new_post, contact_request, etc.)
```

### **2. Flujo de Chat**
```
Usuario A → WebSocket → Microservicio → WebSocket → Usuario B
    │           │            │              │           │
    │           │            │              │           └─ Recibe mensaje
    │           │            │              └─ Emite a sala del chat
    │           │            └─ Almacena en BD
    │           └─ Envía mensaje
    └─ Escribe mensaje
```

### **3. Flujo de Preferencias**
```
Usuario → Frontend → API REST → Microservicio → Base de Datos
   │         │          │            │              │
   │         │          │            │              └─ Actualiza preferencias
   │         │          │            └─ Procesa configuración
   │         │          └─ PUT /preferences
   │         └─ Interfaz de configuración
   └─ Configura notificaciones
```

---

## 🚀 Características Avanzadas

### **Performance y Escalabilidad**
- **Connection pooling** optimizado para PostgreSQL
- **Event-driven architecture** con Event Emitters
- **Socket.IO clustering** ready con Redis adapter
- **Lazy loading** de mensajes con paginación
- **Índices optimizados** para queries frecuentes

### **Seguridad**
- **JWT validation** compartida con backend principal
- **Socket authentication** en cada conexión
- **Rate limiting** para prevenir spam
- **Input validation** en todos los endpoints
- **CORS configurado** para dominios específicos

### **Monitoreo y Debugging**
- **Request logging** detallado
- **Connection monitoring** en tiempo real
- **Error tracking** con stack traces
- **Health checks** para status del servicio
- **Métricas de performance** (latencia, throughput)

---

## 📈 Métricas y KPIs

### **Métricas Técnicas**
- **Latencia de mensajes**: < 100ms objetivo
- **Conexiones concurrentes**: 1000+ usuarios
- **Throughput de notificaciones**: 10,000/min
- **Uptime**: 99.9% objetivo
- **Memory usage**: Optimizado para long-running

### **Métricas de Negocio**
- **Mensajes enviados por día**
- **Notificaciones entregadas exitosamente**
- **Usuarios activos en chat**
- **Tasa de apertura de notificaciones**
- **Tiempo promedio de respuesta en chat**

---

## 🔧 Configuración y Deployment

### **Variables de Entorno Críticas**
```bash
# Servidor
PORT=3001
NODE_ENV=production

# Base de datos independiente
DB_NAME=apia_microservice
DB_HOST=microservice-db-host

# Integración con backend principal
BACKEND_URL=http://backend:3000
INTERNAL_API_KEY=secure-internal-key

# JWT compartido
JWT_SECRET=shared-secret-with-backend
```

### **Docker Configuration**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

---

## 📚 Guías de Desarrollo

### **Para Desarrolladores Frontend**
1. **Conectar WebSocket** con autenticación JWT
2. **Escuchar eventos** de chat y notificaciones
3. **Manejar estados** de conexión (online/offline)
4. **Implementar UI** reactiva para tiempo real

### **Para Desarrolladores Backend**
1. **Enviar eventos** al microservicio vía API interna
2. **Mantener JWT secret** sincronizado
3. **Delegar emails** al sistema principal
4. **Monitorear integración** entre servicios

### **Para DevOps**
1. **Configurar bases de datos** independientes
2. **Establecer networking** entre servicios
3. **Configurar load balancing** para WebSockets
4. **Implementar monitoring** y alertas

---

## 🎯 Casos de Uso Principales

### **Chat Empresarial**
- Comunicación directa entre profesionales
- Grupos de trabajo por industria
- Notificaciones de mensajes importantes
- Historial searchable de conversaciones

### **Notificaciones de Red Social**
- Alertas de nueva actividad (posts, comentarios)
- Notificaciones de contactos y comunidades
- Updates del sistema en tiempo real
- Configuración granular por usuario

### **Integración con Ecosistema APIA**
- Sincronización con backend principal
- Delegación de emails complejos
- Mantenimiento de estado de usuarios
- Event processing distribuido

---

## 📞 Soporte y Mantenimiento

### **Documentación Técnica**
Cada documento en esta carpeta incluye:
- **Propósito específico** del componente
- **Arquitectura técnica** detallada
- **Ejemplos de código** funcionales
- **Configuración paso a paso**
- **Troubleshooting** común

### **Recursos de Desarrollo**
- [Postman Collection](../Apia%20-%20Microservice%20-%20Chat%20Notification.postman_collection.json)
- [Backend Principal](../../../apia-social-back/documentacion/)
- [Frontend Integration](../../../apia-social-front/)
- [Dashboard Integration](../../../apia-social-dashboard/)

---

**Última actualización**: Octubre 2025  
**Versión**: 1.0.0  
**Estado**: ✅ Producción Ready - Chat y Notificaciones en Tiempo Real  
**Mantenido por**: Equipo APIA Social