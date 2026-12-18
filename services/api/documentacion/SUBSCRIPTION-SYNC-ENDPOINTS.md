# APIA Backend - Subscription Sync Endpoints

## 🔄 Sistema de Sincronización con MercadoPago

### Problema Resuelto
MercadoPago **NO envía webhooks automáticos** cuando:
- Una suscripción vence
- Falla un cobro recurrente
- El usuario cancela desde MercadoPago

### Solución Implementada
1. **Cron diario** (2:00 AM): Sincroniza todas las suscripciones activas
2. **Endpoints manuales**: Para sincronización bajo demanda
3. **API de búsqueda**: Consulta estado real en MercadoPago

---

## 📋 Endpoints de Sincronización (Admin)

### 1. Sincronizar Suscripción Específica
```http
POST /api/v1/subscriptions/sync/:id
Authorization: Bearer {admin_token}
```

**Respuesta:**
```json
{
    "message": "Subscription synced",
    "result": {
        "synced": true,
        "action": "cancelled" // o "payment_failed", "paused", "no_changes"
    }
}
```

---

### 2. Sincronizar Todas las Suscripciones
```http
POST /api/v1/subscriptions/sync-all
Authorization: Bearer {admin_token}
```

**Respuesta:**
```json
{
    "message": "All subscriptions synced",
    "results": {
        "total": 50,
        "synced": 48,
        "failed": 2,
        "cancelled": 3,
        "payment_failed": 1
    }
}
```

---

### 3. Verificar Suscripciones Vencidas
```http
POST /api/v1/subscriptions/check-expired
Authorization: Bearer {admin_token}
```

**Respuesta:**
```json
{
    "message": "Expired subscriptions checked",
    "results": {
        "checked": 5
    }
}
```

---

### 4. Buscar en MercadoPago
```http
GET /api/v1/subscriptions/mp-search?status=authorized&payerEmail=test@example.com
Authorization: Bearer {admin_token}
```

**Query Parameters:**
- `payerId` (opcional): ID del pagador en MP
- `payerEmail` (opcional): Email del pagador
- `status` (opcional): Estado de suscripción

**Respuesta:**
```json
{
    "paging": {
        "offset": 0,
        "limit": 20,
        "total": 100
    },
    "results": [
        {
            "id": "2c938084726fca480172750000000000",
            "status": "authorized",
            "next_payment_date": "2025-02-01T00:00:00.000Z",
            "summarized": {
                "semaphore": "green",
                "charged_quantity": 3,
                "pending_charge_quantity": 0
            }
        }
    ]
}
```

---

## 🤖 Cron Job Automático

### Configuración
- **Frecuencia**: Diario a las 2:00 AM (Argentina)
- **Zona horaria**: America/Argentina/Buenos_Aires
- **Inicio**: Automático con el servidor

### Proceso
1. Sincroniza todas las suscripciones activas con MP
2. Verifica suscripciones vencidas (fallback)
3. Actualiza estados según respuesta de MP

### Estados Detectados
- `cancelled`: Usuario canceló en MP
- `paused`: Suscripción pausada
- `payment_failed`: Cobro fallido (semáforo rojo)
- `expired`: Fecha de vencimiento pasada

---

## 📊 Campo `summarized` de MercadoPago

### Semáforo de Estado
```javascript
{
    "semaphore": "green" | "yellow" | "red",
    "quotas": 12,                    // Total de cuotas
    "charged_quantity": 3,           // Cobros exitosos
    "charged_amount": 3000,          // Monto total cobrado
    "pending_charge_quantity": 1,    // Cobros pendientes
    "pending_charge_amount": 1000,   // Monto pendiente
    "last_charged_date": "2025-01-15T00:00:00.000Z",
    "last_charged_amount": 1000
}
```

### Interpretación
- **Green**: Todo OK, cobros al día
- **Yellow**: Algún retraso menor
- **Red**: Cobros fallidos, requiere atención

---

## 🔧 Uso Recomendado

### En Desarrollo
```bash
# Sincronizar manualmente después de crear suscripción
POST /api/v1/subscriptions/sync/{subscriptionId}

# Verificar estado en MP
GET /api/v1/subscriptions/mp-search?payerEmail=test@example.com
```

### En Producción
- El cron se ejecuta automáticamente
- Usar endpoints manuales solo para debugging
- Monitorear logs de sincronización diaria

---

## ⚠️ Notas Importantes

1. **Webhooks de MP**: Solo notifican pagos individuales, NO cambios de estado de suscripción
2. **Sincronización activa**: Necesaria para detectar cancelaciones/vencimientos
3. **Permisos**: Todos los endpoints requieren rol `super_admin`
4. **Rate limiting**: MP tiene límites de API, el cron está optimizado

---

## 📝 Logs de Ejemplo

```
🕐 [CRON] Iniciando sincronización diaria de suscripciones...
🔄 [SYNC-ALL] 50 suscripciones activas
🔄 [SYNC] Sincronizando suscripción: abc-123-def
📊 [SYNC] Estado en MP: { status: 'cancelled', semaphore: 'red' }
❌ [SYNC] Suscripción cancelada por MP
✅ [SYNC-ALL] Sincronización completada: { total: 50, synced: 48, cancelled: 3 }
```
