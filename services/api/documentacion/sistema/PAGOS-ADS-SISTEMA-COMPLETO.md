# hive Backend - Sistema de Pagos de Anuncios Completo

## 🎯 **Descripción General**

Sistema completo de pagos para anuncios publicitarios con integración directa entre el backend principal y el microservicio de ADS, incluyendo procesamiento automático via webhooks.

## 💳 **Endpoints de Pagos de Anuncios**

### POST `/api/v1/ads/payments/create`
**Descripción:** Crear pago para anuncio desde microservicio ADS

**Headers:** 
- `x-api-key` - API Key del microservicio ADS
- `Content-Type: application/json`

**Datos de entrada:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "adId": "650e8400-e29b-41d4-a716-446655440500",
  "amount": 2500,
  "currency": "ARS",
  "adData": {
    "title": "Anuncio de Producto Industrial",
    "description": "Promoción de maquinaria industrial",
    "category": "industrial",
    "duration": 7,
    "targetAudience": "empresas",
    "imageUrl": "https://bucket.s3.amazonaws.com/ad-image.jpg"
  },
  "paymentMethod": "mercadopago"
}
```

**Respuestas:**
- `201` - Pago creado exitosamente
- `400` - Datos inválidos o usuario sin permisos
- `401` - API Key inválida
- `422` - Errores de validación

**Ejemplo de respuesta:**
```json
{
  "paymentId": "850e8400-e29b-41d4-a716-446655440600",
  "status": "pending",
  "amount": 2500,
  "currency": "ARS",
  "paymentUrl": "https://checkout.mercadopago.com/v1/redirect?pref_id=123456789",
  "externalReference": "ad_650e8400-e29b-41d4-a716-446655440500",
  "expiresAt": "2025-01-29T10:30:45.123Z",
  "adData": {
    "title": "Anuncio de Producto Industrial",
    "duration": 7,
    "category": "industrial"
  }
}
```

---

### GET `/api/v1/ads/payments/:adId/status`
**Descripción:** Obtener estado de pago de un anuncio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `adId` - UUID del anuncio

**Respuestas:**
- `200` - Estado del pago
- `404` - Anuncio no encontrado
- `403` - No autorizado

**Ejemplo de respuesta:**
```json
{
  "adId": "650e8400-e29b-41d4-a716-446655440500",
  "paymentStatus": "approved",
  "paymentId": "850e8400-e29b-41d4-a716-446655440600",
  "amount": 2500,
  "currency": "ARS",
  "paidAt": "2025-01-28T11:15:30.456Z",
  "adStatus": "active",
  "expiresAt": "2025-02-04T11:15:30.456Z"
}
```

---

### POST `/api/v1/internal/ads/payments/confirm`
**Descripción:** Endpoint interno para confirmar pago desde webhook

**Headers:** 
- `x-api-key` - API Key interna
- `Content-Type: application/json`

**Datos de entrada:**
```json
{
  "paymentId": "850e8400-e29b-41d4-a716-446655440600",
  "externalId": "mp-payment-123456",
  "status": "approved",
  "paidAmount": 2500,
  "paidAt": "2025-01-28T11:15:30.456Z",
  "paymentMethod": "credit_card",
  "transactionId": "txn_789012345"
}
```

**Respuestas:**
- `200` - Pago confirmado y notificado a ADS
- `404` - Pago no encontrado
- `400` - Estado inválido

---

## 🔄 **Flujo Completo de Pago**

### **1. Creación de Anuncio en ADS Service**
```javascript
// Microservicio ADS crea anuncio
const adData = {
  title: "Anuncio Industrial",
  userId: "550e8400-e29b-41d4-a716-446655440001",
  duration: 7,
  amount: 2500
};

