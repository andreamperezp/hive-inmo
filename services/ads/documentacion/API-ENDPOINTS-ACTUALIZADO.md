# hive Ads Microservice - API Endpoints

## 📋 Resumen de Endpoints

**Total de endpoints**: 18  
**Versión API**: v1  
**Base URL**: `http://localhost:3003/api/v1`  
**Autenticación**: No requerida (clientId en body/query)  
**Response Formatters**: Centralizados para consistencia

## 🎯 Categorías de Endpoints

### 👤 User Ads (8 endpoints)
Gestión de anuncios con Response Formatters

### 🔧 Admin Ads (4 endpoints)  
Panel administrativo con dashboard optimizado

### 📺 System Playback (4 endpoints)
Reproducción en tiempo real + WebSocket broadcast

### 💰 Pricing (4 endpoints)
Calculadora dinámica con precios configurables por admin

---

## 👤 USER ADS ENDPOINTS

### 1. Crear Anuncio
```http
POST /api/v1/user/ads
```

**Descripción**: Crear nuevo anuncio con fechas específicas y verificación de capacidad.

**Request Body**:
```json
{
  "clientId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Mi Anuncio Promocional",
  "assetFile": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
  "clickUrl": "https://example.com",
  "position": 1,
  "dailyMinutes": 80,
  "contractDays": 30,
  "startDate": "2025-02-01"
}
```

**Validaciones**:
- `position`: Solo 1, 2, 3, 4
- `dailyMinutes`: Solo 80, 160, 240, 320, 400
- `contractDays`: Entre 15 y 365
- `startDate`: Formato YYYY-MM-DD, no fechas pasadas
- `assetFile`: Base64, máximo 100MB

**Response 201**:
```json
{
  "ad": {
    "id": "uuid",
    "clientId": "uuid",
    "title": "Mi Anuncio Promocional",
    "assetUrl": "https://bucket.s3.amazonaws.com/ads/file.jpg",
    "clickUrl": "https://example.com",
    "position": 1,
    "dailyMinutes": 80,
    "contractDays": 30,
    "status": "pending",
    "paymentStatus": "pending",
    "expiresAt": "2025-03-02T23:59:59.999Z",
    "created_at": "2025-01-28T10:00:00.000Z"
  },
  "payment": {
    "paymentId": "payment-uuid",
    "mercadoPago": {
      "preferenceId": "mp-preference-id",
      "initPoint": "https://www.mercadopago.com.ar/checkout/..."
    }
  }
}
```

**Error 409 - Capacidad Insuficiente**:
```json
{
  "error": "Insufficient Capacity",
  "message": "No hay capacidad suficiente para las fechas seleccionadas",
  "details": {
    "position": 1,
    "dailyMinutes": 160,
    "unavailableDates": ["2025-02-15", "2025-02-20"],
    "suggestions": [
      "Puedes crear anuncios de: 80 minutos diarios",
      "Franja con más disponibilidad: Madrugada (120 minutos)"
    ]
  }
}
```

### 2. Listar Mis Anuncios
```http
GET /api/v1/user/ads?clientId=uuid&page=1&limit=10&status=active
```

**Query Parameters**:
- `clientId` (required): UUID del cliente
- `page` (optional): Página, default 1
- `limit` (optional): Límite por página, default 10, máximo 100
- `status` (optional): active, pending, inactive, cancelled
- `paymentStatus` (optional): pending, paid, failed, refunded
- `dateFrom` (optional): Filtrar desde fecha (YYYY-MM-DD)
- `dateTo` (optional): Filtrar hasta fecha (YYYY-MM-DD)

**Response 200**:
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Mi Anuncio",
      "position": 1,
      "dailyMinutes": 80,
      "status": "active",
      "paymentStatus": "paid",
      "expiresAt": "2025-03-02T23:59:59.999Z",
      "created_at": "2025-01-28T10:00:00.000Z"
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

### 3. Obtener Anuncio por ID
```http
GET /api/v1/user/ads/:id
```

