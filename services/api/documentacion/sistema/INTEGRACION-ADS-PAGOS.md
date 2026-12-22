# hive - Integración Backend ↔ Microservicio ADS

## 📋 Índice
- [Arquitectura](#arquitectura)
- [Flujo de Pago de Anuncios](#flujo-de-pago-de-anuncios)
- [Endpoints de Integración](#endpoints-de-integración)
- [Webhooks](#webhooks)
- [Configuración](#configuración)

---

## 🏗️ Arquitectura

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│                 │         │                  │         │                 │
│  Frontend hive  │────────▶│  Backend hive    │◀───────▶│  Microservicio  │
│                 │         │  (Pagos)         │         │  ADS            │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                     │
                                     │
                                     ▼
                            ┌──────────────────┐
                            │                  │
                            │  PostgreSQL      │
                            │  (Payments)      │
                            └──────────────────┘
```

---

## 🔄 Flujo de Pago de Anuncios

### Paso 1: Usuario Crea Anuncio en ADS
```javascript
// En microservicio ADS
POST /ads/create
{
  "title": "Anuncio Industrial",
  "description": "...",
  "duration": 7,
  "category": "industrial"
}
```

**ADS calcula precio:**
```javascript
const price = calculateAdPrice(duration, category, features);
// Ejemplo: 7 días = $2500 ARS
```

---

### Paso 2: ADS Solicita Pago al Backend
```javascript
// Microservicio ADS llama a Backend
POST http://backend-url/api/v1/payments/ads
Headers: {
  Authorization: Bearer {user_token}
}
Body: {
  "adId": "ad-uuid-generated-by-ads",
  "amount": 2500,
  "adData": {
    "title": "Anuncio Industrial",
    "duration": 7,
    "category": "industrial"
  }
}
```

**Backend responde:**
```json
{
  "paymentId": "payment-uuid",
  "amount": "2500.00",
  "currency": "ARS",
  "status": "pending",
  "message": "Payment created. Please upload transfer proof."
}
```

---

### Paso 3: Usuario Sube Comprobante
```javascript
// Frontend → Backend
POST /api/v1/payments/{paymentId}/proof
{
  "proofFile": "data:image/jpeg;base64,..."
}
```

**Backend guarda en S3 y marca pago como pendiente de revisión.**

---

### Paso 4: Admin Aprueba Pago
```javascript
// Admin panel → Backend
PATCH /api/v1/admin/payments/{paymentId}/approve
```

**Backend:**
1. Marca pago como `approved`
2. Envía webhook a ADS

---

### Paso 5: Backend Notifica a ADS
```javascript
// Backend → Microservicio ADS
POST http://ads-service-url/webhooks/payment-approved
Headers: {
  Content-Type: application/json
  X-Internal-Secret: {internal_secret}
}
Body: {
  "paymentId": "payment-uuid",
  "adId": "ad-uuid",
  "status": "approved",
  "amount": "2500.00",
  "currency": "ARS"
}
```

---

### Paso 6: ADS Activa Anuncio
```javascript
// En microservicio ADS
async function handlePaymentApproved(webhookData) {
  const { adId, paymentId } = webhookData;
  
  // Actualizar estado del anuncio
  await Ad.update(
    { 
      status: 'active',
      paymentId,
      publishedAt: new Date()
    },
    { where: { id: adId } }
  );
  
  // Notificar al usuario
  await notifyUser(adId, 'ad_published');
}
```

---

## 🔌 Endpoints de Integración

### Backend → ADS (Consultas)

#### Verificar Suscripción de Usuario
```javascript
// ADS puede consultar si usuario tiene suscripción activa
GET http://backend-url/api/v1/subscriptions/me
Headers: {
  Authorization: Bearer {user_token}
}

Response 200:
{
  "plan": {
    "key": "medium",
    "features": {
      "maxAds": 10,
      "adDuration": 30
    }
  }
}
```

#### Verificar Límite de Anuncios
```javascript
// ADS verifica cuántos anuncios puede crear el usuario
const subscription = await fetch(`${BACKEND_URL}/api/v1/subscriptions/me`, {
  headers: { Authorization: `Bearer ${userToken}` }
});

const { maxAds } = subscription.plan.features;

if (maxAds !== -1) {
  const activeAds = await Ad.count({ 
    where: { userId, status: 'active' } 
  });
  
  if (activeAds >= maxAds) {
    throw new Error('Ad limit reached for your plan');
  }
}
```

---

### ADS → Backend (Pagos)

#### Crear Pago de Anuncio
```javascript
POST http://backend-url/api/v1/payments/ads
Headers: {
  Authorization: Bearer {user_token}
  Content-Type: application/json
}
Body: {
  "adId": "uuid",
  "amount": 2500,
  "adData": {
    "title": "...",
    "duration": 7
  }
}
```

#### Consultar Estado de Pago
```javascript
GET http://backend-url/api/v1/payments/ads/{adId}
Headers: {
  Authorization: Bearer {user_token}
}

Response 200:
{
  "paymentId": "uuid",
  "status": "approved",
  "amount": "2500.00"
}
```

---

## 🔗 Webhooks

### Backend → ADS: Pago Aprobado

**Endpoint en ADS:**
```javascript
POST /webhooks/payment-approved
```

**Implementación en ADS:**
```javascript
// routes/webhookRoutes.js
import { validateInternalWebhook } from '../middlewares/auth.js';

router.post('/webhooks/payment-approved', 
  validateInternalWebhook,
  async (req, res) => {
    const { paymentId, adId, status, amount } = req.body;
    
    try {
      // Activar anuncio
      await Ad.update(
        { 
          status: 'active',
          paymentId,
          publishedAt: new Date()
        },
        { where: { id: adId } }
      );
      
      // Notificar usuario
      await notificationService.notify(ad.userId, {
        type: 'ad_published',
        adId,
        title: ad.title
      });
      
      res.status(200).json({ message: 'Ad activated successfully' });
    } catch (error) {
      console.error('Error activating ad:', error);
      res.status(500).json({ error: 'Failed to activate ad' });
    }
  }
);
```

**Middleware de Validación:**
```javascript
// middlewares/auth.js
export const validateInternalWebhook = (req, res, next) => {
  const secret = req.headers['x-internal-secret'];
  const expectedSecret = process.env.INTERNAL_WEBHOOK_SECRET;
  
  if (secret !== expectedSecret) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};
```

---

## ⚙️ Configuración

### Variables de Entorno - Backend
```env
# Microservicio ADS
ADS_SERVICE_URL=http://localhost:4000
INTERNAL_WEBHOOK_SECRET=your-secret-key-here

# AWS S3 (para comprobantes)
AWS_BUCKET_NAME=hive-payments
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
```

### Variables de Entorno - ADS
```env
# Backend hive
BACKEND_URL=http://localhost:3001
INTERNAL_WEBHOOK_SECRET=your-secret-key-here
```

---

## 🔒 Seguridad

### Autenticación entre Servicios

#### Opción 1: Secret Compartido (Actual)
```javascript
// Backend envía
headers: {
  'X-Internal-Secret': process.env.INTERNAL_WEBHOOK_SECRET
}

// ADS valida
if (req.headers['x-internal-secret'] !== process.env.INTERNAL_WEBHOOK_SECRET) {
  return res.status(401).json({ error: 'Unauthorized' });
}
```

#### Opción 2: JWT Interno (Futuro)
```javascript
// Backend genera token interno
const internalToken = jwt.sign(
  { service: 'backend', action: 'payment_approved' },
  process.env.INTERNAL_JWT_SECRET,
  { expiresIn: '5m' }
);

// ADS valida
const decoded = jwt.verify(token, process.env.INTERNAL_JWT_SECRET);
```

---

## 📊 Flujo de Estados

### Estados del Anuncio en ADS
```
draft → pending_payment → active → expired
  ↓           ↓              ↓
rejected   cancelled      paused
```

### Sincronización de Estados
```javascript
// Cuando pago es aprobado
Payment (Backend): pending → approved
Ad (ADS): pending_payment → active

// Cuando pago es rechazado
Payment (Backend): pending → rejected
Ad (ADS): pending_payment → cancelled
```

---

## 🧪 Testing de Integración

### Test de Flujo Completo
```javascript
describe('Ad Payment Flow', () => {
  it('should create ad, process payment, and activate ad', async () => {
    // 1. Crear anuncio en ADS
    const ad = await request(adsApp)
      .post('/ads/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Test Ad', duration: 7 });
    
    // 2. Crear pago en Backend
    const payment = await request(backendApp)
      .post('/api/v1/payments/ads')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ adId: ad.body.id, amount: 2500 });
    
    // 3. Subir comprobante
    await request(backendApp)
      .post(`/api/v1/payments/${payment.body.paymentId}/proof`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ proofFile: 'base64...' });
    
    // 4. Admin aprueba
    await request(backendApp)
      .patch(`/api/v1/admin/payments/${payment.body.paymentId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    
    // 5. Verificar anuncio activo
    const updatedAd = await Ad.findByPk(ad.body.id);
    expect(updatedAd.status).toBe('active');
  });
});
```

---

## 📝 Checklist de Implementación

### En Backend hive
- [x] Modelo Payment con paymentType 'ad_creation'
- [x] Endpoint POST /payments/ads
- [x] Endpoint GET /payments/ads/:adId
- [x] Webhook saliente a ADS en aprobación
- [x] Variables de entorno configuradas

### En Microservicio ADS
- [ ] Endpoint POST /webhooks/payment-approved
- [ ] Middleware de validación de webhook interno
- [ ] Lógica de activación de anuncio
- [ ] Notificación a usuario cuando anuncio se activa
- [ ] Consulta de suscripción antes de crear anuncio
- [ ] Validación de límite de anuncios según plan

---

## 🚀 Próximos Pasos

1. **Implementar webhook en ADS** (Fase 7)
2. **Agregar validación de límites** en creación de anuncios
3. **Implementar notificaciones** de estado de pago
4. **Agregar dashboard** de anuncios pagados
5. **Implementar renovación** automática de anuncios

---

## 📞 Soporte

Para dudas sobre la integración:
- Backend: Revisar logs en `paymentService._notifyAdsService()`
- ADS: Revisar logs en webhook handler
- Verificar variables de entorno en ambos servicios
