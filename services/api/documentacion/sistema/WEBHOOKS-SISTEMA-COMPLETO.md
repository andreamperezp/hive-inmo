# APIA Backend - Sistema de Webhooks Completo

## 🎯 **Descripción General**

Sistema completo de webhooks para integración con servicios externos, especialmente MercadoPago, y comunicación entre microservicios del ecosistema APIA.

## 🔗 **Endpoints de Webhooks**

### POST `/api/v1/webhooks/mercadopago`
**Descripción:** Webhook principal para notificaciones de MercadoPago

**Headers:** 
- `x-signature` - Firma de seguridad de MercadoPago
- `x-request-id` - ID único de la notificación

**Datos de entrada:**
```json
{
  "id": "12345678",
  "live_mode": true,
  "type": "payment",
  "date_created": "2025-01-28T10:30:45.000-04:00",
  "application_id": "123456789",
  "user_id": "987654321",
  "version": 1,
  "api_version": "v1",
  "action": "payment.updated",
  "data": {
    "id": "ext-payment-123456"
  }
}
```

**Respuestas:**
- `200` - Webhook procesado exitosamente
- `400` - Datos de webhook inválidos
- `401` - Firma de webhook inválida
- `409` - Webhook ya procesado (idempotencia)

---

### POST `/api/v1/webhooks/ads-payment`
**Descripción:** Webhook específico para pagos de anuncios desde microservicio ADS

**Headers:** 
- `x-api-key` - API Key del microservicio ADS
- `x-webhook-signature` - Firma de seguridad

**Datos de entrada:**
```json
{
  "eventType": "ad.payment.required",
  "adId": "650e8400-e29b-41d4-a716-446655440500",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "amount": 2500,
  "currency": "ARS",
  "adData": {
    "title": "Anuncio de Producto Industrial",
    "category": "industrial",
    "duration": 7,
    "targetAudience": "empresas"
  },
  "timestamp": "2025-01-28T10:30:45.123Z"
}
```

**Respuestas:**
- `200` - Pago de anuncio procesado
- `400` - Datos inválidos
- `401` - API Key inválida
- `422` - Error de validación

---

### POST `/api/v1/webhooks/subscription-expired`
**Descripción:** Webhook para notificar suscripciones expiradas

**Datos de entrada:**
```json
{
  "eventType": "subscription.expired",
  "subscriptionId": "750e8400-e29b-41d4-a716-446655440300",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "planKey": "basico",
  "expiredAt": "2025-01-28T00:00:00.000Z",
  "gracePeriodDays": 7
}
```

**Respuestas:**
- `200` - Expiración procesada
- `404` - Suscripción no encontrada

---

## 🔐 **Seguridad de Webhooks**

### **Validación de Firmas**
```javascript
// Validación de firma MercadoPago
const validateMercadoPagoSignature = (payload, signature, secret) => {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
};

// Validación de API Key para microservicios
const validateApiKey = (providedKey, expectedKey) => {
  return crypto.timingSafeEqual(
    Buffer.from(providedKey),
    Buffer.from(expectedKey)
  );
};
```

### **Idempotencia**
```javascript
// Prevenir procesamiento duplicado
const processedWebhook = await ProcessedWebhook.findOne({
  where: { 
    webhookId: req.body.id,
    source: 'mercadopago'
  }
});

if (processedWebhook) {
  return res.status(409).json({
    message: 'Webhook already processed',
    processedAt: processedWebhook.createdAt
  });
}
```

## 📊 **Tipos de Eventos Soportados**

### **MercadoPago Events**
```javascript
const MERCADOPAGO_EVENTS = {
  'payment.created': 'Pago creado',
  'payment.updated': 'Pago actualizado',
  'payment.approved': 'Pago aprobado',
  'payment.rejected': 'Pago rechazado',
  'payment.cancelled': 'Pago cancelado',
  'payment.refunded': 'Pago reembolsado',
  'subscription.created': 'Suscripción creada',
  'subscription.updated': 'Suscripción actualizada'
};
```

### **Internal Events**
```javascript
const INTERNAL_EVENTS = {
  'ad.payment.required': 'Pago de anuncio requerido',
  'ad.payment.confirmed': 'Pago de anuncio confirmado',
  'subscription.expired': 'Suscripción expirada',
  'user.plan.changed': 'Plan de usuario cambiado',
  'community.created': 'Comunidad creada',
  'notification.sent': 'Notificación enviada'
};
```

## 🔄 **Procesamiento de Webhooks**

### **Dispatcher Pattern**
```javascript
class WebhookProcessor {
  async processWebhook(eventType, data) {
    switch (eventType) {
      case 'payment.approved':
        return await this.handlePaymentApproved(data);
      
      case 'payment.rejected':
        return await this.handlePaymentRejected(data);
      
      case 'ad.payment.required':
        return await this.handleAdPaymentRequired(data);
      
      case 'subscription.expired':
        return await this.handleSubscriptionExpired(data);
      
      default:
        throw new Error(`Unsupported event type: ${eventType}`);
    }
  }

  async handlePaymentApproved(data) {
    const payment = await Payment.findOne({
      where: { externalId: data.id }
    });

    if (payment) {
      await payment.update({ status: 'approved' });
      
      if (payment.paymentType === 'subscription') {
        await subscriptionService.activateSubscription(payment.referenceId);
      } else if (payment.paymentType === 'ad_creation') {
        await this.notifyAdsService(payment);
      }
    }
  }
}
```

