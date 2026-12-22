# hive Ads Microservice - Sistema de Estados Dinámicos Completo

## 🎯 **Descripción General**

Sistema completo de estados dinámicos basado en fechas que calcula automáticamente el estado de los anuncios según su fecha de inicio, fecha de fin y la fecha actual.

## 📊 **Estados Dinámicos Disponibles**

### **Estados Calculados Automáticamente**

#### `pending`
- **Condición**: `fecha_actual < startDate`
- **Descripción**: Anuncio creado pero aún no ha comenzado
- **Comportamiento**: No se reproduce, slots reservados

#### `active`
- **Condición**: `startDate <= fecha_actual <= endDate`
- **Descripción**: Anuncio en reproducción activa
- **Comportamiento**: Se reproduce según programación

#### `inactive`
- **Condición**: `fecha_actual > endDate`
- **Descripción**: Anuncio finalizado, fuera del período contratado
- **Comportamiento**: No se reproduce, slots liberados

#### `cancelled`
- **Condición**: Campo `status` manual = 'cancelled'
- **Descripción**: Anuncio cancelado por cliente o admin
- **Comportamiento**: No se reproduce, genera créditos si estaba pagado

## 🔄 **Función de Cálculo Dinámico**

### **calculateDynamicStatus()**
```javascript
/**
 * Calcular estado dinámico basado en fechas
 * @param {Object} adPackage - Objeto del anuncio
 * @returns {string} Estado calculado
 */
const calculateDynamicStatus = (adPackage) => {
  // Si está manualmente cancelado, mantener ese estado
  if (adPackage.status === 'cancelled') {
    return 'cancelled';
  }

  const now = new Date();
  const startDate = new Date(adPackage.startDate);
  const endDate = new Date(adPackage.endDate);

  // Normalizar fechas a medianoche para comparación precisa
  now.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);

  if (now < startDate) {
    return 'pending';
  } else if (now >= startDate && now <= endDate) {
    return 'active';
  } else {
    return 'inactive';
  }
};
```

### **Integración en Response Formatters**
```javascript
// utils/responseFormatter.js
export const formatAdPackageResponse = (adPackage) => {
  const plainAd = adPackage.get ? adPackage.get({ plain: true }) : adPackage;
  
  return {
    id: plainAd.id,
    title: plainAd.title,
    position: plainAd.position,
    dailyMinutes: plainAd.dailyMinutes,
    contractDays: plainAd.contractDays,
    totalPrice: plainAd.totalPrice,
    assetUrl: plainAd.assetUrl,
    clickUrl: plainAd.clickUrl,
    paymentStatus: plainAd.paymentStatus,
    
    // Estado dinámico calculado
    status: calculateDynamicStatus(plainAd),
    
    duration: {
      startDate: plainAd.startDate,
      endDate: plainAd.endDate,
      totalDays: plainAd.contractDays
    },
    
    createdAt: plainAd.created_at || plainAd.createdAt,
    updatedAt: plainAd.updated_at || plainAd.updatedAt
  };
};
```

## 📋 **Endpoints con Estados Dinámicos**

### GET `/api/v1/user/ads`
**Descripción:** Listar anuncios del usuario con filtro por estado dinámico

**Query params:**
- `clientId` - UUID del cliente (requerido)
- `status` - Filtro por estado: `pending`, `active`, `inactive`, `cancelled`
- `page` - Página (opcional)
- `limit` - Límite por página (opcional)

**Ejemplo de uso:**
```javascript
// Obtener solo anuncios activos
GET /api/v1/user/ads?clientId=550e8400&status=active

// Obtener anuncios pendientes de iniciar
GET /api/v1/user/ads?clientId=550e8400&status=pending

// Obtener todos los anuncios (sin filtro)
GET /api/v1/user/ads?clientId=550e8400
```

**Respuesta con estados dinámicos:**
```json
{
  "success": true,
  "ads": [
    {
      "id": "650e8400-e29b-41d4-a716-446655440200",
      "title": "Campaña Industrial Q1",
      "position": 1,
      "dailyMinutes": 80,
      "contractDays": 30,
      "totalPrice": 24000.00,
      "paymentStatus": "paid",
      "status": "active",
      "duration": {
        "startDate": "2025-01-15",
        "endDate": "2025-02-14",
        "totalDays": 30
      },
      "createdAt": "2025-01-10T10:30:45.123Z"
    },
    {
      "id": "650e8400-e29b-41d4-a716-446655440201",
      "title": "Lanzamiento Producto Febrero",
      "position": 2,
      "dailyMinutes": 160,
      "contractDays": 15,
      "totalPrice": 22032.00,
      "paymentStatus": "pending",
      "status": "pending",
      "duration": {
        "startDate": "2025-02-01",
        "endDate": "2025-02-15",
        "totalDays": 15
      },
      "createdAt": "2025-01-25T14:20:30.456Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 2,
    "pages": 1
  }
}
```

