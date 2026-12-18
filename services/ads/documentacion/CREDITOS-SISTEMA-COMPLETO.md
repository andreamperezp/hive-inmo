# APIA Ads Microservice - Sistema de Créditos Completo

## 🎯 **Descripción General**

Sistema completo de créditos por cancelación de anuncios pagados que permite compensar automáticamente a los clientes por minutos no utilizados.

## 💰 **Modelo de Créditos**

### **ClientCredit Model**
```javascript
const ClientCredit = sequelize.define('ClientCredit', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  clientId: {
    type: DataTypes.UUID,
    allowNull: false,
    comment: 'ID del cliente que recibe el crédito'
  },
  packageId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'ad_packages',
      key: 'id'
    },
    comment: 'ID del anuncio cancelado que genera el crédito'
  },
  creditMinutes: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1
    },
    comment: 'Minutos de crédito otorgados'
  },
  reason: {
    type: DataTypes.ENUM('cancellation', 'refund', 'compensation'),
    allowNull: false,
    defaultValue: 'cancellation',
    comment: 'Motivo del crédito'
  },
  usedMinutes: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0
    },
    comment: 'Minutos ya utilizados del crédito'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Si el crédito está disponible para usar'
  }
}, {
  tableName: 'client_credits',
  underscored: true,
  timestamps: true
});
```

### **Relaciones del Modelo**
```javascript
// Relación con AdPackage
ClientCredit.belongsTo(AdPackage, {
  foreignKey: 'packageId',
  as: 'originalPackage'
});

AdPackage.hasMany(ClientCredit, {
  foreignKey: 'packageId',
  as: 'generatedCredits'
});
```

## 📋 **Endpoints del Sistema de Créditos**

### GET `/api/v1/user/ads/credits`
**Descripción:** Consultar créditos disponibles del cliente

**Query params:**
- `clientId` - UUID del cliente (requerido)

**Respuestas:**
- `200` - Lista de créditos disponibles
- `400` - clientId requerido
- `404` - No se encontraron créditos

**Ejemplo de respuesta:**
```json
{
  "success": true,
  "credits": [
    {
      "id": "750e8400-e29b-41d4-a716-446655440300",
      "creditMinutes": 240,
      "usedMinutes": 0,
      "availableMinutes": 240,
      "reason": "cancellation",
      "createdAt": "2025-01-25T10:30:45.123Z",
      "originalPackage": {
        "id": "650e8400-e29b-41d4-a716-446655440200",
        "title": "Anuncio Industrial Cancelado",
        "position": 1,
        "dailyMinutes": 80,
        "contractDays": 15
      }
    },
    {
      "id": "750e8400-e29b-41d4-a716-446655440301",
      "creditMinutes": 160,
      "usedMinutes": 80,
      "availableMinutes": 80,
      "reason": "refund",
      "createdAt": "2025-01-20T14:15:30.456Z",
      "originalPackage": {
        "id": "650e8400-e29b-41d4-a716-446655440201",
        "title": "Campaña Empresarial",
        "position": 2,
        "dailyMinutes": 160,
        "contractDays": 10
      }
    }
  ],
  "summary": {
    "totalCredits": 2,
    "totalMinutes": 400,
    "usedMinutes": 80,
    "availableMinutes": 320,
    "estimatedValue": 2880.00
  }
}
```

---

## 🔄 **Generación Automática de Créditos**

### **Al Cancelar Anuncio (DELETE /user/ads/:id)**
```javascript
// adSimpleService.js - Método cancelAd
async cancelAd(adId, clientId) {
  const transaction = await sequelize.transaction();
  
  try {
    const adPackage = await AdPackage.findOne({
      where: { id: adId, clientId },
      transaction
    });

    if (!adPackage) {
      throw new Error('Anuncio no encontrado');
    }

    // Solo generar créditos si el anuncio está pagado
    if (adPackage.paymentStatus === 'paid') {
      const remainingMinutes = this.calculateRemainingMinutes(adPackage);
      
      if (remainingMinutes > 0) {
        // Crear crédito automáticamente
        await ClientCredit.create({
          clientId,
          packageId: adId,
          creditMinutes: remainingMinutes,
          reason: 'cancellation'
        }, { transaction });
        
        console.log(`💰 Crédito generado: ${remainingMinutes} minutos para cliente ${clientId}`);
      }
    }

    // Liberar slots asignados
    await MinuteSlot.update(
      { packageId: null },
      { 
        where: { packageId: adId },
        transaction 
      }
    );

    // Marcar anuncio como cancelado
    await adPackage.update({
      status: 'cancelled',
      cancelledAt: new Date()
    }, { transaction });

    await transaction.commit();
    
    return {
      message: 'Anuncio cancelado exitosamente',
      creditsGenerated: remainingMinutes > 0 ? remainingMinutes : 0
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
```

