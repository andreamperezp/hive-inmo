# hive Backend - Sistema de Planes de Usuario Completo

## 🎯 **Descripción General**

Sistema completo de gestión de planes de usuario con control de acceso granular por funcionalidades según el plan de pago del usuario.

## 💰 **Tipos de Planes Disponibles**

### **Plan GRATUITO**
- ✅ Registro y perfil básico
- ✅ Visualización de contenido público
- ✅ Búsqueda básica de usuarios
- ❌ No puede crear comunidades
- ❌ Chat limitado (solo con administradores)
- ❌ No acceso a información personal de otros usuarios

### **Plan BÁSICO**
- ✅ Todo lo del plan GRATUITO
- ✅ Acceso completo a comunidades
- ✅ Crear hasta 3 comunidades (empresas/parques)
- ✅ Chat sin restricciones
- ❌ No acceso a información personal completa

### **Plan FULL/PREMIUM**
- ✅ Todo lo del plan BÁSICO
- ✅ Crear hasta 5 comunidades (empresas/parques)
- ✅ Acceso completo a información personal
- ✅ Funcionalidades premium exclusivas
- ✅ Soporte prioritario

## 📋 **Endpoints del Sistema de Planes**

### GET `/api/v1/plan/me`
**Descripción:** Obtener plan actual del usuario autenticado

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Información del plan actual
- `401` - No autenticado

**Ejemplo de respuesta:**
```json
{
  "currentPlan": "basico",
  "planDetails": {
    "name": "Plan Básico",
    "key": "basico",
    "features": {
      "communities": {
        "enabled": true,
        "text": "Acceso completo a comunidades"
      },
      "maxCommunities": {
        "enabled": true,
        "text": "Crear hasta 3 comunidades",
        "limit": 3
      },
      "chat": {
        "enabled": true,
        "text": "Chat sin restricciones"
      },
      "personalInfo": {
        "enabled": false,
        "text": "Información personal limitada"
      }
    }
  },
  "planPaymentDate": "2025-01-15T10:30:00Z",
  "restrictions": {
    "communitiesCreated": 1,
    "communitiesLimit": 3,
    "canCreateMore": true
  }
}
```

---

### PATCH `/api/v1/plan/update`
**Descripción:** Actualizar plan del usuario (inicia proceso de pago)

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "newPlan": "premium"
}
```

**Respuestas:**
- `200` - Proceso de actualización iniciado
- `400` - Plan inválido o ya tiene ese plan
- `422` - Errores de validación

**Ejemplo de respuesta:**
```json
{
  "message": "Plan update initiated",
  "currentPlan": "basico",
  "targetPlan": "premium",
  "paymentRequired": true,
  "paymentUrl": "https://checkout.mercadopago.com/...",
  "subscriptionId": "650e8400-e29b-41d4-a716-446655440200"
}
```

---

## 🛡️ **Middlewares de Control de Acceso**

### **planAccess.js**
Middleware principal para verificar permisos por funcionalidad según plan del usuario.

```javascript
// Verificar acceso a comunidades (requiere BÁSICO+)
requirePlan(['basico', 'premium'])

// Verificar acceso a información personal (requiere PREMIUM)
requirePlan(['premium'])

// Verificar límites de creación
checkCreationLimits('communities')
```

### **validateChatAccess.js**
Middleware específico para restricciones de chat según plan.

```javascript
// Plan GRATUITO: solo puede chatear con administradores
// Plan BÁSICO+: chat sin restricciones
```

## 🔒 **Restricciones por Plan**

### **Creación de Comunidades**
```javascript
// Restricciones por rol y plan
const COMMUNITY_LIMITS = {
  persona: 0,           // Personas no pueden crear comunidades
  empresa: {
    gratuito: 1,        // 1 comunidad en plan gratuito
    basico: 3,          // 3 comunidades en plan básico
    premium: 5          // 5 comunidades en plan premium
  },
  parque_industrial: {
    gratuito: 1,
    basico: 3,
    premium: 5
  }
};
```

### **Acceso a Información Personal**
```javascript
// Solo plan PREMIUM puede ver información completa
const PERSONAL_INFO_FIELDS = [
  'phone',              // Teléfono
  'email',              // Email
  'address',            // Dirección
  'linkedinUrl',        // LinkedIn
  'websiteUrl',         // Sitio web
  'employeesCount',     // Número de empleados
  'representative'      // Representante legal
];
```

### **Restricciones de Chat**
```javascript
// Plan GRATUITO
const CHAT_RESTRICTIONS = {
  gratuito: {
    canChatWith: ['super_admin'],     // Solo con administradores
    maxChats: 3,                      // Máximo 3 chats activos
    features: ['text']                // Solo mensajes de texto
  },
  basico: {
    canChatWith: ['all'],             // Con todos los usuarios
    maxChats: 20,                     // Máximo 20 chats activos
    features: ['text', 'files']       // Texto y archivos
  },
  premium: {
    canChatWith: ['all'],             // Sin restricciones
    maxChats: 'unlimited',            // Chats ilimitados
    features: ['text', 'files', 'video'] // Todas las funcionalidades
  }
};
```

## 📊 **Validaciones y Controles**

### **Validación de Límites**
```javascript
// Verificar límite de comunidades antes de crear
const userCommunitiesCount = await Community.count({
  where: { creatorId: userId, isActive: true }
});

