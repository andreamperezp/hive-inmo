# hive Ads Microservice - Sistema de Precios

## 💰 Visión General

Sistema de precios **completamente simplificado** con tarifas fijas por posición y minutos múltiplos de 80.

### 🎯 Principios del Nuevo Sistema
- **Precios fijos**: Sin multiplicadores complejos
- **Minutos múltiplos de 80**: Solo 80, 160, 240, 320, 400 minutos diarios
- **4 posiciones fijas**: Tarifas específicas por posición
- **Distribución automática**: 20 minutos por franja horaria base
- **Cálculo simple**: `minutos × precio_por_minuto × días`

---

## 📊 Tarifas por Posición

### Precios Fijos por Minuto

| Posición | Nombre | Precio/min | Precio/hora | Precio/día (máx) |
|----------|--------|------------|-------------|------------------|
| 1        | Premium | $10.00 | $600.00 | $14,400.00 |
| 2        | Estándar | $9.17 | $550.00 | $13,200.00 |
| 3        | Económica | $7.50 | $450.00 | $10,800.00 |
| 4        | Básica | $6.67 | $400.00 | $9,600.00 |

### Ingresos Máximos Mensuales (100% ocupación)

| Posición | Ingresos/mes | Ingresos/año |
|----------|--------------|--------------|
| 1        | $432,000 | $5,184,000 |
| 2        | $396,000 | $4,752,000 |
| 3        | $324,000 | $3,888,000 |
| 4        | $288,000 | $3,456,000 |
| **Total** | **$1,440,000** | **$17,280,000** |

---

## ⏰ Minutos Diarios Permitidos

### Opciones Disponibles (Múltiplos de 80)

| Minutos Diarios | Minutos por Franja | Descripción |
|-----------------|-------------------|-------------|
| 80 | 20 | Paquete básico - 20 min en cada franja |
| 160 | 40 | Paquete estándar - 40 min en cada franja |
| 240 | 60 | Paquete premium - 60 min en cada franja |
| 320 | 80 | Paquete empresarial - 80 min en cada franja |
| 400 | 100 | Paquete máximo - 100 min en cada franja |

### Distribución Automática en Franjas

```
Franja 1: Madrugada (00:00 - 05:59) → 360 minutos disponibles
Franja 2: Mañana (06:00 - 11:59)    → 360 minutos disponibles  
Franja 3: Tarde (12:00 - 17:59)     → 360 minutos disponibles
Franja 4: Noche (18:00 - 23:59)     → 360 minutos disponibles

Total por posición: 1440 minutos/día
```

---

## 🧮 Calculadora de Precios

### Fórmula Base
```
Precio Total = Minutos Diarios × Precio por Minuto × Días de Contrato
```

### Ejemplos de Cálculo

#### Ejemplo 1: Anuncio Básico
```
Posición: 4 (Básica)
Minutos diarios: 80
Días de contrato: 30
Precio por minuto: $6.67

Cálculo: 80 × $6.67 × 30 = $16,008.00
```

#### Ejemplo 2: Anuncio Premium
```
Posición: 1 (Premium)
Minutos diarios: 160
Días de contrato: 90
Precio por minuto: $10.00

Cálculo: 160 × $10.00 × 90 = $144,000.00
```

#### Ejemplo 3: Anuncio Máximo
```
Posición: 1 (Premium)
Minutos diarios: 400
Días de contrato: 365
Precio por minuto: $10.00

Cálculo: 400 × $10.00 × 365 = $1,460,000.00
```

---

## 📈 Simulador de Precios

### Comparativa por Posición (160 minutos, 30 días)

| Posición | Precio Total | Ahorro vs Pos 1 | % Diferencia |
|----------|--------------|------------------|--------------|
| 1 (Premium) | $48,000.00 | - | 0% |
| 2 (Estándar) | $44,016.00 | $3,984.00 | -8.3% |
| 3 (Económica) | $36,000.00 | $12,000.00 | -25.0% |
| 4 (Básica) | $32,016.00 | $15,984.00 | -33.3% |

### Comparativa por Duración (Posición 1, 160 minutos)

| Días | Precio Total | Precio/día | Descuento |
|------|--------------|------------|-----------|
| 15 | $24,000.00 | $1,600.00 | 0% |
| 30 | $48,000.00 | $1,600.00 | 0% |
| 60 | $96,000.00 | $1,600.00 | 0% |
| 90 | $144,000.00 | $1,600.00 | 0% |
| 180 | $288,000.00 | $1,600.00 | 0% |
| 365 | $584,000.00 | $1,600.00 | 0% |

**Nota**: En el sistema actual no hay descuentos por volumen. Los precios son lineales.

---

## 🎯 Capacidad y Ocupación

### Capacidad Máxima por Posición

```
Slots totales por día: 1440 minutos
Anuncios máximos de 80 min: 18 anuncios/día
Anuncios máximos de 160 min: 9 anuncios/día
Anuncios máximos de 240 min: 6 anuncios/día
Anuncios máximos de 320 min: 4.5 → 4 anuncios/día
Anuncios máximos de 400 min: 3.6 → 3 anuncios/día
```

