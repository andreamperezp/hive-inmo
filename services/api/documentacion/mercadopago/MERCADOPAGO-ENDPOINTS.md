# MercadoPago - Documentación de Endpoints

## 🎯 **Endpoints Implementados**

### **1. Crear Pago de Plan**
```http
POST /api/v1/payments/plans/create
```

#### **Descripción**
Crea una preferencia de MercadoPago para pagar un plan de suscripción (Basic, Medium, Full).

#### **Autenticación**
- **Requerida**: Sí
- **Tipo**: Bearer Token (JWT)

#### **Request Body**
```json
{
  "planId": "550e8400-e29b-41d4-a716-446655440001"
}
```

#### **Validaciones**
- `planId`: UUID válido y obligatorio
- Plan debe existir y estar activo
- Usuario no debe tener suscripción activa

#### **Response Success (201)**
```json
{
  "preferenceId": "123456789-abc-def-ghi",
  "initPoint": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=123456789-abc-def-ghi",
  "externalReference": "plan_550e8400-e29b-41d4-a716-446655440002_1640995200000"
}
```

#### **Response Error (422)**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": ["Plan ID is required"]
}
```

#### **Response Error (404)**
```json
{
  "error": "Not Found",
  "message": "Plan not found"
}
```

#### **Ejemplo de Uso**
```javascript
// Frontend
const response = await fetch('/api/v1/payments/plans/create', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    planId: '550e8400-e29b-41d4-a716-446655440001'
  })
});

const { initPoint } = await response.json();
window.location.href = initPoint; // Redirigir a MercadoPago
```

---

### **2. Crear Pago de Anuncio**
```http
POST /api/v1/payments/ads/create
```

#### **Descripción**
Crea una preferencia de MercadoPago para pagar un anuncio publicitario.

#### **Autenticación**
- **Requerida**: Sí
- **Tipo**: Bearer Token (JWT)

#### **Request Body**
```json
{
  "adId": "550e8400-e29b-41d4-a716-446655440003",
  "amount": 5000,
  "adData": {
    "title": "Mi Anuncio Premium",
    "position": 1,
    "dailyMinutes": 80
  }
}
```

#### **Validaciones**
- `adId`: UUID válido y obligatorio
- `amount`: Número positivo obligatorio
- `adData`: Objeto opcional con información del anuncio

#### **Response Success (201)**
```json
{
  "preferenceId": "456789123-def-ghi-jkl",
  "initPoint": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=456789123-def-ghi-jkl",
  "externalReference": "ad_550e8400-e29b-41d4-a716-446655440003_1640995300000"
}
```

#### **Response Error (422)**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": ["Ad ID is required", "Amount must be a positive number"]
}
```

#### **Ejemplo de Uso**
```javascript
// Frontend
const response = await fetch('/api/v1/payments/ads/create', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    adId: '550e8400-e29b-41d4-a716-446655440003',
    amount: 5000,
    adData: {
      title: 'Mi Anuncio Premium'
    }
  })
});

const { initPoint } = await response.json();
window.location.href = initPoint; // Redirigir a MercadoPago
```

---

### **3. Webhook de MercadoPago**
```http
POST /api/v1/payments/webhook
```

#### **Descripción**
Endpoint interno que recibe notificaciones automáticas de MercadoPago cuando cambia el estado de un pago.

#### **Autenticación**
- **Requerida**: No (webhook público)
- **Seguridad**: Validación por external_reference

#### **Request Body (Ejemplo)**
```json
{
  "type": "payment",
  "data": {
    "id": "123456789"
  }
}
```

#### **Procesamiento Automático**
1. **Obtiene datos del pago** desde MercadoPago API
2. **Identifica tipo** por `external_reference`:
   - `plan_*` → Procesa pago de suscripción
   - `ad_*` → Procesa pago de anuncio
3. **Ejecuta acción correspondiente**:
   - **Plan**: Activa suscripción automáticamente
   - **Anuncio**: Notifica a microservicio ADS

#### **Response Success (200)**
```json
{
  "message": "Webhook processed successfully"
}
```

#### **Estados de Pago Procesados**
- `approved` → Pago aprobado, activa servicio
- `rejected` → Pago rechazado, actualiza estado
- `cancelled` → Pago cancelado, actualiza estado

---

## 🔄 **Flujos de Pago Completos**