const limit = COMMUNITY_LIMITS[userRole][userPlan];
if (userCommunitiesCount >= limit) {
  throw new Error('Community creation limit reached for your plan');
}
```

### **Control de Acceso a Endpoints**
```javascript
// Endpoints protegidos por plan
router.post('/communities', 
  authenticateToken,
  requirePlan(['basico', 'premium']),  // Requiere plan BÁSICO+
  checkCreationLimits('communities'),
  communityController.createCommunity
);

router.get('/users/:id/personal-info',
  authenticateToken,
  requirePlan(['premium']),            // Requiere plan PREMIUM
  userController.getPersonalInfo
);
```

## 🔄 **Flujo de Actualización de Plan**

### **Proceso Completo**
1. **Usuario solicita cambio** → `PATCH /plan/update`
2. **Sistema valida plan** → Verificar disponibilidad
3. **Crear suscripción** → Generar proceso de pago
4. **Redirigir a pago** → MercadoPago/Stripe
5. **Webhook confirma pago** → Activar nuevo plan
6. **Actualizar permisos** → Aplicar nuevas funcionalidades

### **Estados de Transición**
```javascript
const PLAN_TRANSITIONS = {
  gratuito: ['basico', 'premium'],     // Puede subir a cualquier plan
  basico: ['premium'],                 // Solo puede subir a premium
  premium: []                          // No puede cambiar (máximo plan)
};
```

## 📈 **Integración con Sistema de Pagos**

### **Creación de Preferencia de Pago**
```javascript
// Generar pago para cambio de plan
const preference = await mercadoPagoService.createPlanPreference({
  userId,
  planId,
  amount: planPrice,
  description: `Upgrade to ${planName}`
});
```

### **Activación Automática**
```javascript
// Webhook procesa pago aprobado
if (paymentStatus === 'approved') {
  await userService.updateUserPlan(userId, newPlan);
  await subscriptionService.activateSubscription(subscriptionId);
  await emailService.sendPlanUpgradeConfirmation(user, newPlan);
}
```

## 🎯 **Casos de Uso**

### **Empresa Gratuita → Básico**
```javascript
// Empresa en plan gratuito quiere crear segunda comunidad
POST /communities
// → Error: "Community creation limit reached"

// Actualizar a plan básico
PATCH /plan/update { "newPlan": "basico" }
// → Redirige a pago

// Después del pago exitoso
POST /communities
// → ✅ Comunidad creada exitosamente
```

### **Usuario Básico → Premium**
```javascript
// Usuario básico intenta ver teléfono de otro usuario
GET /users/123/profile
// → Respuesta sin campos de información personal

// Actualizar a plan premium
PATCH /plan/update { "newPlan": "premium" }
// → Proceso de pago

// Después del upgrade
GET /users/123/profile
// → ✅ Respuesta con información personal completa
```

## 🔧 **Configuración**

### **Variables de Entorno**
```env
PLAN_ENFORCEMENT_ENABLED=true
DEFAULT_USER_PLAN=gratuito
PLAN_GRACE_PERIOD_DAYS=7
COMMUNITY_LIMITS_ENABLED=true
```

### **Configuración de Planes**
```javascript
const PLAN_CONFIG = {
  gratuito: {
    price: 0,
    features: {
      communities: false,
      personalInfo: false,
      maxCommunities: 0,
      chatRestricted: true
    }
  },
  basico: {
    price: 5000,  // ARS
    features: {
      communities: true,
      personalInfo: false,
      maxCommunities: 3,
      chatRestricted: false
    }
  },
  premium: {
    price: 15000, // ARS
    features: {
      communities: true,
      personalInfo: true,
      maxCommunities: 5,
      chatRestricted: false
    }
  }
};
```

## 📊 **Monitoreo y Métricas**

### **Métricas de Planes**
- Distribución de usuarios por plan
- Tasa de conversión gratuito → pago
- Retención por tipo de plan
- Uso de funcionalidades premium

### **Alertas**
- Usuario alcanza límite de funcionalidad
- Intento de acceso no autorizado
- Falla en proceso de upgrade
- Problema con validación de plan

## 🎁 **Beneficios del Sistema**

### **Para el Negocio**
- ✅ Monetización escalable
- ✅ Control granular de funcionalidades
- ✅ Incentivo para upgrades
- ✅ Métricas de conversión

### **Para Usuarios**
- ✅ Acceso progresivo a funcionalidades
- ✅ Transparencia en limitaciones
- ✅ Proceso de upgrade sencillo
- ✅ Valor claro por cada plan

Este sistema de planes proporciona control completo sobre el acceso a funcionalidades basado en el plan de pago del usuario.