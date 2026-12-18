# APIA Backend - Sistema de Métricas Completo

## 🎯 **Descripción General**

Sistema completo de métricas y análisis de performance para monitoreo en tiempo real del backend APIA Social Platform.

## 📊 **Endpoints de Métricas**

### GET `/api/v1/metrics/performance`
**Descripción:** Obtener métricas de rendimiento del sistema (solo super_admin)

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Métricas de performance del sistema
- `403` - No autorizado (no es super_admin)

**Ejemplo de respuesta:**
```json
{
  "system": {
    "uptime": "2d 14h 32m",
    "memory": {
      "used": "245 MB",
      "total": "512 MB",
      "percentage": 47.8
    },
    "cpu": {
      "usage": 23.5,
      "load": [1.2, 1.5, 1.8]
    }
  },
  "database": {
    "connections": {
      "active": 8,
      "idle": 12,
      "total": 20
    },
    "queries": {
      "total": 15420,
      "avgResponseTime": "45ms",
      "slowQueries": 3
    }
  },
  "api": {
    "requests": {
      "total": 8945,
      "successful": 8721,
      "errors": 224,
      "successRate": 97.5
    },
    "responseTime": {
      "avg": "120ms",
      "p95": "350ms",
      "p99": "800ms"
    }
  }
}
```

---

### GET `/api/v1/metrics/trends`
**Descripción:** Obtener análisis temporal de actividad con parámetro days

**Headers:** `Authorization: Bearer {token}`

**Query params:** 
- `days` - Número de días para el análisis (default: 7, max: 90)

**Respuestas:**
- `200` - Análisis temporal de actividad
- `403` - No autorizado

**Ejemplo de respuesta:**
```json
{
  "period": {
    "days": 7,
    "startDate": "2025-01-21T00:00:00Z",
    "endDate": "2025-01-28T00:00:00Z"
  },
  "users": {
    "newRegistrations": 45,
    "activeUsers": 1250,
    "growthRate": 3.6,
    "retentionRate": 78.5
  },
  "content": {
    "newPosts": 234,
    "newComments": 567,
    "newReactions": 1890,
    "engagementRate": 12.4
  },
  "communities": {
    "newCommunities": 8,
    "newMembers": 156,
    "activeDiscussions": 89
  },
  "trends": [
    {
      "date": "2025-01-21",
      "users": 180,
      "posts": 34,
      "comments": 89,
      "reactions": 267
    }
  ]
}
```

---

## 🔧 **Métricas Avanzadas Incluidas**

### **Engagement Rate**
- Cálculo: (Reacciones + Comentarios) / Posts * 100
- Indica nivel de interacción de usuarios

### **Growth Rate**
- Cálculo: (Usuarios Nuevos / Usuarios Totales) * 100
- Mide crecimiento de la plataforma

### **Distribución de Contenido**
- Posts por tipo de usuario (persona/empresa/parque)
- Contenido por comunidad
- Visibilidad de posts (public/private/connections)

### **Top Reacciones**
- Ranking de tipos de reacción más utilizados
- Análisis por período de tiempo

## 🚨 **Control de Acceso**

- **Restricción:** Solo usuarios con rol `super_admin`
- **Middleware:** `requireRole(['super_admin'])`
- **Validación:** Token JWT válido requerido

## 📈 **Casos de Uso**

### **Monitoreo de Performance**
```javascript
// Obtener métricas actuales
GET /api/v1/metrics/performance

// Análisis semanal
GET /api/v1/metrics/trends?days=7

// Análisis mensual
GET /api/v1/metrics/trends?days=30
```

### **Alertas Automáticas**
- CPU > 80%: Alerta de performance
- Memoria > 90%: Alerta crítica
- Error rate > 5%: Alerta de estabilidad
- Response time > 1s: Alerta de latencia

## 🔍 **Integración con Dashboard**

Las métricas se integran con:
- Dashboard administrativo (`/admin/dashboard`)
- Reportes de actividad (`/admin/reports/activity`)
- Sistema de alertas automáticas
- Exportación de datos (`/admin/export/metrics`)

## 📊 **Métricas de Base de Datos**

### **Conexiones**
- Activas: Conexiones en uso
- Idle: Conexiones disponibles
- Total: Pool de conexiones configurado

### **Queries**
- Total ejecutadas en período
- Tiempo promedio de respuesta
- Queries lentas (> 1 segundo)

### **Optimización**
- Índices utilizados
- Queries más frecuentes
- Recomendaciones de optimización

## 🎯 **Beneficios del Sistema**

### **Para Administradores**
- ✅ Monitoreo en tiempo real
- ✅ Identificación proactiva de problemas
- ✅ Análisis de tendencias de uso
- ✅ Optimización de recursos

### **Para Desarrollo**
- ✅ Métricas de performance de código
- ✅ Identificación de bottlenecks
- ✅ Análisis de patrones de uso
- ✅ Datos para optimización

## 🔧 **Configuración**

### **Variables de Entorno**
```env
METRICS_ENABLED=true
METRICS_RETENTION_DAYS=90
METRICS_ALERT_THRESHOLDS=cpu:80,memory:90,errors:5
```

### **Intervalos de Recolección**
- Performance: Cada 1 minuto
- Trends: Cada 1 hora
- Alertas: Cada 30 segundos

Esta documentación cubre el sistema completo de métricas implementado en APIA Backend.