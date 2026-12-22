# hive - Sistema de Control de Acceso por Planes

## 🎯 **Matriz de Funcionalidades Implementada**

| **Funcionalidad** | **GRATUITO** | **BÁSICO** | **FULL** | **Implementación** |
|---|---|---|---|---|
| **Crear perfil completo** | ✅ | ✅ | ✅ | Sin restricciones |
| **Publicar posts** | ✅ | ✅ | ✅ | Sin restricciones |
| **Comentarios y reacciones** | ✅ | ✅ | ✅ | Sin restricciones |
| **Mensajería ilimitada** | ❌ | ✅ | ✅ | `validateChatAccess` middleware |
| **Acceso a comunidades** | ✅ | ✅ | ✅ | Sin restricciones |
| **Participar en eventos** | ❌ | ✅ | ✅ | `requireEventParticipation` middleware |
| **Consultoría** | ✅ | ✅ | ✅ | Sin restricciones |
| **Publicar anuncios** | ✅ | ✅ | ✅ | Sin restricciones |
| **Acceso a info personal** | ❌ | ❌ | ✅ | `requirePersonalInfoAccess` middleware |

## 🔧 **Implementación Técnica**

### **Modelo de Datos**
```sql
-- Campo agregado a tabla users
ALTER TABLE users ADD COLUMN plan_actual ENUM('GRATUITO', 'BASICO', 'FULL') 
DEFAULT 'GRATUITO' NOT NULL;
```

### **Middlewares de Control**
```javascript
// middlewares/planAccess.js
- requirePersonalInfoAccess   // Solo FULL
- requireEventParticipation   // BÁSICO o FULL

// middlewares/chatAccess.js
- validateChatAccess          // GRATUITO solo con admins
```

## 📋 **Endpoints Protegidos**

### **Comunidades (Acceso Universal)**
```
POST   /api/v1/communities                    # Crear comunidad
GET    /api/v1/communities/my-memberships     # Mis membresías
POST   /api/v1/communities/:id/request        # Solicitar unión
GET    /api/v1/communities/requests/received  # Solicitudes recibidas
POST   /api/v1/communities/:id/invite/:userId # Crear invitación
GET    /api/v1/communities/invitations/*      # Gestión de invitaciones
PUT    /api/v1/communities/invitations/*      # Aceptar invitaciones
```

### **Información Personal (Requiere FULL)**
```
GET    /api/v1/users/:id/profile              # Perfil completo con info personal
```

### **Consultoría (Acceso Universal)**
```
POST   /api/v1/consultancy                    # Crear consultoría (todos los planes)
```

### **Chat/Mensajería (Limitada en GRATUITO)**
```
POST   /api/v1/chat/create              # Crear chat (validar acceso)
GET    /api/v1/chat/validate/:chatId    # Validar acceso a chat

# Restricción GRATUITO: Solo puede chatear con admins
# Middleware: validateChatAccess
```

## 🚫 **Respuestas de Error**

### **Acceso Denegado por Plan**
```json
{
    "error": "Forbidden",
    "message": "Community access requires BÁSICO or FULL plan",
    "requiredPlan": "BASICO",
    "currentPlan": "GRATUITO"
}
```

### **Chat Restringido (Solo Admins)**
```json
{
    "error": "Forbidden",
    "message": "Free plan users can only chat with administrators",
    "requiredPlan": "BASICO",
    "currentPlan": "GRATUITO"
}
```

### **Información Personal Restringida**
```json
{
    "error": "Forbidden", 
    "message": "Personal info access requires FULL plan",
    "requiredPlan": "FULL",
    "currentPlan": "BASICO"
}
```



## 🔄 **Gestión de Planes**

### **Obtener Plan Actual**
```http
GET /api/v1/plan/me
Authorization: Bearer {token}

Response:
{
    "userId": "uuid",
    "email": "user@example.com", 
    "currentPlan": "GRATUITO",
    "features": {
        "messaging": "limited",
        "communities": true,
        "events_participation": false,
        "consultoria_bonificada": false,
        "personal_info_access": false,
        "posts": true,
        "comments": true,
        "reactions": true,
        "anuncios": true
    }
}
```

### **Actualizar Plan (Solo Admin)**
```http
PATCH /api/v1/plan/update
Authorization: Bearer {admin_token}
Content-Type: application/json

{
    "newPlan": "BASICO"
}

Response:
{
    "message": "Plan updated successfully",
    "userId": "uuid",
    "previousPlan": "GRATUITO", 
    "newPlan": "BASICO",
    "updatedAt": "2025-01-28T10:00:00.000Z"
}
```

## 🎯 **Configuración de Funcionalidades**

### **PLAN_FEATURES en planAccess.js**
```javascript
const PLAN_FEATURES = {
    GRATUITO: {
        messaging: 'admin_only',    // Solo chat con admins
        communities: true,          // Acceso a comunidades
        events_participation: false, // Solo ver eventos
        consultoria: true,          // Acceso universal
        personal_info_access: false
    },
    BASICO: {
        messaging: true,            // Mensajería ilimitada
        communities: true,          // Acceso a comunidades
        events_participation: true, // Participación gratuita
        consultoria: true,          // Acceso universal
        personal_info_access: false
    },
    FULL: {
        messaging: true,
        communities: true,
        events_participation: true, // Gratis + descuentos
        consultoria: true,          // Acceso universal
        personal_info_access: true  // Acceso a info personal
    }
};
```

## 📊 **Criterios de Aceptación Cumplidos**

- ✅ **Usuarios de todos los planes pueden acceder a comunidades**
  - Sin restricciones de middleware
  - Acceso universal a funcionalidades de comunidades

- ✅ **Usuario BÁSICO puede enviar mensajes ilimitados**
  - Middleware `checkMessagingLimits` permite acceso
  - Plan BÁSICO tiene `messaging: true`

- ✅ **Solo usuarios FULL pueden ver información personal**
  - Middleware `requirePersonalInfoAccess` en `/users/:id/profile`
  - Error 403 para planes inferiores

- ✅ **Funcionalidades según matriz implementada**
  - Todos los middlewares verifican plan actual del usuario
  - Respuestas consistentes con plan requerido y actual

## 🔧 **Uso en Desarrollo**

### **Cambiar Plan de Usuario (Testing)**
```bash
# 1. Obtener token de admin
# 2. Usar endpoint PATCH /plan/update
# 3. Verificar restricciones con nuevo plan
```

### **Verificar Restricciones**
```bash
# 1. Login con usuario GRATUITO
# 2. Intentar acceder a /communities (debe fallar)
# 3. Upgrade a BÁSICO
# 4. Intentar acceder a /communities (debe funcionar)
# 5. Intentar acceder a /users/:id/profile (debe fallar)
# 6. Upgrade a FULL
# 7. Intentar acceder a /users/:id/profile (debe funcionar)
```

## 🚀 **Próximos Pasos**

1. **Integrar con sistema de pagos** existente
2. **Implementar límites específicos** de mensajería para GRATUITO
3. **Agregar control de eventos** cuando se implementen
4. **Crear dashboard** de gestión de planes
5. **Implementar notificaciones** de upgrade/downgrade

---

**Sistema implementado según especificaciones de Federico con control granular por funcionalidad.**