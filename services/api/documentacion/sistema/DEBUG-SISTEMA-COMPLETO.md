# APIA Backend - Sistema de Debug Completo

## 🎯 **Descripción General**

Sistema completo de debugging y monitoreo avanzado para desarrollo y diagnóstico del backend APIA Social Platform.

## 🔧 **Endpoints de Debug**

### GET `/api/v1/debug/system`
**Descripción:** Información completa del sistema (solo desarrollo)

**Restricción:** Solo disponible en `NODE_ENV=development`

**Respuestas:**
- `200` - Información detallada del sistema
- `403` - No disponible en producción

**Ejemplo de respuesta:**
```json
{
  "environment": "development",
  "nodeVersion": "18.17.0",
  "platform": "linux",
  "uptime": "2h 45m 12s",
  "memory": {
    "rss": "156 MB",
    "heapTotal": "89 MB",
    "heapUsed": "67 MB",
    "external": "12 MB"
  },
  "database": {
    "status": "connected",
    "host": "localhost:5432",
    "database": "apia_social_dev",
    "pool": {
      "total": 20,
      "idle": 15,
      "active": 5
    }
  },
  "services": {
    "aws_s3": "connected",
    "email_service": "connected",
    "microservice_ads": "connected",
    "microservice_chat": "connected"
  }
}
```

---

### GET `/api/v1/debug/database`
**Descripción:** Estado detallado de la base de datos

**Restricción:** Solo desarrollo

**Respuestas:**
- `200` - Estado de la base de datos
- `403` - No disponible en producción

**Ejemplo de respuesta:**
```json
{
  "connection": {
    "status": "healthy",
    "host": "localhost",
    "port": 5432,
    "database": "apia_social_dev",
    "ssl": false
  },
  "pool": {
    "size": 20,
    "used": 5,
    "waiting": 0,
    "idle": 15
  },
  "tables": {
    "users": {
      "count": 1250,
      "size": "45 MB",
      "indexes": 8
    },
    "posts": {
      "count": 3420,
      "size": "89 MB",
      "indexes": 6
    },
    "communities": {
      "count": 156,
      "size": "12 MB",
      "indexes": 4
    }
  },
  "performance": {
    "avgQueryTime": "23ms",
    "slowQueries": 2,
    "totalQueries": 15420
  }
}
```

---

### GET `/api/v1/debug/logs`
**Descripción:** Logs recientes del sistema

**Query params:**
- `level` - Nivel de log (error, warn, info, debug)
- `limit` - Número de logs (default: 100, max: 1000)
- `since` - Timestamp desde cuando obtener logs

**Respuestas:**
- `200` - Logs del sistema
- `403` - No disponible en producción

**Ejemplo de respuesta:**
```json
{
  "logs": [
    {
      "timestamp": "2025-01-28T10:30:45.123Z",
      "level": "info",
      "message": "User login successful",
      "userId": "550e8400-e29b-41d4-a716-446655440001",
      "ip": "192.168.1.100",
      "userAgent": "Mozilla/5.0..."
    },
    {
      "timestamp": "2025-01-28T10:29:12.456Z",
      "level": "error",
      "message": "Database query timeout",
      "query": "SELECT * FROM posts WHERE...",
      "duration": "5000ms",
      "stack": "Error: Query timeout..."
    }
  ],
  "total": 1250,
  "filtered": 45,
  "pagination": {
    "limit": 100,
    "hasMore": true
  }
}
```

---

### GET `/api/v1/debug/routes`
**Descripción:** Lista todas las rutas registradas

**Respuestas:**
- `200` - Lista de rutas del sistema

**Ejemplo de respuesta:**
```json
{
  "routes": [
    {
      "method": "POST",
      "path": "/api/v1/auth/login",
      "middleware": ["validateUserLogin"],
      "controller": "authController.login"
    },
    {
      "method": "GET",
      "path": "/api/v1/posts",
      "middleware": ["authenticateToken", "validatePagination"],
      "controller": "postController.getPosts"
    }
  ],
  "total": 156,
  "byMethod": {
    "GET": 89,
    "POST": 34,
    "PATCH": 18,
    "PUT": 12,
    "DELETE": 3
  }
}
```

---

### GET `/api/v1/debug/middleware`
**Descripción:** Estado de middlewares activos

**Respuestas:**
- `200` - Lista de middlewares

**Ejemplo de respuesta:**
```json
{
  "global": [
    "cors",
    "helmet",
    "morgan",
    "express.json",
    "cookieParser"
  ],
  "authentication": [
    "authenticateToken",
    "requireRole"
  ],
  "validation": [
    "validateUserLogin",
    "validateUserRegistration",
    "validatePagination"
  ],
  "custom": [
    "planAccess",
    "checkCommunityAccess",
    "validateChatAccess"
  ]
}
```

