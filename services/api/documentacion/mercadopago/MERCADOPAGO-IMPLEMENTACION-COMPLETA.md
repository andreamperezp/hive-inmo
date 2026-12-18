# MercadoPago - Implementación Completa APIA

## 🎯 **Resumen Ejecutivo**

Sistema de pagos integrado con MercadoPago que permite:
- **Pagos de Planes** (Basic, Medium, Full) con activación automática
- **Pagos de Anuncios** con asignación automática de slots
- **Webhook unificado** para procesamiento automático
- **Integración segura** entre Backend Social y Microservicio ADS

---

## 🏗️ **Arquitectura del Sistema**

### **Componentes Principales**

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │  Backend Social  │    │ Microservicio   │
│   (React)       │    │  (apia-social)   │    │     ADS         │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         │ 1. Crear preferencia   │                       │
         ├──────────────────────→│                       │
         │                       │                       │
         │ 2. init_point         │                       │
         │←──────────────────────┤                       │
         │                       │                       │
         │ 3. Pago en MP         │                       │
         │                       │                       │
┌─────────────────┐              │ 4. Webhook            │
│   MercadoPago   │──────────────→│                       │
│   Platform      │              │                       │
└─────────────────┘              │ 5. Notificar ADS     │
                                 ├──────────────────────→│
                                 │                       │
                                 │ 6. Confirmar & Activar│
                                 │←──────────────────────┤
```

### **Flujo de Datos**

1. **Usuario** → Selecciona plan/anuncio
2. **Frontend** → Llama endpoint de creación
3. **Backend** → Crea preferencia MercadoPago
4. **MercadoPago** → Usuario realiza pago
5. **Webhook** → Backend recibe confirmación
6. **Procesamiento** → Activa plan o notifica ADS
7. **ADS** → Asigna slots automáticamente

---

## 🔧 **Implementación Técnica**

### **1. Backend Social (Puerto 3001)**

#### **Endpoints Implementados**
```javascript
// Planes
POST /api/v1/payments/plans/create
{
  "planId": "uuid-del-plan"
}
// → Respuesta: { preferenceId, initPoint, externalReference }

// Anuncios  
POST /api/v1/payments/ads/create
{
  "adId": "uuid-del-anuncio",
  "amount": 5000,
  "adData": { "title": "Mi Anuncio" }
}
// → Respuesta: { preferenceId, initPoint, externalReference }

// Webhook (sin autenticación)
POST /api/v1/payments/webhook
// → Procesa automáticamente pagos de planes y anuncios
```

#### **Cliente MercadoPago**
```javascript
// utils/mpClient.js
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';

const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN
});

export const preferenceClient = new Preference(client);
export const paymentClient = new Payment(client);
```

#### **Generación de Preferencias**
```javascript
// services/paymentService.js
async createPlanPreference(userId, planId) {
    const externalRef = `plan_${userId}_${Date.now()}`;
    
    const preferenceData = {
        items: [{
            id: `plan_${plan.id}`,
            title: `Suscripción ${plan.name}`,
            quantity: 1,
            currency_id: plan.currency,
            unit_price: parseFloat(plan.price)
        }],
        external_reference: externalRef,
        notification_url: `${BACKEND_URL}/api/v1/payments/webhook`
    };
    
    const preference = await preferenceClient.create({ body: preferenceData });
    return { initPoint: preference.init_point, externalReference: externalRef };
}
```

### **2. Microservicio ADS (Puerto 3003)**

#### **Endpoint Interno**
```javascript
// Protegido con API Key
POST /internal/payments/confirm
Headers: X-Internal-API-Key: apia-ads-secret-key-2024

Body: {
  "external_reference": "ad_uuid_timestamp",
  "status": "approved",
  "transaction_amount": 5000,
  "id": "mp_payment_id"
}
```

#### **Procesamiento de Pagos**
```javascript
// services/adSimpleService.js
async confirmAdPayment(paymentData) {
    const { external_reference, status, id: mpPaymentId } = paymentData;
    const [_, adPackageId] = external_reference.split("_");

    if (status === 'approved') {
        // 1. Actualizar estado
        await adPackage.update({
            paymentStatus: 'paid',
            mpPaymentId: mpPaymentId
        });

        // 2. Asignar slots automáticamente
        await this.assignSlotsOptimized(adPackage.id, adPackage.position, ...);
        
        return { message: 'Ad payment confirmed and slots assigned' };
    }
}
```

---

## 🔄 **Flujos de Pago Detallados**

### **Flujo 1: Pago de Plan**

```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant MP as MercadoPago
    participant S as SubscriptionService

    U->>F: Selecciona Plan Basic/Medium/Full
    F->>B: POST /payments/plans/create {planId}
    B->>B: Validar plan existe y está activo
    B->>B: Generar external_reference: plan_userId_timestamp
    B->>MP: Crear preferencia con plan data
    MP-->>B: Retorna preferenceId + init_point
    B->>B: Crear Payment record (status: pending)
    B-->>F: {initPoint, externalReference}
    F->>MP: Redirigir usuario a init_point
    U->>MP: Realiza pago
    MP->>B: Webhook con payment data
    B->>B: Procesar webhook → detectar "plan_" prefix
    B->>S: Crear y activar suscripción
    B->>U: Email de confirmación (opcional)
