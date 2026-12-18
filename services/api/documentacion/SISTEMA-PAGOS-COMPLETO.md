# Sistema de Pagos APIA - Documentación Completa

## 📋 Índice
1. [Arquitectura General](#arquitectura-general)
2. [Modelos de Base de Datos](#modelos-de-base-de-datos)
3. [Configuración MercadoPago](#configuración-mercadopago)
4. [Endpoints de Pagos](#endpoints-de-pagos)
5. [Sistema de Webhooks](#sistema-de-webhooks)
6. [Pagos de Suscripciones](#pagos-de-suscripciones)
7. [Pagos de Anuncios](#pagos-de-anuncios)
8. [Integración con Microservicio ADS](#integración-con-microservicio-ads)
9. [Administración de Pagos](#administración-de-pagos)
10. [Flujos de Trabajo](#flujos-de-trabajo)

---

## 🏗️ Arquitectura General

### Componentes Principales
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │  MercadoPago    │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (API)         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │ Microservicio   │
                       │ ADS (Node.js)   │
                       └─────────────────┘
```

### Tipos de Pago Soportados
- **Suscripciones/Planes**: Pagos recurrentes para planes de usuario
- **Anuncios**: Pagos únicos para publicidad
- **Upgrades**: Pagos prorrateados para mejoras de plan
- **Transferencias**: Pagos manuales con comprobante

---

## 🗄️ Modelos de Base de Datos

### Tabla `payments` (Pagos Genéricos)
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    payment_type payment_type_enum NOT NULL, -- 'subscription', 'ad_creation'
    reference_id UUID NOT NULL, -- subscription_id o ad_id
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'ARS',
    exchange_rate DECIMAL(10,4),
    payment_method payment_method_enum NOT NULL, -- 'transfer', 'checkout'
    status payment_status_enum DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'expired'
    proof_url TEXT, -- URL del comprobante (para transferencias)
    external_payment_id VARCHAR, -- ID de MercadoPago
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice único para evitar pagos duplicados pendientes
CREATE UNIQUE INDEX unique_pending_payment 
ON payments (user_id, reference_id, payment_type, status) 
WHERE status = 'pending';
```

### Tabla `ad_payments` (Pagos de Anuncios Específicos)
```sql
CREATE TABLE ad_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL CHECK (duration BETWEEN 15 AND 90),
    target_audience JSONB DEFAULT '{}',
    ad_type VARCHAR(50),
    image_url TEXT,
    link_url TEXT,
    call_to_action VARCHAR(100),
    total_price DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'ARS',
    status ad_status_enum DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'expired'
    mercado_pago_id VARCHAR(100),
    approved_at TIMESTAMP,
    ads_service_id VARCHAR(100), -- ID del anuncio en microservicio ADS
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_ad_payments_mercado_pago_id ON ad_payments (mercado_pago_id);
```

### Tabla `payment_proofs` (Comprobantes)
```sql
CREATE TABLE payment_proofs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id),
    file_url TEXT NOT NULL,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## ⚙️ Configuración MercadoPago

### Variables de Entorno Requeridas
```env
# MercadoPago
MP_ACCESS_TOKEN=TEST-1234567890-abcdef-ghijklmnop
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001

# Microservicio ADS
ADS_SERVICE_URL=http://localhost:4000
```

### Configuración del Cliente
```javascript
// src/app/config/mercadoPago.js
import { MercadoPagoConfig, Preference, Payment, MerchantOrder } from 'mercadopago';

const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN,
    options: {
        timeout: 5000,
        idempotencyKey: 'mp-client'
    }
});

export const preferenceClient = new Preference(client);
export const paymentClient = new Payment(client);
export const merchantOrderClient = new MerchantOrder(client);

export const MP_CONFIG = {
    WEBHOOK_URL: `${process.env.BACKEND_URL}/api/v1/payments/webhook`,
    PAYMENT_REDIRECT_URLS: {
        PLANS: {
            success: `${process.env.FRONTEND_URL}/planes?status=success`,
            failure: `${process.env.FRONTEND_URL}/planes?status=failure`,
            pending: `${process.env.FRONTEND_URL}/planes?status=pending`
        },
        ADS: {
            success: `${process.env.FRONTEND_URL}/anuncios?status=success`,
            failure: `${process.env.FRONTEND_URL}/anuncios?status=failure`,
            pending: `${process.env.FRONTEND_URL}/anuncios?status=pending`
        }
    }
};
```

---

## 🛣️ Endpoints de Pagos

### Rutas de Usuario
```javascript
// Pagos por transferencia
POST   /api/v1/payments/transfer
POST   /api/v1/payments/:id/proof
GET    /api/v1/payments/me

// Pagos de anuncios (transferencia)
POST   /api/v1/payments/ads
GET    /api/v1/payments/ads/:adId

// Pagos MercadoPago
POST   /api/v1/payments/plans/create
POST   /api/v1/payments/ads/create

// Webhook (sin autenticación)
POST   /api/v1/payments/webhook
GET    /api/v1/payments/webhook/test
```

### Rutas de Administración
```javascript
// Gestión de pagos pendientes
GET    /api/v1/admin/payments/pending
PATCH  /api/v1/admin/payments/:id/approve
PATCH  /api/v1/admin/payments/:id/reject
```

### Ruta de Microservicio ADS
```javascript
// Integración directa con microservicio ADS
POST   /api/v1/ads/payments/create
```

---

## 🔔 Sistema de Webhooks

### Procesamiento Unificado
El sistema maneja múltiples formatos de webhook de MercadoPago:

```javascript
// Formato 1: { type: 'payment', data: { id: '123' } }
// Formato 2: { topic: 'merchant_order', resource: 'url' }
// Formato 3: { action: 'payment.created', data: { id: '123' } }

async processWebhook(payload) {
    let type, dataId;
    
    if (payload.type && payload.data) {
        type = payload.type;
        dataId = payload.data.id;
    } else if (payload.topic && payload.resource) {
        type = payload.topic;
        const resourceMatch = payload.resource.match(/\/(\d+)$/);
        dataId = resourceMatch ? resourceMatch[1] : null;
    }
    
    // Procesar según tipo y external_reference
    if (type === 'payment') {
        const paymentData = await paymentClient.get({ id: dataId });
        const { external_reference } = paymentData;
        
        if (external_reference.startsWith('plan_')) {
            return await this._processPlanPayment(external_reference, ...);
        } else if (external_reference.startsWith('ad_')) {
            return await this._processAdPayment(external_reference, ...);
        } else if (external_reference.startsWith('upgrade_')) {
            return await this._processUpgradePayment(external_reference, ...);
        }
    }
}
```

### External Reference Patterns
- **Planes**: `plan_{userId}_{timestamp}`
- **Anuncios**: `ad_{adId}_{timestamp}`
- **Upgrades**: `upgrade_{subscriptionId}_{timestamp}`
- **Compatibilidad**: `sub_{subscriptionId}` (sistema anterior)

---

## 💳 Pagos de Suscripciones

### Crear Suscripción con Pago
```javascript
// POST /api/v1/subscriptions
{
    "planId": "uuid-plan-id"
}

// Respuesta
{
    "subscriptionId": "uuid-subscription-id",
    "planName": "Plan Básico",
    "price": 5000,
    "currency": "ARS",
    "durationDays": 30,
    "preferenceId": "mp-preference-id",
    "initPoint": "https://www.mercadopago.com.ar/checkout/...",
    "externalReference": "plan_userId_timestamp"
}
```

### Upgrade de Suscripción
```javascript
// POST /api/v1/subscriptions/me/upgrade
{
    "newPlanId": "uuid-new-plan-id"
}

// Respuesta (si requiere pago)
{
    "subscriptionId": "uuid-subscription-id",
    "planName": "Plan Premium",
    "upgradeType": "paid",
    "amount": 2500, // Diferencia prorrateada
    "currency": "ARS",
    "preferenceId": "mp-preference-id",
    "initPoint": "https://www.mercadopago.com.ar/checkout/...",
    "message": "Upgrade payment created successfully"
}
```

### Procesamiento de Webhook de Suscripción
```javascript
async _processPlanPayment(externalRef, status, amount, mpPaymentId) {
    const payment = await Payment.findOne({
        where: { externalPaymentId: externalRef }
    });

    if (status === 'approved') {
        await payment.update({ status: 'approved' });
        
        // Activar suscripción
        await subscriptionService.activateSubscription(payment.referenceId);
        
        return { message: 'Plan activated successfully' };
    }
}
```

---

## 📢 Pagos de Anuncios

### Crear Pago de Anuncio (MercadoPago)
```javascript
// POST /api/v1/payments/ads/create
{
    "adId": "uuid-ad-id",
    "amount": 12000,
    "adData": {
        "title": "Mi Anuncio",
        "duration": 15,
        "currency": "ARS"
    }
}

// Respuesta
{
    "preferenceId": "mp-preference-id",
    "initPoint": "https://www.mercadopago.com.ar/checkout/...",
    "externalReference": "ad_adId_timestamp"
}
```

### Tabla AdPayment vs Payment
- **AdPayment**: Tabla específica para anuncios, sin restricciones de unicidad
- **Payment**: Tabla genérica con restricción `unique_pending_payment`

```javascript
// Crear en AdPayment (sin restricciones)
await AdPayment.create({
    userId,
    title: adData.title,
    duration: adData.duration,
    totalPrice: amount,
    currency: 'ARS',
    status: 'pending',
    mercadoPagoId: preference.id,
    adsServiceId: adId // ID del microservicio ADS
});
```

### Procesamiento de Webhook de Anuncio
```javascript
async _processAdPayment(externalRef, status, amount, mpPaymentId) {
    const [_, adId] = externalRef.split('_');
    
    const adPayment = await AdPayment.findOne({
        where: { adsServiceId: adId }
    });

    if (status === 'approved') {
        await adPayment.update({ 
            status: 'approved',
            approvedAt: new Date()
        });

        // Notificar a microservicio ADS
        await this._notifyAdsService(adPayment);
    }
}
```

---

## 🔗 Integración con Microservicio ADS

### Endpoint Específico para ADS
```javascript
// POST /api/v1/ads/payments/create (sin autenticación)
{
    "adId": "uuid-ad-id",
    "clientId": "uuid-user-id",
    "title": "Título del Anuncio",
    "totalPrice": 12000,
    "currency": "ARS",
    "duration": 15
}

// Respuesta esperada por ADS
{
    "paymentId": "ad_adId_timestamp",
    "mercadoPago": {
        "preferenceId": "mp-preference-id",
        "initPoint": "https://www.mercadopago.com.ar/checkout/...",
        "sandboxInitPoint": "https://www.mercadopago.com.ar/checkout/..."
    }
}
```

### Notificación a ADS tras Pago Aprobado
```javascript
async _notifyAdsService(adPayment) {
    const response = await fetch(`${process.env.ADS_SERVICE_URL}/api/v1/internal/payments/confirm`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Internal-API-Key': 'apia-ads-secret-key-2024'
        },
        body: JSON.stringify({
            external_reference: `ad_${adPayment.adsServiceId}_${adPayment.id}`,
            status: adPayment.status,
            transaction_amount: adPayment.totalPrice,
            id: adPayment.mercadoPagoId
        })
    });
}
```

---

## 👨‍💼 Administración de Pagos

### Listar Pagos Pendientes
```javascript
// GET /api/v1/admin/payments/pending?page=1&limit=10
{
    "data": [
        {
            "id": "payment-uuid",
            "userId": "user-uuid",
            "paymentType": "subscription",
            "amount": 5000,
            "currency": "ARS",
            "status": "pending",
            "created_at": "2025-01-15T10:00:00Z",
            "user": {
                "id": "user-uuid",
                "email": "user@example.com",
                "firstName": "Juan",
                "lastName": "Pérez"
            }
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 10,
        "total": 25,
        "pages": 3
    }
}
```

### Aprobar/Rechazar Pagos
```javascript
// PATCH /api/v1/admin/payments/:id/approve
{
    "message": "Payment approved successfully",
    "paymentId": "payment-uuid",
    "type": "subscription"
}

// PATCH /api/v1/admin/payments/:id/reject
{
    "reason": "Invalid transfer proof"
}
```

---

## 🔄 Flujos de Trabajo

### Flujo de Suscripción Completo
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant MP as MercadoPago
    
    U->>F: Selecciona plan
    F->>B: POST /subscriptions
    B->>B: Crear UserSubscription (pending)
    B->>MP: Crear preferencia
    MP-->>B: Preferencia creada
    B->>B: Crear Payment (pending)
    B-->>F: Datos de pago
    F->>MP: Redirigir a checkout
    U->>MP: Completa pago
    MP->>B: Webhook notification
    B->>B: Procesar pago
    B->>B: Activar suscripción
    B-->>MP: 200 OK
```

### Flujo de Anuncio Completo
```mermaid
sequenceDiagram
    participant ADS as Microservicio ADS
    participant B as Backend
    participant MP as MercadoPago
    participant U as Usuario
    
    ADS->>B: POST /ads/payments/create
    B->>B: Crear AdPayment (pending)
    B->>MP: Crear preferencia
    MP-->>B: Preferencia creada
    B-->>ADS: Datos de pago
    ADS->>U: Mostrar checkout
    U->>MP: Completa pago
    MP->>B: Webhook notification
    B->>B: Procesar pago anuncio
    B->>B: Actualizar AdPayment (approved)
    B->>ADS: Notificar pago aprobado
    B-->>MP: 200 OK
```

### Flujo de Upgrade de Plan
```mermaid
sequenceDiagram
    participant U as Usuario
    participant B as Backend
    participant MP as MercadoPago
    
    U->>B: POST /subscriptions/me/upgrade
    B->>B: Calcular prorrateado
    alt Upgrade gratuito
        B->>B: Actualizar plan directamente
        B-->>U: Upgrade completado
    else Upgrade con pago
        B->>MP: Crear preferencia upgrade
        MP-->>B: Preferencia creada
        B-->>U: Datos de pago
        U->>MP: Completa pago
        MP->>B: Webhook notification
        B->>B: Procesar upgrade
        B->>B: Actualizar plan
        B-->>MP: 200 OK
    end
```

---

## 🔧 Configuración de Desarrollo

### Variables de Entorno de Desarrollo
```env
NODE_ENV=development
MP_ACCESS_TOKEN=TEST-1234567890-abcdef-ghijklmnop
FRONTEND_URL=http://localhost:3000
BACKEND_URL=https://tunnel-url.devtunnels.ms
ADS_SERVICE_URL=http://localhost:4000
```

### Túneles para Webhooks
Para desarrollo local, usar túneles para exponer el webhook:
```bash
# Usando devtunnels (recomendado)
devtunnel host -p 3001 --allow-anonymous

# O usando ngrok
ngrok http 3001
```

### Testing de Webhooks
```bash
# Test de conectividad
curl https://tunnel-url/api/v1/payments/webhook/test

# Simulación de webhook
curl -X POST https://tunnel-url/api/v1/payments/webhook \
  -H "Content-Type: application/json" \
  -d '{"type":"payment","data":{"id":"123456789"}}'
```

---

## 📊 Monitoreo y Logs

### Logs de Webhook
```javascript
console.log('🔔 [WEBHOOK] MercadoPago notificación recibida:', {
    timestamp: new Date().toISOString(),
    headers: req.headers,
    payload: JSON.stringify(payload, null, 2)
});
```

### Métricas de Pagos
- Pagos procesados por día
- Tasa de éxito de webhooks
- Tiempo de procesamiento
- Errores de integración con ADS

---

## 🚨 Manejo de Errores

### Errores Comunes y Soluciones

#### Error: "Pending payment already exists"
- **Causa**: Restricción `unique_pending_payment` en tabla `payments`
- **Solución**: Usar tabla `AdPayment` para anuncios o verificar pagos existentes

#### Error: "Invalid refresh token"
- **Causa**: Token de MercadoPago expirado
- **Solución**: Renovar `MP_ACCESS_TOKEN` en variables de entorno

#### Error: "Webhook signature validation failed"
- **Causa**: Configuración incorrecta de webhook
- **Solución**: Verificar URL de webhook y configuración de MercadoPago

### Fallback System
El sistema incluye fallback automático entre el nuevo sistema de pagos y el anterior:

```javascript
try {
    const result = await paymentService.processWebhook(payload);
    res.status(200).json(result);
} catch (error) {
    // Fallback al sistema anterior
    const checkoutService = await import('../services/checkoutService.js');
    const result = await checkoutService.default.processWebhook(payload);
    res.status(200).json(result);
}
```

---

*Documentación actualizada: 12/12/2025*
*Versión del sistema: 1.0.3*