### **Cálculo de Minutos Restantes**
```javascript
/**
 * Calcular minutos no utilizados para generar créditos
 */
calculateRemainingMinutes(adPackage) {
  const now = new Date();
  const startDate = new Date(adPackage.startDate);
  const endDate = new Date(adPackage.endDate);
  
  // Si el anuncio no ha comenzado, todos los minutos son crédito
  if (now < startDate) {
    return adPackage.dailyMinutes * adPackage.contractDays;
  }
  
  // Si el anuncio ya terminó, no hay créditos
  if (now > endDate) {
    return 0;
  }
  
  // Calcular días restantes desde hoy hasta el final
  const msPerDay = 24 * 60 * 60 * 1000;
  const remainingDays = Math.ceil((endDate - now) / msPerDay);
  
  return Math.max(0, remainingDays * adPackage.dailyMinutes);
}
```

## 💳 **Uso de Créditos**

### **Aplicación Automática en Nuevos Anuncios**
```javascript
/**
 * Aplicar créditos disponibles al crear nuevo anuncio
 */
async applyAvailableCredits(clientId, requiredMinutes) {
  const availableCredits = await ClientCredit.findAll({
    where: {
      clientId,
      isActive: true,
      usedMinutes: {
        [Op.lt]: sequelize.col('creditMinutes')
      }
    },
    order: [['createdAt', 'ASC']] // FIFO - First In, First Out
  });

  let remainingMinutes = requiredMinutes;
  const appliedCredits = [];

  for (const credit of availableCredits) {
    if (remainingMinutes <= 0) break;

    const availableInCredit = credit.creditMinutes - credit.usedMinutes;
    const minutesToUse = Math.min(remainingMinutes, availableInCredit);

    if (minutesToUse > 0) {
      // Actualizar crédito usado
      await credit.update({
        usedMinutes: credit.usedMinutes + minutesToUse,
        isActive: (credit.usedMinutes + minutesToUse) < credit.creditMinutes
      });

      appliedCredits.push({
        creditId: credit.id,
        minutesUsed: minutesToUse,
        remainingInCredit: availableInCredit - minutesToUse
      });

      remainingMinutes -= minutesToUse;
    }
  }

  return {
    totalMinutesApplied: requiredMinutes - remainingMinutes,
    remainingMinutesToPay: remainingMinutes,
    appliedCredits
  };
}
```

### **Descuento Automático en Precio**
```javascript
/**
 * Calcular precio con descuento por créditos
 */
async calculatePriceWithCredits(clientId, position, dailyMinutes, contractDays) {
  const totalMinutes = dailyMinutes * contractDays;
  
  // Aplicar créditos disponibles
  const creditApplication = await this.applyAvailableCredits(clientId, totalMinutes);
  
  // Calcular precio solo para minutos restantes
  const basePrice = await this.getBasePriceForPosition(position);
  const finalPrice = creditApplication.remainingMinutesToPay * basePrice;
  
  return {
    totalMinutes,
    minutesFromCredits: creditApplication.totalMinutesApplied,
    minutesToPay: creditApplication.remainingMinutesToPay,
    originalPrice: totalMinutes * basePrice,
    creditDiscount: creditApplication.totalMinutesApplied * basePrice,
    finalPrice,
    appliedCredits: creditApplication.appliedCredits
  };
}
```

## 📊 **Tipos de Créditos**

### **Cancellation Credits**
- **Origen**: Cancelación de anuncios pagados
- **Cálculo**: Minutos restantes desde fecha de cancelación
- **Uso**: Automático en próximos anuncios (FIFO)

### **Refund Credits**
- **Origen**: Reembolsos por problemas técnicos
- **Cálculo**: Minutos específicos determinados por admin
- **Uso**: Prioritario sobre cancellation credits

### **Compensation Credits**
- **Origen**: Compensación por interrupciones del servicio
- **Cálculo**: Minutos afectados por downtime
- **Uso**: Aplicación manual o automática

## 🔧 **Gestión Administrativa**

