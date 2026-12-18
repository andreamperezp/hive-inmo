# APIA Ads Microservice - Sistema de Integración de Pagos Completo

## 🎯 **Descripción General**

Sistema completo de integración de pagos entre el microservicio ADS y el backend principal de APIA, con confirmación automática via webhooks y procesamiento seguro.

## 🔄 **Arquitectura de Integración**

### **Flujo Completo de Pago**
```
Frontend → Backend Principal → MercadoPago → Webhook → Backend Principal → ADS Microservice
    ↓              ↓                ↓           ↓              ↓                ↓
Crear Ad → Crear Preferencia → Procesar Pago → Confirmar → Notificar → Activar Slots
```

### **Componentes de Integración**
- **internalController**: Manejo de webhooks internos
- **internalAuth**: Middleware de autenticación entre servicios
- **confirmAdPayment**: Método de confirmación automática
- **API Key Security**: Autenticación segura con clave compartida

## 📋 **Endpoints de Integración**

### POST `/api/v1/internal/payments/confirm`
**Descripción:** Confirmar pago de anuncio desde backend principal

**Headers:**
- `x-api-key` - API Key para autenticación interna (requerido)
- `Content-Type: application/json`

**Datos de entrada:**
```json
{
  "adId": "650e8400-e29b-41d4-a716-446655440500",
  "paymentId": "850e8400-e29b-41d4-a716-446655440600",
  "status": "confirmed",
  "amount": 2500,
  "paidAt": "2025-01-28T11:15:30.456Z",
  "mpPaymentId": "mp-payment-123456789",
  "transactionId": "txn_abc123def456"
}
```

**Respuestas:**
- `200` - Pago confirmado y anuncio activado
- `400` - Datos inválidos o anuncio ya procesado
- `401` - API Key inválida
- `404` - Anuncio no encontrado
- `422` - Error de validación

**Ejemplo de respuesta exitosa:**
```json
{
  "success": true,
  "message": "Pago confirmado y anuncio activado",
  "adId": "650e8400-e29b-41d4-a716-446655440500",
  "paymentStatus": "paid",
  "slotsAssigned": 1200,
  "activationDate": "2025-01-28T11:15:30.456Z",
  "adDetails": {
    "title": "Anuncio Industrial Premium",
    "position": 1,
    "dailyMinutes": 80,
    "contractDays": 15,
    "startDate": "2025-01-30",
    "endDate": "2025-02-13"
  }
}
```

---

## 🔐 **Sistema de Autenticación Interna**

### **internalAuth Middleware**
```javascript
// middlewares/internalAuth.js
export const internalAuth = (req, res, next) => {
  const providedKey = req.headers['x-api-key'];
  const expectedKey = process.env.API_KEY; // apia-ads-secret-key-2024
  
  if (!providedKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'API Key requerida para endpoints internos'
    });
  }
  
  if (providedKey !== expectedKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized', 
      message: 'API Key inválida'
    });
  }
  
  next();
};
```

### **Configuración de Seguridad**
```javascript
// Variables de entorno requeridas
API_KEY=apia-ads-secret-key-2024
BACKEND_URL=http://localhost:3000
INTERNAL_ENDPOINTS_ENABLED=true
```

## 🔧 **Implementación del Controlador Interno**

### **internalController.js**
```javascript
import { asyncHandler } from '../utils/asyncHandler.js';
import { adSimpleService } from '../services/adSimpleService.js';

class InternalController {
  /**
   * Confirmar pago de anuncio desde backend principal
   */
  confirmPayment = asyncHandler(async (req, res) => {
    const {
      adId,
      paymentId,
      status,
      amount,
      paidAt,
      mpPaymentId,
      transactionId
    } = req.body;

    // Validar datos requeridos
    if (!adId || !paymentId || !status) {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'adId, paymentId y status son requeridos'
      });
    }

    // Validar estado de confirmación
    if (status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Solo se pueden confirmar pagos con status "confirmed"'
      });
    }

    try {
      // Confirmar pago en el servicio
      const result = await adSimpleService.confirmAdPayment({
        adId,
        paymentId,
        amount,
        paidAt,
        mpPaymentId,
        transactionId
      });

      res.status(200).json({
        success: true,
        message: 'Pago confirmado y anuncio activado',
        ...result
      });
    } catch (error) {
      if (error.message === 'Anuncio no encontrado') {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: error.message
        });
      }

      if (error.message === 'Anuncio ya procesado') {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: error.message
        });
      }

      throw error;
    }
  });

  /**
   * Health check para endpoints internos
   */
  healthCheck = asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Endpoints internos funcionando correctamente',
      timestamp: new Date().toISOString(),
      service: 'APIA Ads Microservice',
      version: '1.0.2'
    });
  });
}

export default new InternalController();
```