```

### **Flujo 2: Pago de Anuncio**

```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant MP as MercadoPago
    participant A as ADS Microservice

    U->>F: Crea anuncio y selecciona pago MP
    F->>B: POST /payments/ads/create {adId, amount}
    B->>B: Generar external_reference: ad_adId_timestamp
    B->>MP: Crear preferencia con ad data
    MP-->>B: Retorna preferenceId + init_point
    B->>B: Crear Payment record (status: pending)
    B-->>F: {initPoint, externalReference}
    F->>MP: Redirigir usuario a init_point
    U->>MP: Realiza pago
    MP->>B: Webhook con payment data
    B->>B: Procesar webhook → detectar "ad_" prefix
    B->>A: POST /internal/payments/confirm
    A->>A: Actualizar paymentStatus: 'paid'
    A->>A: Asignar slots automáticamente
    A-->>B: Confirmación de procesamiento
```

---

## 🔐 **Seguridad y Autenticación**

### **Autenticación entre Servicios**
```javascript
// Backend Social → ADS
Headers: {
    'X-Internal-API-Key': 'apia-ads-secret-key-2024'
}

// ADS Middleware
export const internalAuth = (req, res, next) => {
    const apiKey = req.header('X-Internal-API-Key');
    if (apiKey !== process.env.API_KEY) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    next();
};
```

### **Validación de Webhooks**
- **Idempotencia**: `external_reference` único previene duplicados
- **Validación de estado**: Solo procesa estados válidos de MP
- **Transacciones BD**: Garantiza consistencia de datos

### **Manejo de Errores**
```javascript
// Errores comunes y respuestas
- Plan not found → 404
- Invalid payment data → 422  
- Webhook ya procesado → 200 (idempotente)
- ADS service unavailable → Log error, no falla
```

---

## 📊 **Modelos de Datos**

### **Backend Social**

#### **Payment Model**
```javascript
{
    id: UUID,
    userId: UUID,
    paymentType: ENUM('subscription', 'ad_creation'),
    referenceId: UUID, // planId o adId
    amount: DECIMAL(10,2),
    currency: STRING(3), // 'ARS'
    paymentMethod: ENUM('transfer', 'checkout'),
    status: ENUM('pending', 'approved', 'rejected'),
    externalPaymentId: STRING, // external_reference de MP
    metadata: JSONB // Datos adicionales
}
```

#### **SubscriptionPlan Model**
```javascript
{
    id: UUID,
    name: STRING, // 'Plan Basic'
    key: STRING, // 'basic'
    price: DECIMAL(10,2),
    currency: STRING(3),
    durationDays: INTEGER,
    features: JSONB,
    isActive: BOOLEAN
}
```

### **Microservicio ADS**

#### **AdPackage Model (Actualizado)**
```javascript
{
    id: UUID,
    clientId: UUID,
    title: STRING,
    assetUrl: STRING,
    position: INTEGER,
    dailyMinutes: INTEGER,
    contractDays: INTEGER,
    paymentStatus: ENUM('pending', 'paid', 'failed', 'refunded'), // ← NUEVO
    mpPaymentId: STRING, // ← NUEVO
    status: ENUM('active', 'expired', 'blocked', 'cancelled'),
    expiresAt: DATE
}
```

---

## 🚀 **Configuración y Despliegue**

### **Variables de Entorno Requeridas**

#### **Backend Social (.env)**
```bash
# MercadoPago
MP_ACCESS_TOKEN=TEST-tu-access-token-real
MP_PUBLIC_KEY=TEST-tu-public-key-real

# Microservicio ADS
ADS_SERVICE_URL=http://localhost:3003

# URLs
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001
```

#### **Microservicio ADS (.env)**
```bash
# Autenticación interna (ya existe)
API_KEY=apia-ads-secret-key-2024

# Backend principal
BACKEND_URL=http://localhost:3001
```

### **Instalación de Dependencias**
```bash
# Backend Social
cd apia-social-back
npm install mercadopago

# Microservicio ADS (sin cambios)
# Ya tiene todas las dependencias necesarias
```

### **Configuración MercadoPago**
1. **Crear cuenta de prueba** en MercadoPago Developers
2. **Obtener credenciales TEST**
3. **Configurar webhook URL**: `https://tu-dominio.com/api/v1/payments/webhook`
4. **Eventos a escuchar**: `payment` (payment.created, payment.updated)