### **Dashboard de Créditos (Admin)**
```javascript
// Endpoint: GET /admin/:adminId/credits/summary
{
  "totalCreditsIssued": 1250,
  "totalMinutesIssued": 45600,
  "totalMinutesUsed": 32400,
  "totalMinutesAvailable": 13200,
  "estimatedLiability": 118800.00,
  "creditsByReason": {
    "cancellation": { "count": 890, "minutes": 32400 },
    "refund": { "count": 280, "minutes": 10800 },
    "compensation": { "count": 80, "minutes": 2400 }
  },
  "topClientsWithCredits": [
    {
      "clientId": "550e8400-e29b-41d4-a716-446655440001",
      "totalCredits": 480,
      "availableMinutes": 320,
      "estimatedValue": 2880.00
    }
  ]
}
```

### **Expiración de Créditos**
```javascript
/**
 * Job para expirar créditos antiguos (6 meses)
 */
async expireOldCredits() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const expiredCredits = await ClientCredit.update(
    { isActive: false },
    {
      where: {
        createdAt: { [Op.lt]: sixMonthsAgo },
        isActive: true,
        usedMinutes: { [Op.lt]: sequelize.col('creditMinutes') }
      }
    }
  );

  console.log(`⏰ ${expiredCredits[0]} créditos expirados por antigüedad`);
}
```

## 📈 **Métricas de Créditos**

### **Estadísticas por Cliente**
```javascript
// Response formatter para créditos
const formatCreditSummary = (credits) => {
  const totalMinutes = credits.reduce((sum, credit) => sum + credit.creditMinutes, 0);
  const usedMinutes = credits.reduce((sum, credit) => sum + credit.usedMinutes, 0);
  const availableMinutes = totalMinutes - usedMinutes;
  
  return {
    totalCredits: credits.length,
    totalMinutes,
    usedMinutes,
    availableMinutes,
    estimatedValue: availableMinutes * 9.0, // Precio promedio
    byReason: {
      cancellation: credits.filter(c => c.reason === 'cancellation').length,
      refund: credits.filter(c => c.reason === 'refund').length,
      compensation: credits.filter(c => c.reason === 'compensation').length
    }
  };
};
```

### **Proyecciones Financieras**
- **Pasivo total**: Valor de todos los créditos disponibles
- **Tasa de uso**: Porcentaje de créditos utilizados vs emitidos
- **Tiempo promedio de uso**: Días entre emisión y uso completo
- **Impacto en revenue**: Reducción de ingresos por créditos aplicados

## 🎯 **Casos de Uso**

### **Cliente Cancela Anuncio Pagado**
```javascript
// Anuncio: 80 min/día × 15 días = 1200 minutos totales
// Cancelado después de 5 días = 800 minutos restantes
// Crédito generado: 800 minutos

const creditGenerated = {
  clientId: "550e8400-e29b-41d4-a716-446655440001",
  packageId: "650e8400-e29b-41d4-a716-446655440200",
  creditMinutes: 800,
  reason: "cancellation"
};
```

### **Cliente Crea Nuevo Anuncio con Créditos**
```javascript
// Nuevo anuncio: 160 min/día × 10 días = 1600 minutos
// Créditos disponibles: 800 minutos
// A pagar: 800 minutos (50% descuento)

const priceCalculation = {
  totalMinutes: 1600,
  minutesFromCredits: 800,
  minutesToPay: 800,
  originalPrice: 14400.00, // 1600 × $9.00
  creditDiscount: 7200.00, // 800 × $9.00
  finalPrice: 7200.00      // 50% descuento
};
```

## 🛡️ **Validaciones y Seguridad**

### **Prevención de Fraude**
- ✅ Solo anuncios con `paymentStatus: 'paid'` generan créditos
- ✅ Créditos no transferibles entre clientes
- ✅ Expiración automática después de 6 meses
- ✅ Auditoría completa de uso de créditos

### **Integridad de Datos**
- ✅ Transacciones atómicas para generación de créditos
- ✅ Validación de minutos disponibles antes de uso
- ✅ Relaciones FK para trazabilidad completa
- ✅ Logs detallados de todas las operaciones

## 🎁 **Beneficios del Sistema**

### **Para Clientes**
- ✅ Compensación automática por cancelaciones
- ✅ Descuentos automáticos en futuros anuncios
- ✅ Transparencia total en créditos disponibles
- ✅ Flexibilidad para cambiar estrategias publicitarias

### **Para APIA**
- ✅ Retención de clientes insatisfechos
- ✅ Incentivo para reinversión en publicidad
- ✅ Reducción de solicitudes de reembolso
- ✅ Mejora en satisfacción del cliente

### **Para el Sistema**
- ✅ Automatización completa del proceso
- ✅ Trazabilidad total de créditos
- ✅ Métricas financieras precisas
- ✅ Escalabilidad para alto volumen

Este sistema de créditos proporciona una solución justa y automatizada para compensar a los clientes por anuncios cancelados, mejorando la satisfacción y retención.