---

### POST `/api/v1/debug/test-email`
**Descripción:** Probar envío de emails

**Datos de entrada:**
```json
{
  "to": "test@example.com",
  "type": "welcome",
  "data": {
    "firstName": "Test User"
  }
}
```

**Respuestas:**
- `200` - Email enviado exitosamente
- `400` - Error en envío de email

---

### POST `/api/v1/debug/test-s3`
**Descripción:** Probar conexión con AWS S3

**Datos de entrada:**
```json
{
  "testFile": "data:image/jpeg;base64,/9j/4AAQ..."
}
```

**Respuestas:**
- `200` - S3 funcionando correctamente
- `500` - Error de conexión S3

---

### GET `/api/v1/debug/cache`
**Descripción:** Estado del cache del sistema

**Respuestas:**
- `200` - Información del cache

**Ejemplo de respuesta:**
```json
{
  "status": "active",
  "entries": 1250,
  "hitRate": 87.5,
  "memory": "45 MB",
  "keys": [
    "user:550e8400-e29b-41d4-a716-446655440001",
    "posts:feed:page:1",
    "communities:public"
  ]
}
```

---

## 🔍 **Herramientas de Análisis**

### **Query Analyzer**
```javascript
GET /api/v1/debug/queries/slow
// Obtener queries lentas (> 1 segundo)

GET /api/v1/debug/queries/frequent
// Obtener queries más frecuentes
```

### **Memory Profiler**
```javascript
GET /api/v1/debug/memory/heap
// Análisis del heap de memoria

GET /api/v1/debug/memory/leaks
// Detectar posibles memory leaks
```

### **Performance Profiler**
```javascript
GET /api/v1/debug/performance/endpoints
// Performance por endpoint

GET /api/v1/debug/performance/bottlenecks
// Identificar bottlenecks
```

## 🚨 **Sistema de Alertas**

### **Alertas Automáticas**
- **CPU > 80%**: Alerta de performance
- **Memoria > 90%**: Alerta crítica
- **Error rate > 5%**: Alerta de estabilidad
- **Response time > 1s**: Alerta de latencia
- **Database connections > 90%**: Alerta de BD

### **Notificaciones**
```javascript
// Configuración de alertas
{
  "cpu": { "threshold": 80, "action": "email" },
  "memory": { "threshold": 90, "action": "slack" },
  "errors": { "threshold": 5, "action": "sms" }
}
```

## 📊 **Monitoreo en Tiempo Real**

### **WebSocket Debug**
```javascript
// Conexión para monitoreo en vivo
ws://localhost:3000/debug/live

// Eventos disponibles
{
  "type": "system_stats",
  "data": { "cpu": 45, "memory": 67 }
}

{
  "type": "new_error",
  "data": { "message": "Database timeout", "stack": "..." }
}
```

### **Dashboard de Debug**
- Métricas en tiempo real
- Logs streaming
- Alertas visuales
- Gráficos de performance

## 🔧 **Configuración**

### **Variables de Entorno**
```env
DEBUG_ENABLED=true
DEBUG_LOG_LEVEL=debug
DEBUG_RETENTION_HOURS=24
DEBUG_ALERT_WEBHOOK=https://hooks.slack.com/...
```

### **Middleware de Debug**
```javascript
// Solo en desarrollo
if (process.env.NODE_ENV === 'development') {
  app.use('/api/v1/debug', debugRoutes);
}
```

## 🎯 **Casos de Uso**

### **Desarrollo Local**
- Debugging de queries SQL
- Análisis de performance
- Testing de integraciones
- Monitoreo de memoria

### **Staging/Testing**
- Validación de deployments
- Testing de carga
- Análisis de logs
- Verificación de servicios

### **Troubleshooting**
- Identificación de errores
- Análisis de bottlenecks
- Debugging de integraciones
- Monitoreo de recursos

## 🛡️ **Seguridad**

### **Restricciones**
- ✅ Solo disponible en desarrollo
- ✅ No expone datos sensibles
- ✅ Logs sanitizados automáticamente
- ✅ Rate limiting aplicado

### **Datos Protegidos**
- Contraseñas hasheadas
- Tokens JWT censurados
- API keys ocultas
- Información personal anonimizada

## 📈 **Beneficios**

### **Para Desarrolladores**
- ✅ Debugging eficiente
- ✅ Análisis de performance
- ✅ Identificación rápida de problemas
- ✅ Monitoreo en tiempo real

### **Para DevOps**
- ✅ Monitoreo de infraestructura
- ✅ Alertas automáticas
- ✅ Análisis de logs centralizados
- ✅ Métricas de sistema

Este sistema de debug proporciona herramientas completas para el desarrollo y mantenimiento del backend APIA.