// ADS Service llama al backend principal
const paymentResponse = await fetch(`${BACKEND_URL}/api/v1/ads/payments/create`, {
  method: 'POST',
  headers: {
    'x-api-key': ADS_API_KEY,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(adData)
});
```

### **2. Procesamiento en Backend Principal**
```javascript
// Backend crea preferencia de MercadoPago
const preference = await mercadoPagoService.createAdPreference({
  userId,
  adId,
  amount,
  adData
});

// Crear registro de pago
const payment = await Payment.create({
  userId,
  paymentType: 'ad_creation',
  referenceId: adId,
  amount,
  currency: 'ARS',
  externalReference: `ad_${adId}`,
  status: 'pending',
  externalId: preference.id
});
```

### **3. Usuario Completa Pago**
```javascript
// Usuario es redirigido a MercadoPago
// Completa el pago con tarjeta/transferencia
// MercadoPago envía webhook al backend
```

### **4. Procesamiento de Webhook**
```javascript
// Webhook de MercadoPago procesado
const webhookData = {
  type: 'payment',
  action: 'payment.updated',
  data: { id: 'mp-payment-123456' }
};

// Backend actualiza estado del pago
await payment.update({
  status: 'approved',
  paidAt: new Date(),
  transactionId: webhookData.transactionId
});
```

### **5. Notificación a ADS Service**
```javascript
// Backend notifica a ADS Service automáticamente
const adsNotification = await fetch(`${ADS_SERVICE_URL}/internal/payments/confirm`, {
  method: 'POST',
  headers: {
    'x-api-key': ADS_INTERNAL_API_KEY,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    adId: payment.referenceId,
    paymentId: payment.id,
    status: 'confirmed',
    amount: payment.amount,
    paidAt: payment.paidAt
  })
});

// ADS Service activa el anuncio
```

## 💰 **Precios y Configuración**

### **Estructura de Precios**
```javascript
const AD_PRICING = {
  categories: {
    industrial: {
      basePrice: 2500,      // ARS por semana
      multipliers: {
        duration_7: 1.0,     // 1 semana
        duration_14: 1.8,    // 2 semanas (10% descuento)
        duration_30: 3.5     // 1 mes (15% descuento)
      }
    },
    commercial: {
      basePrice: 2000,
      multipliers: {
        duration_7: 1.0,
        duration_14: 1.8,
        duration_30: 3.5
      }
    },
    services: {
      basePrice: 1500,
      multipliers: {
        duration_7: 1.0,
        duration_14: 1.8,
        duration_30: 3.5
      }
    }
  },
  features: {
    premium_placement: 500,  // Ubicación premium
    highlighted: 300,        // Destacado
    featured: 800           // Anuncio destacado
  }
};
```

### **Cálculo de Precio**
```javascript
const calculateAdPrice = (category, duration, features = []) => {
  const categoryPricing = AD_PRICING.categories[category];
  if (!categoryPricing) {
    throw new Error('Invalid category');
  }

  const basePrice = categoryPricing.basePrice;
  const durationMultiplier = categoryPricing.multipliers[`duration_${duration}`] || 1.0;
  
  let totalPrice = basePrice * durationMultiplier;
  
  // Agregar precio de features adicionales
  features.forEach(feature => {
    if (AD_PRICING.features[feature]) {
      totalPrice += AD_PRICING.features[feature];
    }
  });
  
  return Math.round(totalPrice);
};
```

## 🔐 **Seguridad y Validaciones**

### **Validación de API Key**
```javascript
const validateAdsApiKey = (req, res, next) => {
  const providedKey = req.headers['x-api-key'];
  const expectedKey = process.env.ADS_SERVICE_API_KEY;
  
  if (!providedKey || providedKey !== expectedKey) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid API key'
    });
  }
  
  next();
};
```

### **Validación de Usuario**
```javascript
const validateUserCanCreateAd = async (userId) => {
  const user = await User.findByPk(userId, {
    include: [{ model: Role, as: 'role' }]
  });
  
  if (!user) {
    throw new Error('User not found');
  }
  
  // Solo empresas y parques pueden crear anuncios
  if (!['empresa', 'parque_industrial'].includes(user.role.key)) {
    throw new Error('Only businesses can create ads');
  }
  
  // Verificar plan de pago (requiere BÁSICO+)
  if (user.planActual === 'gratuito') {
    throw new Error('Paid plan required for ad creation');
  }
  
  return user;
};
```

### **Validación de Datos de Anuncio**
```javascript
const validateAdData = (adData) => {
  const errors = [];
  
  if (!adData.title || adData.title.length < 5 || adData.title.length > 100) {
    errors.push('Title must be between 5 and 100 characters');
  }
  
  if (!adData.description || adData.description.length < 20 || adData.description.length > 500) {
    errors.push('Description must be between 20 and 500 characters');
  }
  
  const validCategories = ['industrial', 'commercial', 'services'];
  if (!validCategories.includes(adData.category)) {
    errors.push('Invalid category');
  }
  
  const validDurations = [7, 14, 30];
  if (!validDurations.includes(adData.duration)) {
    errors.push('Invalid duration');
  }
  
  if (errors.length > 0) {
    throw new ValidationError('Invalid ad data', errors);
  }
};
```

## 📊 **Monitoreo y Métricas**

### **Métricas de Pagos de Anuncios**
```javascript
const adPaymentMetrics = {
  totalPayments: 0,
  successfulPayments: 0,
  failedPayments: 0,
  totalRevenue: 0,
  byCategory: {
    industrial: { count: 0, revenue: 0 },
    commercial: { count: 0, revenue: 0 },
    services: { count: 0, revenue: 0 }
  },
  byDuration: {
    7: { count: 0, revenue: 0 },
    14: { count: 0, revenue: 0 },
    30: { count: 0, revenue: 0 }
  },
  avgProcessingTime: 0
};
```

### **Dashboard de Anuncios**
- Total de anuncios pagados
- Revenue por categoría
- Conversión de pagos
- Anuncios activos vs expirados
- Performance por duración

## 🔄 **Estados de Pago**

### **Ciclo de Vida del Pago**
```javascript
const PAYMENT_STATES = {
  pending: 'Esperando pago del usuario',
  processing: 'Procesando pago en MercadoPago',
  approved: 'Pago aprobado, anuncio activado',
  rejected: 'Pago rechazado por MercadoPago',
  cancelled: 'Pago cancelado por usuario',
  refunded: 'Pago reembolsado',
  expired: 'Pago expirado sin completar'
};
```

### **Transiciones Válidas**
```javascript
const VALID_TRANSITIONS = {
  pending: ['processing', 'cancelled', 'expired'],
  processing: ['approved', 'rejected'],
  approved: ['refunded'],
  rejected: ['pending'], // Permitir reintento
  cancelled: [],
  refunded: [],
  expired: ['pending'] // Permitir reintento
};
```

## 🎯 **Integración con Microservicio ADS**

### **Endpoints del ADS Service**
```javascript
// ADS Service debe implementar estos endpoints