---

## 🧪 **Testing y Validación**

### **Tests de Endpoints**

#### **Crear Pago de Plan**
```bash
POST http://localhost:3001/api/v1/payments/plans/create
Authorization: Bearer tu-jwt-token
Content-Type: application/json

{
  "planId": "uuid-del-plan-basic"
}

# Respuesta esperada:
{
  "preferenceId": "123456789-abc-def",
  "initPoint": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=...",
  "externalReference": "plan_userId_1640995200000"
}
```

#### **Crear Pago de Anuncio**
```bash
POST http://localhost:3001/api/v1/payments/ads/create
Authorization: Bearer tu-jwt-token
Content-Type: application/json

{
  "adId": "uuid-del-anuncio",
  "amount": 5000,
  "adData": {
    "title": "Mi Anuncio Premium"
  }
}
```

#### **Simular Webhook**
```bash
POST http://localhost:3001/api/v1/payments/webhook
Content-Type: application/json

{
  "type": "payment",
  "data": {
    "id": "123456789"
  }
}
```

### **Validación de Flujos**

#### **Plan Payment Flow**
1. ✅ Crear preferencia → Verificar `initPoint` válido
2. ✅ Simular pago → Verificar webhook procesado
3. ✅ Verificar suscripción → Estado `active`
4. ✅ Verificar usuario → Rol actualizado (si aplica)

#### **Ad Payment Flow**
1. ✅ Crear preferencia → Verificar `initPoint` válido
2. ✅ Simular pago → Verificar webhook procesado
3. ✅ Verificar ADS → `paymentStatus: 'paid'`
4. ✅ Verificar slots → Asignados automáticamente

---

## 📈 **Monitoreo y Logs**

### **Logs Importantes**
```javascript
// Creación de preferencias
console.log('MP Preference created:', { 
    externalReference, 
    amount, 
    type: 'plan|ad' 
});

// Procesamiento de webhooks
console.log('Webhook processed:', { 
    externalReference, 
    status, 
    mpPaymentId 
});

// Notificación a ADS
console.log('ADS notified:', { 
    adId, 
    status: 'success|error' 
});
```

### **Métricas a Monitorear**
- **Preferencias creadas** por tipo (plan/ad)
- **Webhooks procesados** exitosamente
- **Pagos aprobados** vs rechazados
- **Tiempo de respuesta** de ADS
- **Errores de integración** MP

---

## 🔧 **Troubleshooting**

### **Problemas Comunes**

#### **1. Webhook no llega**
```bash
# Verificar URL configurada en MercadoPago
# Verificar que el servidor sea accesible públicamente
# Usar ngrok para desarrollo local
```

#### **2. ADS no recibe confirmación**
```bash
# Verificar ADS_SERVICE_URL en backend
# Verificar API_KEY coincide
# Verificar logs de conectividad
```

#### **3. Pago aprobado pero no se activa**
```bash
# Verificar logs de webhook
# Verificar external_reference format
# Verificar transacciones de BD
```

### **Comandos de Debug**
```bash
# Ver logs de pagos
grep "MP Preference\|Webhook processed" logs/app.log

# Verificar estado de pagos
SELECT external_payment_id, status, created_at 
FROM payments 
WHERE created_at > NOW() - INTERVAL '1 hour';

# Verificar estado de anuncios
SELECT id, payment_status, mp_payment_id 
FROM ad_packages 
WHERE created_at > NOW() - INTERVAL '1 hour';
```

---

## 🎯 **Próximos Pasos**

### **Mejoras Futuras**
1. **Notificaciones Push** cuando se aprueba pago
2. **Dashboard de pagos** para administradores
3. **Reportes de ingresos** por período
4. **Integración con otros PSP** (Stripe, etc.)
5. **Pagos recurrentes** para suscripciones

### **Optimizaciones**
1. **Cache de preferencias** para evitar duplicados
2. **Retry logic** para notificaciones a ADS
3. **Batch processing** de webhooks
4. **Métricas en tiempo real**

---

## ✅ **Checklist de Implementación**

- [x] ✅ Cliente MercadoPago configurado
- [x] ✅ Endpoints de creación implementados
- [x] ✅ Webhook unificado funcionando
- [x] ✅ Integración con ADS completada
- [x] ✅ Modelos de datos actualizados
- [x] ✅ Validadores implementados
- [x] ✅ Autenticación interna configurada
- [x] ✅ Variables de entorno documentadas
- [x] ✅ Flujos de pago validados
- [x] ✅ Documentación completa

**🎉 IMPLEMENTACIÓN COMPLETA Y LISTA PARA PRODUCCIÓN**