### **Error Handling**
```javascript
const webhookErrorHandler = async (error, req, res, next) => {
  // Log error para debugging
  console.error('Webhook Error:', {
    error: error.message,
    stack: error.stack,
    body: req.body,
    headers: req.headers
  });

  // Responder según tipo de error
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Invalid webhook data',
      message: error.message
    });
  }

  if (error.message === 'Invalid signature') {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid webhook signature'
    });
  }

  // Error genérico
  res.status(500).json({
    error: 'Webhook processing failed',
    message: 'Internal server error'
  });
};
```

## 🔄 **Retry Logic**

### **Configuración de Reintentos**
```javascript
const RETRY_CONFIG = {
  maxRetries: 3,
  retryDelays: [1000, 5000, 15000], // 1s, 5s, 15s
  retryableErrors: [
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND'
  ]
};

const processWebhookWithRetry = async (webhookData, retryCount = 0) => {
  try {
    return await processWebhook(webhookData);
  } catch (error) {
    if (retryCount < RETRY_CONFIG.maxRetries && 
        RETRY_CONFIG.retryableErrors.includes(error.code)) {
      
      const delay = RETRY_CONFIG.retryDelays[retryCount];
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return processWebhookWithRetry(webhookData, retryCount + 1);
    }
    
    throw error;
  }
};
```

## 📈 **Monitoreo y Logging**

### **Webhook Metrics**
```javascript
const webhookMetrics = {
  total: 0,
  successful: 0,
  failed: 0,
  bySource: {
    mercadopago: 0,
    ads_service: 0,
    internal: 0
  },
  byEventType: {},
  avgProcessingTime: 0
};

const logWebhookMetrics = (source, eventType, success, duration) => {
  webhookMetrics.total++;
  webhookMetrics.bySource[source]++;
  webhookMetrics.byEventType[eventType] = 
    (webhookMetrics.byEventType[eventType] || 0) + 1;
  
  if (success) {
    webhookMetrics.successful++;
  } else {
    webhookMetrics.failed++;
  }
  
  // Calcular tiempo promedio
  webhookMetrics.avgProcessingTime = 
    (webhookMetrics.avgProcessingTime + duration) / 2;
};
```

### **Structured Logging**
```javascript
const logWebhookEvent = (eventType, data, result) => {
  console.log({
    type: 'WEBHOOK_PROCESSED',
    timestamp: new Date().toISOString(),
    eventType,
    source: data.source || 'unknown',
    success: result.success,
    duration: result.duration,
    webhookId: data.id,
    userId: data.userId,
    error: result.error || null
  });
};
```

## 🔧 **Configuración**

### **Variables de Entorno**
```env
# MercadoPago
MERCADOPAGO_WEBHOOK_SECRET=your_webhook_secret_here
MERCADOPAGO_ACCESS_TOKEN=your_access_token_here

# Microservicios
ADS_SERVICE_API_KEY=your_ads_api_key_here
CHAT_SERVICE_API_KEY=your_chat_api_key_here

# Webhook Settings
WEBHOOK_TIMEOUT_MS=30000
WEBHOOK_MAX_RETRIES=3
WEBHOOK_RETRY_DELAY_MS=5000
```

### **Rate Limiting**
```javascript
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // 100 webhooks por minuto por IP
  message: {
    error: 'Too Many Requests',
    message: 'Webhook rate limit exceeded'
  }
});

router.use('/webhooks', webhookLimiter);
```

## 🎯 **Integración con Microservicios**

### **Notificación a ADS Service**
```javascript
const notifyAdsService = async (paymentData) => {
  try {
    const response = await fetch(`${ADS_SERVICE_URL}/internal/payments/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ADS_SERVICE_API_KEY
      },
      body: JSON.stringify({
        adId: paymentData.adId,
        paymentId: paymentData.id,
        status: 'confirmed',
        amount: paymentData.amount,
        timestamp: new Date().toISOString()
      })
    });

    if (!response.ok) {
      throw new Error(`ADS Service responded with ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to notify ADS service:', error);
    throw error;
  }
};
```

### **Webhook Salientes**
```javascript
const sendWebhookToService = async (serviceUrl, eventData, apiKey) => {
  const signature = crypto
    .createHmac('sha256', apiKey)
    .update(JSON.stringify(eventData))
    .digest('hex');

  return await fetch(serviceUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-webhook-signature': signature,
      'x-timestamp': Date.now().toString()
    },
    body: JSON.stringify(eventData)
  });
};
```

## 📊 **Dashboard de Webhooks**

### **Métricas en Tiempo Real**
- Total de webhooks procesados
- Tasa de éxito/fallo
- Tiempo promedio de procesamiento
- Webhooks por fuente
- Eventos más frecuentes

### **Alertas**
- Tasa de fallo > 5%
- Tiempo de procesamiento > 30s
- Webhook signature inválida
- Servicio externo no disponible

## 🎁 **Beneficios del Sistema**

### **Para Integraciones**
- ✅ Procesamiento confiable de eventos
- ✅ Idempotencia garantizada
- ✅ Retry automático en fallos
- ✅ Monitoreo completo

### **Para Desarrollo**
- ✅ Debugging facilitado
- ✅ Logs estructurados
- ✅ Métricas detalladas
- ✅ Testing simplificado

Este sistema de webhooks proporciona una base sólida para integraciones externas y comunicación entre microservicios.