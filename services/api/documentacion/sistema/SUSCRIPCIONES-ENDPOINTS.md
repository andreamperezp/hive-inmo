# APIA Backend - Endpoints de Suscripciones

## 📋 Índice
- [Planes (Público)](#planes-público)
- [Suscripciones (Usuario)](#suscripciones-usuario)
- [Gestión de Planes (Admin)](#gestión-de-planes-admin)

---

## 🌍 Planes (Público)

### GET /api/v1/plans
Listar planes de suscripción activos.

**Autenticación:** No requerida

**Response 200:**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440100",
    "name": "Plan Básico",
    "key": "basic",
    "price": "5000.00",
    "currency": "ARS",
    "durationDays": 30,
    "features": {
      "maxAds": 3,
      "adDuration": 7,
      "priority": "low",
      "analytics": false,
      "support": "email"
    }
  },
  {
    "id": "550e8400-e29b-41d4-a716-446655440101",
    "name": "Plan Medio",
    "key": "medium",
    "price": "10000.00",
    "currency": "ARS",
    "durationDays": 30,
    "features": {
      "maxAds": 10,
      "adDuration": 30,
      "priority": "medium",
      "analytics": true,
      "support": "priority_email"
    }
  }
]
```

---

### GET /api/v1/plans/:id
Obtener detalle de un plan específico.

**Autenticación:** No requerida

**Parámetros:**
- `id` (UUID) - ID del plan

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440100",
  "name": "Plan Básico",
  "key": "basic",
  "price": "5000.00",
  "currency": "ARS",
  "durationDays": 30,
  "priority": 1,
  "features": {
    "maxAds": 3,
    "adDuration": 7,
    "priority": "low",
    "analytics": false,
    "support": "email"
  },
  "isActive": true
}
```

**Response 404:**
```json
{
  "error": "Not Found",
  "message": "Plan not found"
}
```

---

## 👤 Suscripciones (Usuario)

### POST /api/v1/subscriptions
Crear nueva suscripción (inicia proceso de pago).

**Autenticación:** Requerida (Bearer token)

**Request Body:**
```json
{
  "planId": "550e8400-e29b-41d4-a716-446655440100"
}
```

**Response 201:**
```json
{
  "subscriptionId": "650e8400-e29b-41d4-a716-446655440200",
  "planName": "Plan Básico",
  "price": "5000.00",
  "currency": "ARS",
  "durationDays": 30
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "User already has active subscription"
}
```

**Response 422:**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": ["Plan ID is required", "Invalid plan ID format"]
}
```

---

### GET /api/v1/subscriptions/me
Obtener suscripción activa del usuario.

**Autenticación:** Requerida

**Response 200:**
```json
{
  "id": "650e8400-e29b-41d4-a716-446655440200",
  "status": "active",
  "startDate": "2025-01-28T00:00:00.000Z",
  "endDate": "2025-02-27T00:00:00.000Z",
  "autoRenew": false,
  "plan": {
    "id": "550e8400-e29b-41d4-a716-446655440100",
    "name": "Plan Básico",
    "key": "basic",
    "features": {
      "maxAds": 3,
      "adDuration": 7,
      "priority": "low",
      "analytics": false
    }
  }
}
```

**Response 404:**
```json
{
  "error": "Not Found",
  "message": "No active subscription found"
}
```

---

### GET /api/v1/subscriptions/me/history
Obtener historial de suscripciones.

**Autenticación:** Requerida

**Query Parameters:**
- `page` (number, default: 1)
- `limit` (number, default: 10, max: 100)

**Response 200:**
```json
{
  "data": [
    {
      "id": "650e8400-e29b-41d4-a716-446655440200",
      "status": "active",
      "startDate": "2025-01-28T00:00:00.000Z",
      "endDate": "2025-02-27T00:00:00.000Z",
      "plan": {
        "name": "Plan Básico",
        "key": "basic",
        "price": "5000.00",
        "currency": "ARS"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "pages": 1
  }
}
```

---

### PATCH /api/v1/subscriptions/me/cancel
Cancelar auto-renovación de suscripción.

**Autenticación:** Requerida

**Response 200:**
```json
{
  "message": "Auto-renewal cancelled successfully",
  "endDate": "2025-02-27T00:00:00.000Z"
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "No active subscription found"
}
```

---

## 🔧 Gestión de Planes (Admin)

### POST /api/v1/admin/plans
Crear nuevo plan de suscripción.

**Autenticación:** Requerida (super_admin)

**Request Body:**
```json
{
  "name": "Plan Premium",
  "key": "premium",
  "price": 15000,
  "currency": "ARS",
  "durationDays": 30,
  "priority": 4,
  "features": {
    "maxAds": 20,
    "adDuration": 60,
    "priority": "high",
    "analytics": true,
    "support": "phone_email",
    "featured": true
  }
}
```

**Response 201:**
```json
{
  "id": "750e8400-e29b-41d4-a716-446655440300",
  "name": "Plan Premium",
  "key": "premium",
  "price": "15000.00",
  "currency": "ARS",
  "durationDays": 30,
  "priority": 4,
  "features": {
    "maxAds": 20,
    "adDuration": 60,
    "priority": "high",
    "analytics": true,
    "support": "phone_email",
    "featured": true
  },
  "isActive": true
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "Plan key already exists"
}
```

---

### GET /api/v1/admin/plans
Listar todos los planes (incluye inactivos).

**Autenticación:** Requerida (super_admin)

**Query Parameters:**
- `includeInactive` (boolean, default: false)

**Response 200:**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440100",
    "name": "Plan Básico",
    "key": "basic",
    "price": "5000.00",
    "currency": "ARS",
    "durationDays": 30,
    "priority": 1,
    "features": {...},
    "isActive": true
  }
]
```

---

### PATCH /api/v1/admin/plans/:id
Actualizar plan existente.

**Autenticación:** Requerida (super_admin)

**Request Body:**
```json
{
  "name": "Plan Básico Actualizado",
  "price": 6000,
  "features": {
    "maxAds": 5,
    "adDuration": 10
  }
}
```

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440100",
  "name": "Plan Básico Actualizado",
  "price": "6000.00",
  "features": {
    "maxAds": 5,
    "adDuration": 10
  }
}
```

---

### DELETE /api/v1/admin/plans/:id
Desactivar plan (soft delete).

**Autenticación:** Requerida (super_admin)

**Response 200:**
```json
{
  "message": "Plan deactivated successfully"
}
```

**Response 404:**
```json
{
  "error": "Not Found",
  "message": "Plan not found"
}
```

---

## 📊 Características de Planes

### Estructura de Features
```json
{
  "maxAds": -1,           // -1 = ilimitado, número = límite
  "adDuration": 90,       // Días de duración del anuncio
  "priority": "high",     // low, medium, high
  "analytics": true,      // Acceso a analytics
  "support": "phone_email", // email, priority_email, phone_email
  "featured": true        // Anuncios destacados
}
```

### Niveles de Planes
- **basic** (priority: 1) - Plan básico
- **medium** (priority: 2) - Plan medio
- **full** (priority: 3) - Plan completo

---

## 🔒 Middleware de Verificación

### requireSubscription(minPlanKey)
Verifica que el usuario tenga suscripción activa con nivel mínimo.

**Uso:**
```javascript
router.post('/premium-feature', 
  authenticateToken, 
  requireSubscription('medium'), 
  controller.method
);
```

**Response 403:**
```json
{
  "error": "Forbidden",
  "message": "Plan medium or higher required",
  "currentPlan": "basic"
}
```

---

## ⏰ Automatización

### Job de Verificación
- **Frecuencia:** Diario a las 00:00 (Argentina)
- **Función:** Marcar suscripciones expiradas como 'expired'
- **Logging:** Cantidad de suscripciones expiradas

---

## 📝 Notas Importantes

1. **Estados de Suscripción:**
   - `pending` - Esperando pago
   - `active` - Activa y válida
   - `expired` - Expirada
   - `cancelled` - Cancelada por usuario

2. **Monedas Soportadas:**
   - ARS (Peso Argentino)
   - USD (Dólar Estadounidense)

3. **Validaciones:**
   - Plan debe estar activo para crear suscripción
   - Usuario solo puede tener 1 suscripción activa
   - Fechas se calculan automáticamente al activar