---

### GET `/api/v1/admin/:adminId`
**Descripción:** Listar todos los anuncios (admin) con filtro por estado dinámico

**Query params:**
- `status` - Filtro por estado dinámico
- `dateFrom` - Fecha inicio del rango (YYYY-MM-DD)
- `dateTo` - Fecha fin del rango (YYYY-MM-DD)
- `page` - Página
- `limit` - Límite por página

**Ejemplo de uso:**
```javascript
// Anuncios activos en enero 2025
GET /api/v1/admin/admin123?status=active&dateFrom=2025-01-01&dateTo=2025-01-31

// Anuncios que finalizaron (inactivos)
GET /api/v1/admin/admin123?status=inactive

// Anuncios pendientes de iniciar
GET /api/v1/admin/admin123?status=pending
```

---

## 🔧 **Implementación en Services**

### **adSimpleService.js - Filtro por Estado**
```javascript
/**
 * Obtener anuncios con filtro de estado dinámico
 */
async getAds(clientId, filters = {}) {
  const { status, page, limit } = filters;
  
  // Query base
  let whereClause = { clientId };
  
  // Si hay filtro de estado, aplicar lógica dinámica
  if (status) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    switch (status) {
      case 'pending':
        whereClause.startDate = { [Op.gt]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'active':
        whereClause.startDate = { [Op.lte]: now };
        whereClause.endDate = { [Op.gte]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'inactive':
        whereClause.endDate = { [Op.lt]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'cancelled':
        whereClause.status = 'cancelled';
        break;
    }
  }
  
  const queryOptions = {
    where: whereClause,
    order: [['created_at', 'DESC']]
  };
  
  // Aplicar paginación si se proporciona
  if (page && limit) {
    const offset = (page - 1) * limit;
    queryOptions.limit = parseInt(limit);
    queryOptions.offset = offset;
    
    const { count, rows } = await AdPackage.findAndCountAll(queryOptions);
    
    return {
      ads: rows.map(formatAdPackageResponse),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    };
  }
  
  // Sin paginación, devolver todos
  const ads = await AdPackage.findAll(queryOptions);
  return { ads: ads.map(formatAdPackageResponse) };
}
```

### **adminService.js - Filtro Administrativo**
```javascript
/**
 * Obtener todos los anuncios con filtros avanzados
 */
async getAllAds(filters = {}) {
  const { status, dateFrom, dateTo, page = 1, limit = 10 } = filters;
  
  let whereClause = {};
  
  // Filtro por rango de fechas
  if (dateFrom || dateTo) {
    const dateFilter = {};
    if (dateFrom) dateFilter[Op.gte] = new Date(dateFrom);
    if (dateTo) dateFilter[Op.lte] = new Date(dateTo);
    
    whereClause[Op.or] = [
      { startDate: dateFilter },
      { endDate: dateFilter },
      {
        startDate: { [Op.lte]: dateTo || new Date() },
        endDate: { [Op.gte]: dateFrom || new Date('1900-01-01') }
      }
    ];
  }
  
  // Filtro por estado dinámico
  if (status) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    switch (status) {
      case 'pending':
        whereClause.startDate = { [Op.gt]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'active':
        whereClause.startDate = { [Op.lte]: now };
        whereClause.endDate = { [Op.gte]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'inactive':
        whereClause.endDate = { [Op.lt]: now };
        whereClause.status = { [Op.ne]: 'cancelled' };
        break;
        
      case 'cancelled':
        whereClause.status = 'cancelled';
        break;
    }
  }
  
  const offset = (page - 1) * limit;
  
  const { count, rows } = await AdPackage.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']]
  });
  
  return {
    ads: rows.map(formatAdPackageResponse),
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: count,
      pages: Math.ceil(count / limit)
    }
  };
}
```

## 🎨 **Frontend Integration**

### **Función de Texto de Estado**
```javascript
// Frontend - Función para mostrar estado en UI
const getStatusText = (status) => {
  const statusTexts = {
    pending: {
      text: 'Pendiente',
      color: 'orange',
      icon: '⏳',
      description: 'El anuncio comenzará pronto'
    },
    active: {
      text: 'Activo',
      color: 'green',
      icon: '✅',
      description: 'Anuncio en reproducción'
    },
    inactive: {
      text: 'Finalizado',
      color: 'gray',
      icon: '⏹️',
      description: 'Período de contrato terminado'
    },
    cancelled: {
      text: 'Cancelado',
      color: 'red',
      icon: '❌',
      description: 'Anuncio cancelado'
    }
  };
  
  return statusTexts[status] || statusTexts.inactive;
};
```