### Escenarios de Ocupación

#### Ocupación Conservadora (70%)
```
Slots ocupados: 1008 minutos/día/posición
Ingresos por posición 1: $10.00 × 1008 × 30 = $302,400/mes
Ingresos totales: $302,400 × 4 posiciones = $1,209,600/mes
```

#### Ocupación Realista (83%)
```
Slots ocupados: 1195 minutos/día/posición  
Ingresos por posición 1: $10.00 × 1195 × 30 = $358,500/mes
Ingresos totales: $1,152,000/mes (promedio ponderado)
```

#### Ocupación Optimista (95%)
```
Slots ocupados: 1368 minutos/día/posición
Ingresos por posición 1: $10.00 × 1368 × 30 = $410,400/mes
Ingresos totales: $1,315,200/mes (promedio ponderado)
```

---

## 💡 Estrategias de Pricing

### 1. **Pricing por Demanda**
```javascript
// Algoritmo futuro para ajuste dinámico
const getDynamicPrice = (position, timeSlot, occupancy) => {
    const basePrice = POSITION_PRICES[position];
    
    if (occupancy > 90) {
        return basePrice * 1.2; // +20% en alta demanda
    } else if (occupancy < 50) {
        return basePrice * 0.8; // -20% en baja demanda
    }
    
    return basePrice;
};
```

### 2. **Descuentos por Volumen** (Futuro)
```javascript
const getVolumeDiscount = (contractDays) => {
    if (contractDays >= 365) return 0.15;      // 15% descuento anual
    if (contractDays >= 180) return 0.10;      // 10% descuento semestral
    if (contractDays >= 90) return 0.05;       // 5% descuento trimestral
    return 0;                                  // Sin descuento
};
```

### 3. **Precios por Franja Horaria** (Futuro)
```javascript
const TIME_SLOT_MULTIPLIERS = {
    1: 0.7,  // Madrugada: -30%
    2: 1.0,  // Mañana: precio base
    3: 1.2,  // Tarde: +20% (horario premium)
    4: 1.1   // Noche: +10%
};
```

---

## 📊 API de Precios

### Endpoint: Calcular Precio Dinámico
```http
POST /api/v1/pricing/calculate
```

**Request (Una posición)**:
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

**Request (Múltiples posiciones)**:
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
    },
    {
      "position": 3,
      "dailyMinutes": 240,
      "contractDays": 45
    }
  ]
}
```

**Response (Múltiples posiciones)**:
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
      },
      {
        "position": 2,
        "dailyMinutes": 80,
        "pricePerMinute": 9.17,
        "dailyCost": 733.60,
        "totalPrice": 11004.00,
        "breakdown": {
          "basePrice": "$9.17/minuto",
          "calculation": "$9.17 × 80 minutos × 15 días"
        }
      },
      {
        "position": 3,
        "dailyMinutes": 80,
        "pricePerMinute": 7.50,
        "dailyCost": 600.00,
        "totalPrice": 9000.00,
        "breakdown": {
          "basePrice": "$7.50/minuto",
          "calculation": "$7.50 × 80 minutos × 15 días"
        }
      }
    ],
    "dailyMinutes": 80,
    "contractDays": 15,
    "totalPrice": 32004.00
  }
}
```

### Endpoint: Obtener Precios por Posición
```http
GET /api/v1/pricing/positions
```

**Response**:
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

### Endpoint: Administración de Precios (Super Admin)
```http
GET /api/v1/pricing/admin/:adminId/positions
PATCH /api/v1/pricing/admin/:adminId/positions/:position/price
```

**PATCH Request**:
```json
{
  "basePrice": 12.50
}
```

**PATCH Response**:
```json
{
  "message": "Precio actualizado exitosamente",
  "update": {
    "position": 1,
    "name": "Superior Izquierda",
    "oldPrice": 10.00,
    "newPrice": 12.50,
    "updatedAt": "2025-01-28T10:30:00.000Z"
  }
}
```

---

## 🎯 Casos de Uso Comunes

### Startup Pequeña
```
Presupuesto: $5,000/mes
Estrategia: Una posición económica
Request: { "positions": [4], "dailyMinutes": 80, "contractDays": 18 }
Cálculo: 80 × $6.67 × 18 = $9,604.80
Resultado: Dentro del presupuesto
```

### Empresa Mediana
```
Presupuesto: $25,000/mes
Estrategia: Múltiples posiciones para mayor alcance
Request: { "positions": [3, 4], "dailyMinutes": 80, "contractDays": 30 }
Cálculo: 
  - Posición 3: 80 × $7.50 × 30 = $18,000.00
  - Posición 4: 80 × $6.67 × 30 = $16,008.00
  - Total: $34,008.00 (excede)
Alternativa: { "positions": [4], "dailyMinutes": 160, "contractDays": 30 }
Cálculo: 160 × $6.67 × 30 = $32,016.00 (excede)
Mejor opción: { "positions": [3], "dailyMinutes": 160, "contractDays": 20 }
Cálculo: 160 × $7.50 × 20 = $24,000.00
```