## 🔄 **Servicio de Confirmación de Pagos**

### **adSimpleService.confirmAdPayment()**
```javascript
/**
 * Confirmar pago y activar anuncio automáticamente
 */
async confirmAdPayment(paymentData) {
  const { adId, paymentId, amount, paidAt, mpPaymentId, transactionId } = paymentData;
  
  const transaction = await sequelize.transaction();
  
  try {
    // Buscar el anuncio
    const adPackage = await AdPackage.findByPk(adId, { transaction });
    
    if (!adPackage) {
      throw new Error('Anuncio no encontrado');
    }
    
    // Verificar que no esté ya procesado
    if (adPackage.paymentStatus === 'paid') {
      throw new Error('Anuncio ya procesado');
    }
    
    // Actualizar estado de pago
    await adPackage.update({
      paymentStatus: 'paid',
      mpPaymentId,
      paidAt: paidAt || new Date(),
      transactionId
    }, { transaction });
    
    // Asignar slots automáticamente
    const slotsAssigned = await this.assignSlotsToAd(
      adPackage.id,
      adPackage.position,
      adPackage.dailyMinutes,
      adPackage.startDate,
      adPackage.endDate,
      transaction
    );
    
    await transaction.commit();
    
    console.log(`💳 Pago confirmado para anuncio ${adId}: ${slotsAssigned} slots asignados`);
    
    return {
      adId,
      paymentStatus: 'paid',
      slotsAssigned,
      activationDate: new Date().toISOString(),
      adDetails: {
        title: adPackage.title,
        position: adPackage.position,
        dailyMinutes: adPackage.dailyMinutes,
        contractDays: adPackage.contractDays,
        startDate: adPackage.startDate,
        endDate: adPackage.endDate
      }
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
```

## 🔗 **Integración con Backend Principal**

### **Llamada desde Backend Principal**
```javascript
// Backend Principal - Webhook de MercadoPago procesado
const notifyAdsService = async (paymentData) => {
  try {
    const response = await fetch(`${ADS_SERVICE_URL}/api/v1/internal/payments/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ADS_SERVICE_API_KEY // apia-ads-secret-key-2024
      },
      body: JSON.stringify({
        adId: paymentData.referenceId,
        paymentId: paymentData.id,
        status: 'confirmed',
        amount: paymentData.amount,
        paidAt: paymentData.paidAt,
        mpPaymentId: paymentData.externalId,
        transactionId: paymentData.transactionId
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`ADS Service error: ${errorData.message}`);
    }

    const result = await response.json();
    console.log('✅ Anuncio activado en ADS Service:', result);
    
    return result;
  } catch (error) {
    console.error('❌ Error notificando ADS Service:', error);
    throw error;
  }
};
```

### **Flujo de Webhook Completo**
```javascript
// Backend Principal - Procesamiento de webhook MercadoPago
const processPaymentWebhook = async (webhookData) => {
  try {
    // 1. Verificar pago en MercadoPago
    const paymentDetails = await mercadoPagoService.getPayment(webhookData.data.id);
    
    // 2. Actualizar pago en BD local
    const payment = await Payment.findOne({
      where: { externalId: paymentDetails.id }
    });
    
    if (payment && paymentDetails.status === 'approved') {
      await payment.update({
        status: 'approved',
        paidAt: new Date(),
        transactionId: paymentDetails.transaction_id
      });
      
      // 3. Si es pago de anuncio, notificar ADS Service
      if (payment.paymentType === 'ad_creation') {
        await notifyAdsService({
          referenceId: payment.referenceId, // adId
          id: payment.id,
          amount: payment.amount,
          paidAt: payment.paidAt,
          externalId: paymentDetails.id,
          transactionId: paymentDetails.transaction_id
        });
      }
    }
  } catch (error) {
    console.error('Error procesando webhook:', error);
    throw error;
  }
};
```

## 📊 **Monitoreo de Integración**

### **Métricas de Pagos**
```javascript
// Dashboard de integración
const integrationMetrics = {
  totalPaymentsReceived: 0,
  successfulConfirmations: 0,
  failedConfirmations: 0,
  averageProcessingTime: 0,
  lastSuccessfulPayment: null,
  pendingConfirmations: 0
};