### **Componente de Estado Visual**
```javascript
// React Component para mostrar estado
const AdStatusBadge = ({ status }) => {
  const statusInfo = getStatusText(status);
  
  return (
    <div className={`status-badge status-${status}`}>
      <span className="status-icon">{statusInfo.icon}</span>
      <span className="status-text">{statusInfo.text}</span>
      <div className="status-tooltip">{statusInfo.description}</div>
    </div>
  );
};
```

## 📊 **Dashboard de Estados**

### **Métricas por Estado**
```javascript
// Endpoint: GET /admin/:adminId/dashboard
{
  "adsByStatus": {
    "pending": {
      "count": 12,
      "totalMinutes": 9600,
      "estimatedRevenue": 86400.00
    },
    "active": {
      "count": 45,
      "totalMinutes": 36000,
      "currentRevenue": 324000.00
    },
    "inactive": {
      "count": 128,
      "totalMinutes": 102400,
      "completedRevenue": 921600.00
    },
    "cancelled": {
      "count": 8,
      "totalMinutes": 6400,
      "lostRevenue": 57600.00
    }
  },
  "transitions": {
    "pendingToActive": 15, // Anuncios que iniciaron hoy
    "activeToInactive": 8, // Anuncios que finalizaron hoy
    "activeToCancelled": 2  // Anuncios cancelados hoy
  }
}
```

### **Alertas Automáticas**
```javascript
/**
 * Job diario para detectar transiciones de estado
 */
async checkStatusTransitions() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  
  // Anuncios que inician hoy
  const startingToday = await AdPackage.findAll({
    where: {
      startDate: now,
      status: { [Op.ne]: 'cancelled' }
    }
  });
  
  // Anuncios que finalizan hoy
  const endingToday = await AdPackage.findAll({
    where: {
      endDate: now,
      status: { [Op.ne]: 'cancelled' }
    }
  });
  
  console.log(`📅 Transiciones hoy: ${startingToday.length} inician, ${endingToday.length} finalizan`);
  
  // Enviar notificaciones a clientes
  for (const ad of startingToday) {
    await notifyAdStarting(ad);
  }
  
  for (const ad of endingToday) {
    await notifyAdEnding(ad);
  }
}
```

## 🔍 **Validaciones de Estado**

### **Validación en Reproducción**
```javascript
/**
 * Solo reproducir anuncios en estado 'active'
 */
async getCurrentAdForPosition(position) {
  const currentMinute = getCurrentMinute();
  const today = new Date().toISOString().split('T')[0];
  
  const slot = await MinuteSlot.findOne({
    where: {
      position,
      minuteOfDay: currentMinute,
      slotDate: today,
      packageId: { [Op.ne]: null }
    },
    include: [{
      model: AdPackage,
      as: 'adPackage',
      where: {
        // Solo anuncios activos
        startDate: { [Op.lte]: new Date() },
        endDate: { [Op.gte]: new Date() },
        status: { [Op.ne]: 'cancelled' },
        paymentStatus: 'paid'
      }
    }]
  });
  
  if (slot && slot.adPackage) {
    return formatAdForPlayback(slot.adPackage);
  }
  
  // Devolver anuncio hive por defecto
  return getDefaultHouseAd(position);
}
```

## 🎯 **Casos de Uso**

### **Anuncio Programado para el Futuro**
```javascript
// Anuncio creado el 15/01 para iniciar el 01/02
const adPackage = {
  startDate: '2025-02-01',
  endDate: '2025-02-15',
  status: null // No cancelado
};

// Estado el 25/01: 'pending'
// Estado el 05/02: 'active'  
// Estado el 20/02: 'inactive'
```

### **Filtrado por Estado en Dashboard**
```javascript
// Admin quiere ver solo anuncios activos
GET /admin/admin123?status=active

// Cliente quiere ver anuncios que van a iniciar
GET /user/ads?clientId=550e8400&status=pending

// Reporte de anuncios finalizados en enero
GET /admin/admin123?status=inactive&dateFrom=2025-01-01&dateTo=2025-01-31
```

## 🎁 **Beneficios del Sistema**

### **Para Usuarios**
- ✅ Visibilidad clara del estado de sus anuncios
- ✅ Comprensión inmediata de cuándo inician/finalizan
- ✅ Filtrado eficiente por estado de interés
- ✅ Notificaciones automáticas de transiciones

### **Para Administradores**
- ✅ Dashboard en tiempo real de estados
- ✅ Métricas precisas por estado
- ✅ Detección automática de transiciones
- ✅ Reportes filtrados por período y estado

### **Para el Sistema**
- ✅ Cálculo automático sin campos adicionales
- ✅ Consistencia garantizada basada en fechas
- ✅ Performance optimizada con queries específicas
- ✅ Mantenimiento simplificado del estado

Este sistema de estados dinámicos proporciona una gestión automática y precisa del ciclo de vida de los anuncios basado en fechas reales.