### **Flujo de Pago de Plan**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant MP as MercadoPago
    participant S as SubscriptionService

    U->>F: Selecciona Plan
    F->>B: POST /payments/plans/create
    B->>MP: Crear preferencia
    MP-->>B: preferenceId + initPoint
    B-->>F: {initPoint, externalReference}
    F->>MP: Redirigir a initPoint
    U->>MP: Realiza pago
    MP->>B: Webhook notification
    B->>S: Activar suscripción
    S-->>B: Suscripción activa
    B-->>MP: 200 OK
```

### **Flujo de Pago de Anuncio**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant MP as MercadoPago
    participant A as ADS Microservice

    U->>F: Confirma anuncio
    F->>B: POST /payments/ads/create
    B->>MP: Crear preferencia
    MP-->>B: preferenceId + initPoint
    B-->>F: {initPoint, externalReference}
    F->>MP: Redirigir a initPoint
    U->>MP: Realiza pago
    MP->>B: Webhook notification
    B->>A: POST /internal/payments/confirm
    A->>A: Asignar slots automáticamente
    A-->>B: Confirmación
    B-->>MP: 200 OK
```

---

## 🔧 **Configuración Técnica**

### **Variables de Entorno Requeridas**
```bash
# MercadoPago
MP_ACCESS_TOKEN=TEST-tu-access-token-real
MP_PUBLIC_KEY=TEST-tu-public-key-real

# URLs
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001
ADS_SERVICE_URL=http://localhost:3003
```

### **Configuración de Webhook en MercadoPago**
- **URL**: `https://tu-dominio.com/api/v1/payments/webhook`
- **Eventos**: `payment` (todos los eventos de payment)
- **Método**: POST

### **External Reference Format**
```javascript
// Planes
"plan_{userId}_{timestamp}"
// Ejemplo: "plan_550e8400-e29b-41d4-a716-446655440002_1640995200000"

// Anuncios  
"ad_{adId}_{timestamp}"
// Ejemplo: "ad_550e8400-e29b-41d4-a716-446655440003_1640995300000"
```

---

## 🧪 **Testing y Ejemplos**

### **Test con cURL - Crear Pago de Plan**
```bash
curl -X POST http://localhost:3001/api/v1/payments/plans/create \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "planId": "550e8400-e29b-41d4-a716-446655440001"
  }'
```

### **Test con cURL - Crear Pago de Anuncio**
```bash
curl -X POST http://localhost:3001/api/v1/payments/ads/create \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "adId": "550e8400-e29b-41d4-a716-446655440003",
    "amount": 5000,
    "adData": {
      "title": "Mi Anuncio Premium"
    }
  }'
```

### **Simular Webhook (Testing)**
```bash
curl -X POST http://localhost:3001/api/v1/payments/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "payment",
    "data": {
      "id": "123456789"
    }
  }'
```

---

## 📊 **Códigos de Respuesta**

| Código | Descripción | Cuándo Ocurre |
|--------|-------------|---------------|
| 201 | Created | Preferencia creada exitosamente |
| 200 | OK | Webhook procesado correctamente |
| 400 | Bad Request | Parámetros inválidos |
| 401 | Unauthorized | Token JWT inválido o faltante |
| 404 | Not Found | Plan o anuncio no encontrado |
| 422 | Validation Error | Datos de entrada inválidos |
| 500 | Internal Server Error | Error interno del servidor |

---

## 🔐 **Seguridad**

### **Validaciones Implementadas**
- **JWT Authentication**: Todos los endpoints requieren token válido
- **UUID Validation**: Validación de formato de IDs
- **Plan Validation**: Verificación de existencia y estado activo
- **Idempotency**: External reference único previene duplicados
- **Input Sanitization**: Validación de todos los campos de entrada

### **Manejo de Errores**
- **Errores de validación**: Respuesta 422 con detalles específicos
- **Errores de autenticación**: Respuesta 401 con mensaje claro
- **Errores de negocio**: Respuestas específicas según el caso
- **Logging**: Registro de todas las operaciones para auditoría

---

## 📈 **Monitoreo**

### **Logs Importantes**
```javascript
// Creación de preferencias
console.log('MP Preference created:', { 
  externalReference, 
  amount, 
  type: 'plan|ad',
  userId 
});

// Procesamiento de webhooks
console.log('Webhook processed:', { 
  externalReference, 
  status, 
  mpPaymentId,
  type: 'plan|ad'
});
```

---