// Tracking de métricas
const trackPaymentConfirmation = (success, processingTime) => {
  integrationMetrics.totalPaymentsReceived++;
  
  if (success) {
    integrationMetrics.successfulConfirmations++;
    integrationMetrics.lastSuccessfulPayment = new Date();
  } else {
    integrationMetrics.failedConfirmations++;
  }
  
  integrationMetrics.averageProcessingTime = 
    (integrationMetrics.averageProcessingTime + processingTime) / 2;
};
```

### **Logs de Integración**
```javascript
// Logging estructurado para debugging
const logPaymentConfirmation = (adId, success, error = null) => {
  console.log({
    type: 'PAYMENT_CONFIRMATION',
    timestamp: new Date().toISOString(),
    adId,
    success,
    error: error?.message || null,
    service: 'ADS_MICROSERVICE'
  });
};
```

## 🛡️ **Validaciones de Seguridad**

### **Validación de External Reference**
```javascript
/**
 * Validar que el external_reference corresponde a un anuncio
 */
const validateExternalReference = (externalRef, adId) => {
  const expectedRef = `ad_${adId}`;
  return externalRef === expectedRef;
};
```

### **Prevención de Procesamiento Duplicado**
```javascript
/**
 * Verificar que el pago no haya sido procesado anteriormente
 */
const checkDuplicateProcessing = async (adId, mpPaymentId) => {
  const existingAd = await AdPackage.findOne({
    where: {
      id: adId,
      mpPaymentId,
      paymentStatus: 'paid'
    }
  });
  
  if (existingAd) {
    throw new Error('Pago ya procesado anteriormente');
  }
};
```

## 🔧 **Configuración de Rutas**

### **internalRoutes.js**
```javascript
import { Router } from 'express';
import internalController from '../controllers/internalController.js';
import { internalAuth } from '../middlewares/internalAuth.js';

const router = Router();

// Middleware de autenticación para todas las rutas internas
router.use(internalAuth);

// Confirmar pago de anuncio
router.post('/payments/confirm', internalController.confirmPayment);

// Health check interno
router.get('/health', internalController.healthCheck);

export default router;
```

### **Integración en Router Principal**
```javascript
// routes/index.js
import internalRoutes from './internalRoutes.js';

// Rutas internas protegidas
app.use('/api/v1/internal', internalRoutes);
```

## 🎯 **Casos de Uso**

### **Pago Exitoso de Anuncio**
```javascript
// 1. Usuario paga anuncio en MercadoPago
// 2. MercadoPago envía webhook al Backend Principal
// 3. Backend Principal procesa webhook y confirma pago
// 4. Backend Principal notifica ADS Microservice
// 5. ADS Microservice activa anuncio y asigna slots
// 6. Anuncio comienza a reproducirse según programación
```

### **Manejo de Errores**
```javascript
// Si ADS Service no está disponible
try {
  await notifyAdsService(paymentData);
} catch (error) {
  // Marcar para reintento posterior
  await PaymentRetry.create({
    paymentId: payment.id,
    adId: paymentData.referenceId,
    retryCount: 0,
    nextRetryAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutos
  });
}
```

## 🎁 **Beneficios del Sistema**

### **Para el Negocio**
- ✅ Activación automática de anuncios tras pago
- ✅ Integración transparente entre servicios
- ✅ Reducción de intervención manual
- ✅ Trazabilidad completa de pagos

### **Para Usuarios**
- ✅ Anuncios activos inmediatamente tras pago
- ✅ Experiencia fluida sin esperas
- ✅ Confirmación automática de activación
- ✅ Transparencia en el proceso

### **Para el Sistema**
- ✅ Arquitectura desacoplada y escalable
- ✅ Comunicación segura entre servicios
- ✅ Manejo robusto de errores
- ✅ Monitoreo completo de integraciones

Este sistema de integración de pagos proporciona una comunicación segura y automatizada entre el backend principal y el microservicio ADS, garantizando activación inmediata de anuncios tras confirmación de pago.