// Confirmar pago y activar anuncio
POST /internal/payments/confirm
{
  "adId": "uuid",
  "paymentId": "uuid", 
  "status": "confirmed",
  "amount": 2500,
  "paidAt": "2025-01-28T11:15:30.456Z"
}

// Notificar expiración de anuncio
POST /internal/ads/expire
{
  "adId": "uuid",
  "expiredAt": "2025-02-04T11:15:30.456Z",
  "reason": "payment_expired"
}
```

### **Comunicación Bidireccional**
```javascript
// Backend → ADS Service
const notifyAdsService = async (eventType, data) => {
  return await fetch(`${ADS_SERVICE_URL}/internal/${eventType}`, {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ADS_INTERNAL_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
};

// ADS Service → Backend
const requestPayment = async (adData) => {
  return await fetch(`${BACKEND_URL}/api/v1/ads/payments/create`, {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ADS_SERVICE_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(adData)
  });
};
```

## 🎁 **Beneficios del Sistema**

### **Para el Negocio**
- ✅ Revenue adicional por anuncios
- ✅ Integración transparente entre servicios
- ✅ Procesamiento automático de pagos
- ✅ Métricas detalladas de performance

### **Para Usuarios**
- ✅ Proceso de pago simplificado
- ✅ Activación automática de anuncios
- ✅ Transparencia en precios
- ✅ Múltiples opciones de pago

### **Para Desarrollo**
- ✅ Separación clara de responsabilidades
- ✅ APIs bien definidas entre servicios
- ✅ Manejo robusto de errores
- ✅ Monitoreo completo del flujo

Este sistema de pagos de anuncios proporciona una integración sólida entre el backend principal y el microservicio de ADS, garantizando un flujo de pago confiable y automatizado.