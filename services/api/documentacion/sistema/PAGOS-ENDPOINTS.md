# APIA Backend - Endpoints de Pagos

## 📋 Índice
- [Pagos por Transferencia](#pagos-por-transferencia)
- [Pagos de Anuncios](#pagos-de-anuncios)
- [Gestión de Pagos (Admin)](#gestión-de-pagos-admin)
- [Webhooks](#webhooks)

---

## 💸 Pagos por Transferencia

### POST /api/v1/payments/transfer
Crear pago por transferencia bancaria.

**Autenticación:** Requerida

**Request Body:**
```json
{
  "paymentType": "subscription",
  "referenceId": "650e8400-e29b-41d4-a716-446655440200",
  "amount": 5000,
  "currency": "ARS"
}
```

**Campos:**
- `paymentType` - "subscription" o "ad_creation"
- `referenceId` - ID de suscripción o anuncio
- `amount` - Monto a pagar
- `currency` - "ARS" o "USD" (opcional, default: ARS)

**Response 201:**
```json
{
  "paymentId": "850e8400-e29b-41d4-a716-446655440400",
  "amount": "5000.00",
  "currency": "ARS",
  "status": "pending",
  "message": "Payment created. Please upload transfer proof."
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "Pending payment already exists for this reference"
}
```

**Response 422:**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "Payment type must be subscription or ad_creation",
    "Amount must be a positive number"
  ]
}
```

---

### POST /api/v1/payments/:id/proof
Subir comprobante de transferencia.

**Autenticación:** Requerida

**Parámetros:**
- `id` (UUID) - ID del pago

**Request Body:**
```json
{
  "proofFile": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD..."
}
```

**Response 200:**
```json
{
  "message": "Proof uploaded successfully",
  "proofUrl": "https://apia-bucket.s3.amazonaws.com/payment-proofs/user-payment-123.jpg"
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "Payment is not pending"
}
```

**Response 404:**
```json
{
  "error": "Not Found",
  "message": "Payment not found or unauthorized"
}
```

---

### GET /api/v1/payments/me
Obtener historial de pagos del usuario.

**Autenticación:** Requerida

**Query Parameters:**
- `page` (number, default: 1)
- `limit` (number, default: 10, max: 100)

**Response 200:**
```json
{
  "data": [
    {
      "id": "850e8400-e29b-41d4-a716-446655440400",
      "paymentType": "subscription",
      "referenceId": "650e8400-e29b-41d4-a716-446655440200",
      "amount": "5000.00",
      "currency": "ARS",
      "paymentMethod": "transfer",
      "status": "approved",
      "proofUrl": "https://...",
      "createdAt": "2025-01-28T10:00:00.000Z",
      "updatedAt": "2025-01-28T15:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "pages": 1
  }
}
```

---

## 📢 Pagos de Anuncios

### POST /api/v1/payments/ads
Crear pago para anuncio (integración con microservicio ADS).

**Autenticación:** Requerida

**Request Body:**
```json
{
  "adId": "950e8400-e29b-41d4-a716-446655440500",
  "amount": 2500,
  "adData": {
    "title": "Anuncio de Producto",
    "duration": 7,
    "category": "industrial"
  }
}
```

**Response 201:**
```json
{
  "paymentId": "a50e8400-e29b-41d4-a716-446655440600",
  "amount": "2500.00",
  "currency": "ARS",
  "status": "pending",
  "message": "Payment created. Please upload transfer proof."
}
```

**Response 422:**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "Ad ID is required",
    "Amount must be a positive number"
  ]
}
```

---

### GET /api/v1/payments/ads/:adId
Obtener estado de pago de un anuncio.

**Autenticación:** Requerida

**Parámetros:**
- `adId` (UUID) - ID del anuncio

**Response 200:**
```json
{
  "paymentId": "a50e8400-e29b-41d4-a716-446655440600",
  "status": "approved",
  "amount": "2500.00",
  "currency": "ARS",
  "proofUrl": "https://..."
}
```

**Response 200 (no encontrado):**
```json
{
  "status": "not_found"
}
```

---

## 🔧 Gestión de Pagos (Admin)

### GET /api/v1/admin/payments/pending
Listar pagos pendientes de aprobación.

**Autenticación:** Requerida (super_admin)

**Query Parameters:**
- `page` (number, default: 1)
- `limit` (number, default: 10)

**Response 200:**
```json
{
  "data": [
    {
      "id": "850e8400-e29b-41d4-a716-446655440400",
      "userId": "550e8400-e29b-41d4-a716-446655440001",
      "paymentType": "subscription",
      "referenceId": "650e8400-e29b-41d4-a716-446655440200",
      "amount": "5000.00",
      "currency": "ARS",
      "paymentMethod": "transfer",
      "status": "pending",
      "proofUrl": "https://...",
      "createdAt": "2025-01-28T10:00:00.000Z",
      "user": {
        "id": "550e8400-e29b-41d4-a716-446655440001",
        "email": "usuario@example.com",
        "firstName": "Juan",
        "lastName": "Pérez"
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

### PATCH /api/v1/admin/payments/:id/approve
Aprobar pago pendiente.

**Autenticación:** Requerida (super_admin)

**Parámetros:**
- `id` (UUID) - ID del pago

**Response 200:**
```json
{
  "message": "Payment approved successfully",
  "paymentId": "850e8400-e29b-41d4-a716-446655440400",
  "type": "subscription"
}
```

**Efectos:**
- Si es `subscription`: Activa la suscripción automáticamente
- Si es `ad_creation`: Envía webhook al microservicio ADS

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "Payment is not pending"
}
```

---

### PATCH /api/v1/admin/payments/:id/reject
Rechazar pago pendiente.

**Autenticación:** Requerida (super_admin)

**Request Body:**
```json
{
  "reason": "Comprobante ilegible, por favor subir imagen más clara"
}
```

**Response 200:**
```json
{
  "message": "Payment rejected",
  "reason": "Comprobante ilegible, por favor subir imagen más clara"
}
```

**Efectos:**
- Si es `subscription`: Cancela la suscripción
- Guarda el motivo del rechazo

**Response 422:**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": ["Rejection reason must be at least 10 characters"]
}
```

---

## 🔗 Webhooks

### POST /api/v1/payments/webhook
Recibir notificaciones de plataformas de pago externas.

**Autenticación:** Validación de firma (no requiere Bearer token)

**Headers:**
- `x-signature` - Firma del webhook (MercadoPago/Stripe)

**Request Body (ejemplo MercadoPago):**
```json
{
  "id": "12345678",
  "type": "payment.approved",
  "data": {
    "id": "ext-payment-123"
  }
}
```

**Response 200:**
```json
{
  "message": "Webhook processed successfully"
}
```

**Response 200 (idempotencia):**
```json
{
  "message": "Event already processed",
  "processedAt": "2025-01-28T15:30:00.000Z"
}
```

**Response 401:**
```json
{
  "error": "Unauthorized",
  "message": "Invalid webhook signature"
}
```

---

## 🔒 Seguridad

### Validación de Concurrencia
- Índice único previene pagos duplicados pendientes
- Solo puede existir 1 pago `pending` por `(userId, referenceId, paymentType)`

### Idempotencia de Webhooks
- Tabla `processed_webhooks` registra eventos procesados
- Previene procesamiento duplicado de mismo evento
- Validación por `externalEventId`

### Validación de Firma
```javascript
// Ejemplo de validación MercadoPago
const signature = req.headers['x-signature'];
const payload = JSON.stringify(req.body);
const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;

const expectedSignature = crypto
  .createHmac('sha256', secret)
  .update(payload)
  .digest('hex');

if (signature !== expectedSignature) {
  return res.status(401).json({ error: 'Invalid signature' });
}
```

---

## 📊 Estados de Pago

### Flujo de Estados
```
pending → approved → (activa suscripción / notifica ADS)
pending → rejected → (cancela suscripción)
```

### Estados Disponibles
- `pending` - Esperando comprobante o aprobación
- `approved` - Aprobado por admin
- `rejected` - Rechazado por admin

---

## 🔄 Integración con Microservicio ADS

### Webhook Saliente
Cuando un pago de anuncio es aprobado, el backend envía:

**POST {ADS_SERVICE_URL}/webhooks/payment-approved**

**Headers:**
```
Content-Type: application/json
X-Internal-Secret: {INTERNAL_WEBHOOK_SECRET}
```

**Body:**
```json
{
  "paymentId": "a50e8400-e29b-41d4-a716-446655440600",
  "adId": "950e8400-e29b-41d4-a716-446655440500",
  "status": "approved",
  "amount": "2500.00",
  "currency": "ARS"
}
```

### Variables de Entorno Requeridas
```env
ADS_SERVICE_URL=http://localhost:4000
INTERNAL_WEBHOOK_SECRET=your-secret-key
```

---

## 📝 Notas Importantes

1. **Métodos de Pago:**
   - `transfer` - Transferencia bancaria (implementado)
   - `checkout` - Checkout externo (preparado para futuro)

2. **Tipos de Pago:**
   - `subscription` - Pago de suscripción
   - `ad_creation` - Pago de anuncio

3. **Comprobantes:**
   - Formato: Base64 (data URL)
   - Almacenamiento: AWS S3
   - Carpeta: `payment-proofs/`

4. **Monedas:**
   - ARS (default)
   - USD (preparado)
   - Campo `exchangeRate` para conversiones futuras