### Corporación Grande
```
Presupuesto: $100,000/mes
Estrategia: Cobertura completa en todas las posiciones
Request: { "positions": [1, 2, 3, 4], "dailyMinutes": 80, "contractDays": 30 }
Cálculo:
  - Posición 1: 80 × $10.00 × 30 = $24,000.00
  - Posición 2: 80 × $9.17 × 30 = $22,008.00
  - Posición 3: 80 × $7.50 × 30 = $18,000.00
  - Posición 4: 80 × $6.67 × 30 = $16,008.00
  - Total: $80,016.00
Sobra: $19,984.00 para extender contrato o aumentar minutos
```

### Campaña Estacional
```
Objetivo: Máxima visibilidad en temporada alta
Request: { "positions": [1, 2], "dailyMinutes": 240, "contractDays": 15 }
Cálculo:
  - Posición 1: 240 × $10.00 × 15 = $36,000.00
  - Posición 2: 240 × $9.17 × 15 = $33,012.00
  - Total: $69,012.00
Beneficio: Alta visibilidad en posiciones premium por tiempo limitado
```

---

## 📈 Proyecciones de Ingresos

### Escenario Conservador (70% ocupación)
```
Posición 1: 1008 min/día × $10.00 × 30 días = $302,400/mes
Posición 2: 1008 min/día × $9.17 × 30 días = $277,300/mes  
Posición 3: 1008 min/día × $7.50 × 30 días = $226,800/mes
Posición 4: 1008 min/día × $6.67 × 30 días = $201,600/mes

Total mensual: $1,008,100
Total anual: $12,097,200
```

### Escenario Realista (83% ocupación)
```
Minutos promedio ocupados: 1195/día/posición
Precio promedio ponderado: $8.34/minuto

Cálculo: 1195 × $8.34 × 30 × 4 posiciones = $1,194,372/mes
Total anual: $14,332,464
```

### Escenario Optimista (95% ocupación)
```
Minutos ocupados: 1368/día/posición
Precio promedio: $8.34/minuto

Cálculo: 1368 × $8.34 × 30 × 4 posiciones = $1,365,062/mes
Total anual: $16,380,744
```

---

## 🔄 Comparación con Sistema Anterior

### Sistema Anterior (Complejo)
- ❌ Bloques de 60 segundos con múltiples anuncios
- ❌ Precios variables con multiplicadores
- ❌ Posiciones dinámicas configurables
- ❌ Algoritmo greedy complejo
- ❌ Cálculos con segundos fraccionables

### Sistema Actual (Simplificado)
- ✅ Slots individuales por minuto
- ✅ Precios fijos por posición
- ✅ 4 posiciones fijas
- ✅ Distribución automática en franjas
- ✅ Cálculo lineal simple

### Beneficios de la Simplificación
1. **Transparencia**: Precios claros y predecibles
2. **Facilidad de uso**: Cálculo mental simple
3. **Menos errores**: Sin multiplicadores complejos
4. **Mejor UX**: Selección rápida de opciones
5. **Mantenimiento**: Código más simple y robusto

---

## 🚀 Roadmap de Pricing

### Fase 1 (Actual) ✅
- [x] Precios fijos por posición
- [x] Minutos múltiplos de 80
- [x] Calculadora básica
- [x] API de precios

### Fase 2 (Q2 2025)
- [ ] Descuentos por volumen
- [ ] Precios por franja horaria
- [ ] Promociones especiales
- [ ] Pricing dinámico básico

### Fase 3 (Q3 2025)
- [ ] Machine Learning para precios
- [ ] Subastas en tiempo real
- [ ] Precios por demografía
- [ ] Optimización automática

### Fase 4 (Q4 2025)
- [ ] Pricing personalizado por cliente
- [ ] Contratos enterprise
- [ ] API de pricing externa
- [ ] Integración con CRM

---

## 💼 Consideraciones Comerciales

### Competitividad
- **Google Ads**: $1-2 por click (CPM variable)
- **Facebook Ads**: $0.50-3.00 por click
- **hive Ads**: $6.67-10.00 por minuto garantizado

### Ventajas Competitivas
1. **Tiempo garantizado**: Minutos específicos asegurados
2. **Sin competencia por clicks**: Precio fijo independiente del CTR
3. **Audiencia específica**: Sector industrial argentino
4. **Transparencia total**: Sin costos ocultos
5. **Flexibilidad**: Contratos desde 15 días

### Estrategia de Penetración
1. **Mes 1-3**: Precios de lanzamiento (-20%)
2. **Mes 4-6**: Precios estándar
3. **Mes 7-12**: Optimización basada en datos
4. **Año 2+**: Pricing dinámico inteligente

Este sistema de precios simplificado garantiza transparencia, facilidad de uso y escalabilidad comercial para hive Ads.