**Request Body**:
```json
{
  "clientId": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Response 200**:
```json
{
  "ad": {
    "id": "uuid",
    "clientId": "uuid",
    "title": "Mi Anuncio",
    "assetUrl": "https://bucket.s3.amazonaws.com/ads/file.jpg",
    "clickUrl": "https://example.com",
    "position": 1,
    "dailyMinutes": 80,
    "contractDays": 30,
    "status": "active",
    "paymentStatus": "paid",
    "expiresAt": "2025-03-02T23:59:59.999Z",
    "created_at": "2025-01-28T10:00:00.000Z",
    "updated_at": "2025-01-28T10:00:00.000Z"
  }
}
```

### 4. Actualizar Anuncio
```http
PUT /api/v1/user/ads/:id
```

**Request Body**:
```json
{
  "clientId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Título Actualizado",
  "assetFile": "data:image/jpeg;base64,/9j/4AAQ...",
  "clickUrl": "https://nuevo-sitio.com"
}
```

**Nota**: Solo se pueden actualizar `title`, `assetFile` y `clickUrl`. No se puede cambiar posición, minutos o fechas.

**Response 200**:
```json
{
  "message": "Anuncio actualizado exitosamente",
  "ad": {
    "id": "uuid",
    "title": "Título Actualizado",
    "assetUrl": "https://bucket.s3.amazonaws.com/ads/file-new.jpg",
    "clickUrl": "https://nuevo-sitio.com"
  }
}
```

### 5. Cancelar Anuncio
```http
DELETE /api/v1/user/ads/:id?clientId=uuid
```

**Response 200**:
```json
{
  "message": "Anuncio cancelado exitosamente",
  "ad": {
    "id": "uuid",
    "status": "cancelled"
  },
  "remainingMinutes": 240,
  "creditGenerated": true
}
```

### 6. Estadísticas del Anuncio
```http
GET /api/v1/user/ads/:id/stats
```

**Request Body**:
```json
{
  "clientId": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Response 200**:
```json
{
  "stats": {
    "adId": "uuid",
    "date": "2025-01-28",
    "totalMinutesToday": 80,
    "minutesPerPosition": {
      "1": 80
    },
    "slotsByTimeSlot": {
      "1": [15, 45, 120, 180, 240],
      "2": [380, 420, 500, 580, 650],
      "3": [750, 800, 950, 1020, 1100],
      "4": [1200, 1300, 1350, 1400, 1430]
    },
    "upcomingMinutes": [
      {
        "minute": 1200,
        "time": "20:00",
        "position": 1
      }
    ]
  }
}
```

### 7. Obtener Créditos Disponibles
```http
GET /api/v1/user/ads/credits?clientId=uuid
```

**Response 200**:
```json
{
  "credits": [
    {
      "id": "uuid",
      "clientId": "uuid",
      "remainingMinutes": 240,
      "position": 1,
      "created_at": "2025-01-28T10:00:00.000Z"
    }
  ],
  "totalMinutes": 240,
  "creditCount": 1
}
```

### 8. Verificar Disponibilidad de Fechas
```http
GET /api/v1/user/ads/availability?position=1&dailyMinutes=160&startDate=2025-02-01&endDate=2025-02-28
```

**Query Parameters**:
- `position` (required): 1, 2, 3, 4
- `dailyMinutes` (required): 80, 160, 240, 320, 400
- `startDate` (required): YYYY-MM-DD
- `endDate` (required): YYYY-MM-DD

**Response 200**:
```json
{
  "position": 1,
  "dailyMinutes": 160,
  "dateRange": {
    "startDate": "2025-02-01",
    "endDate": "2025-02-28"
  },
  "unavailableDates": [
    "2025-02-15T00:00:00.000Z",
    "2025-02-20T00:00:00.000Z"
  ],
  "totalDaysChecked": 28,
  "unavailableDaysCount": 2
}
```

---

## 🔧 ADMIN ADS ENDPOINTS

### 1. Listar Todos los Anuncios (Admin)
```http
GET /api/v1/admin/:adminId/ads?page=1&limit=20&status=active&position=1
```

**Path Parameters**:
- `adminId` (required): UUID del administrador

**Query Parameters**:
- `page`, `limit`: Paginación
- `status`: active, pending, inactive, cancelled
- `paymentStatus`: pending, paid, failed, refunded
- `position`: 1, 2, 3, 4
- `clientId`: Filtrar por cliente específico
- `dateFrom`: Filtrar desde fecha (YYYY-MM-DD)
- `dateTo`: Filtrar hasta fecha (YYYY-MM-DD)

**Response 200**:
```json
{
  "data": [
    {
      "id": "uuid",
      "clientId": "uuid",
      "title": "Anuncio Cliente A",
      "position": 1,
      "dailyMinutes": 160,
      "status": "active",
      "paymentStatus": "paid",
      "expiresAt": "2025-03-15T23:59:59.999Z",
      "created_at": "2025-01-20T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

### 2. Ocupación por Posición y Franja
```http
GET /api/v1/admin/:adminId/ads/occupancy?date=2025-01-28
```

**Path Parameters**:
- `adminId` (required): UUID del administrador

**Query Parameters**:
- `date` (optional): Fecha específica (YYYY-MM-DD), default hoy

**Response 200**:
```json
{
  "date": "2025-01-28",
  "occupancyByPosition": {
    "1": {
      "totalSlots": 1440,
      "occupiedSlots": 1200,
      "availableSlots": 240,
      "occupancyPercentage": 83.33,
      "byTimeSlot": {
        "1": { "occupied": 300, "available": 60 },
        "2": { "occupied": 300, "available": 60 },
        "3": { "occupied": 300, "available": 60 },
        "4": { "occupied": 300, "available": 60 }
      }
    }
  },
  "summary": {
    "totalSlotsAllPositions": 5760,
    "totalOccupiedSlots": 4800,
    "globalOccupancyPercentage": 83.33
  }
}
```

### 3. Actualizar Anuncio (Admin)
```http
PATCH /api/v1/admin/:adminId/ads/:id
```

**Path Parameters**:
- `adminId` (required): UUID del administrador
- `id` (required): UUID del anuncio

**Request Body**:
```json
{
  "title": "Nuevo Título",
  "status": "blocked",
  "paymentStatus": "paid",
  "description": "Descripción administrativa"
}
```

**Response 200**:
```json
{
  "message": "Anuncio actualizado por administrador",
  "ad": {
    "id": "uuid",
    "title": "Nuevo Título",
    "status": "blocked",
    "paymentStatus": "paid"
  }
}
```

### 4. Eliminar Anuncio (Admin Override)
```http
DELETE /api/v1/admin/:adminId/ads/:id
```

**Path Parameters**:
- `adminId` (required): UUID del administrador
- `id` (required): UUID del anuncio

**Response 200**:
```json
{
  "message": "Anuncio eliminado por administrador",
  "ad": {
    "id": "uuid",
    "status": "cancelled"
  }
}
```

---

## 📺 SYSTEM PLAYBACK ENDPOINTS

### 1. Anuncios Actuales (Todas las Posiciones)
```http
GET /api/v1/ads/all-positions/now
```

**Response 200**:
```json
{
  "timestamp": "2025-01-28T15:30:00.000Z",
  "currentMinute": 930,
  "currentAds": {
    "1": {
      "id": "uuid",
      "title": "Anuncio Posición 1",
      "assetUrl": "https://bucket.s3.amazonaws.com/ads/file1.jpg",
      "clickUrl": "https://example1.com",
      "clientId": "uuid"
    },
    "2": null,
    "3": {
      "id": "uuid",
      "title": "Anuncio Posición 3",
      "assetUrl": "https://bucket.s3.amazonaws.com/ads/file3.jpg",
      "clickUrl": "https://example3.com",
      "clientId": "uuid"
    },
    "4": {
      "id": "hive-ad",
      "title": "hive Institucional",
      "assetUrl": "https://bucket.s3.amazonaws.com/hive/institutional.jpg",
      "clickUrl": "http://localhost:3000/",
      "clientId": "hive"
    }
  }
}
```

### 2. Anuncio Actual por Posición
```http
GET /api/v1/ads/position/:position/current
```

**Path Parameters**:
- `position` (required): 1, 2, 3, 4

**Response 200**:
```json
{
  "position": 1,
  "currentMinute": 930,
  "currentAd": {
    "id": "uuid",
    "title": "Mi Anuncio",
    "assetUrl": "https://bucket.s3.amazonaws.com/ads/file.jpg",
    "clickUrl": "https://example.com",
    "clientId": "uuid",
    "remainingSeconds": 25
  }
}
```

### 3. Próximo Anuncio por Posición
```http
GET /api/v1/ads/position/:position/next
```

**Path Parameters**:
- `position` (required): 1, 2, 3, 4

**Response 200**:
```json
{
  "position": 1,
  "currentMinute": 930,
  "nextAd": {
    "id": "uuid",
    "title": "Próximo Anuncio",
    "assetUrl": "https://bucket.s3.amazonaws.com/ads/next.jpg",
    "clickUrl": "https://next-example.com",
    "clientId": "uuid",
    "scheduledMinute": 945,
    "scheduledTime": "15:45",
    "minutesUntil": 15
  }
}
```

### 4. Programación del Día
```http
GET /api/v1/ads/schedule?date=2025-01-28&position=1
```

**Query Parameters**:
- `date` (optional): YYYY-MM-DD, default hoy
- `position` (optional): 1, 2, 3, 4, default todas

**Response 200**:
```json
{
  "date": "2025-01-28",
  "schedule": {
    "1": [
      {
        "minute": 15,
        "time": "00:15",
        "adId": "uuid",
        "title": "Anuncio Madrugada"
      },
      {
        "minute": 45,
        "time": "00:45",
        "adId": "uuid",
        "title": "Otro Anuncio"
      }
    ]
  },
  "summary": {
    "totalSlots": 1440,
    "occupiedSlots": 1200,
    "availableSlots": 240
  }
}
```

---

## 💰 PRICING ENDPOINTS

### 1. Calcular Precio Dinámico (Múltiples Posiciones)
```http
POST /api/v1/pricing/calculate
```

**Request Body (Una posición)**:
```json
{
  "positions": [
    {
      "position": 1,
      "dailyMinutes": 160,
      "contractDays": 30
    }
  ]
}
```

**Request Body (Múltiples posiciones)**:
```json
{
  "positions": [
    {
      "position": 1,
      "dailyMinutes": 80,
      "contractDays": 15
    },
    {
      "position": 2,
      "dailyMinutes": 160,
      "contractDays": 30
    }
  ]
}
```

**Validaciones**:
- `positions`: Array no vacío
- `position`: Solo 1, 2, 3, 4
- `dailyMinutes`: Solo 80, 160, 240, 320, 400
- `contractDays`: Entre 15 y 365

**Response 200**:
```json
{
  "message": "Precio calculado exitosamente",
  "pricing": {
    "positions": [
      {
        "position": 1,
        "dailyMinutes": 80,
        "pricePerMinute": 10.00,
        "dailyCost": 800.00,
        "totalPrice": 12000.00,
        "breakdown": {
          "basePrice": "$10.00/minuto",
          "calculation": "$10.00 × 80 minutos × 15 días"
        }
      }
    ],
    "totalPrice": 12000.00
  }
}
```

### 2. Obtener Precios por Posición
```http
GET /api/v1/pricing/positions
```

**Response 200**:
```json
{
  "message": "Precios por posición",
  "prices": [
    {
      "position": 1,
      "name": "Superior Izquierda",
      "dimensions": "257x257px",
      "pricePerMinute": 10.00,
      "isActive": true
    },
    {
      "position": 2,
      "name": "Inferior Izquierda",
      "dimensions": "257x257px",
      "pricePerMinute": 9.17,
      "isActive": true
    },
    {
      "position": 3,
      "name": "Lateral Derecha",
      "dimensions": "393x524px",
      "pricePerMinute": 7.50,
      "isActive": true
    },
    {
      "position": 4,
      "name": "Centro Inferior",
      "dimensions": "600x126px",
      "pricePerMinute": 6.67,
      "isActive": true
    }
  ]
}
```

### 3. Simulador de Precios
```http
GET /api/v1/pricing/simulator?position=1&days=30
```

**Query Parameters**:
- `position` (required): 1, 2, 3, 4
- `days` (required): Número de días

**Response 200**:
```json
{
  "position": 1,
  "contractDays": 30,
  "simulations": [
    {
      "dailyMinutes": 80,
      "totalPrice": 24000.00,
      "dailyPrice": 800.00
    },
    {
      "dailyMinutes": 160,
      "totalPrice": 48000.00,
      "dailyPrice": 1600.00
    }
  ]
}
```

### 4. Comparativa de Posiciones
```http
GET /api/v1/pricing/compare?dailyMinutes=160&contractDays=30
```

**Query Parameters**:
- `dailyMinutes` (required): 80, 160, 240, 320, 400
- `contractDays` (required): 15-365

**Response 200**:
```json
{
  "dailyMinutes": 160,
  "contractDays": 30,
  "comparison": [
    {
      "position": 1,
      "name": "Premium",
      "totalPrice": 48000.00,
      "pricePerMinute": 10.00,
      "savings": 0
    },
    {
      "position": 2,
      "name": "Estándar",
      "totalPrice": 44016.00,
      "pricePerMinute": 9.17,
      "savings": 3984.00
    }
  ]
}
```

---

## 🚨 Códigos de Error Comunes

### 400 Bad Request
```json
{
  "error": "Bad Request",
  "message": "Position must be 1, 2, 3, or 4"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Ad not found"
}
```

### 409 Insufficient Capacity
```json
{
  "error": "Insufficient Capacity",
  "message": "No hay capacidad suficiente para las fechas seleccionadas",
  "details": {
    "position": 1,
    "dailyMinutes": 160,
    "unavailableDates": ["2025-02-15"],
    "suggestions": ["Puedes crear anuncios de: 80 minutos diarios"]
  }
}
```

### 422 Validation Error
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "dailyMinutes must be one of: 80, 160, 240, 320, 400",
    "startDate cannot be in the past"
  ]
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

---

## 📊 Notas de Implementación

### Paginación Estándar
- `page`: Número de página (default: 1)
- `limit`: Elementos por página (default: 10, máximo: 100)
- Response incluye objeto `pagination` con totales

### Formato de Fechas
- **Input**: YYYY-MM-DD (ej: "2025-01-28")
- **Output**: ISO 8601 (ej: "2025-01-28T10:00:00.000Z")

### Validación de Archivos
- **Formato**: Base64 con data URL (ej: "data:image/jpeg;base64,...")
- **Tipos permitidos**: JPEG, PNG, GIF
- **Tamaño máximo**: 100MB
- **Upload**: Automático a AWS S3

### Sistema de Slots
- **Total por día**: 1440 slots (minutos) por posición
- **Franjas horarias**: 4 franjas de 6 horas (360 minutos cada una)
- **Distribución**: Automática y equitativa entre franjas
- **Verificación**: Capacidad en tiempo real antes de crear anuncio

### Estados de Anuncio
- **pending**: Antes de la fecha de inicio
- **active**: Dentro del rango de fechas
- **inactive**: Después de la fecha de fin
- **cancelled**: Cancelado por usuario o admin

### Estados de Pago
- **pending**: Esperando confirmación de pago
- **paid**: Pago confirmado, slots asignados
- **failed**: Pago rechazado
- **refunded**: Reembolso procesado

---

**Última actualización**: 28-01-2025  
**Endpoints verificados**: 18/18 ✅
