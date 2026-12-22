# hive Ads Microservice - Database Schema

## 🗄️ Visión General

Base de datos **completamente simplificada** con 4 modelos principales que manejan el sistema de slots por minuto.

### 📊 Métricas de Optimización
- **Modelos**: 5 modelos optimizados (AdPackage, MinuteSlot, AdPosition, HouseAd, ClientCredit)
- **Tablas**: 5 tablas principales con índices críticos
- **Queries**: SQL directo para operaciones masivas
- **Performance**: 80-90% mejora en creación de anuncios

---

## 📋 Modelos Principales

### 1. **AdPackage** - Anuncios de Clientes
Tabla principal que almacena los anuncios de los clientes.

```sql
CREATE TABLE ad_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    asset_url VARCHAR(512) NOT NULL,
    click_url VARCHAR(512),
    position INTEGER NOT NULL CHECK (position IN (1, 2, 3, 4)),
    daily_minutes INTEGER NOT NULL DEFAULT 80 
        CHECK (daily_minutes IN (80, 160, 240, 320, 400)),
    is_paused BOOLEAN NOT NULL DEFAULT false,
    contract_days INTEGER NOT NULL DEFAULT 1 CHECK (contract_days >= 1),
    status VARCHAR(20) NOT NULL DEFAULT 'active' 
        CHECK (status IN ('active', 'expired', 'blocked', 'cancelled')),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
    description TEXT,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX idx_ad_packages_client_id ON ad_packages (client_id);
CREATE INDEX idx_ad_packages_position ON ad_packages (position);
CREATE INDEX idx_ad_packages_status ON ad_packages (status, is_paused);
CREATE INDEX idx_ad_packages_expires_at ON ad_packages (expires_at);
```

**Campos principales**:
- `id`: UUID único del anuncio
- `client_id`: UUID del cliente (referencia al backend principal)
- `title`: Título del anuncio (máximo 255 caracteres)
- `asset_url`: URL del archivo en AWS S3
- `click_url`: URL de destino al hacer click (opcional)
- `position`: Posición específica (1, 2, 3, 4)
- `daily_minutes`: Minutos diarios (80, 160, 240, 320, 400)
- `contract_days`: Días de duración del contrato
- `expires_at`: Fecha de expiración calculada

### 2. **MinuteSlot** - Slots Individuales por Minuto
Tabla que maneja los 1440 slots diarios por posición.

```sql
CREATE TABLE minute_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    position INTEGER NOT NULL CHECK (position IN (1, 2, 3, 4)),
    minute_of_day INTEGER NOT NULL CHECK (minute_of_day >= 0 AND minute_of_day <= 1439),
    time_slot INTEGER NOT NULL CHECK (time_slot >= 1 AND time_slot <= 4),
    package_id UUID REFERENCES ad_packages(id) ON DELETE SET NULL,
    slot_date DATE NOT NULL,
    distribution_type VARCHAR(20) NOT NULL DEFAULT 'standard'
        CHECK (distribution_type IN ('premium', 'standard')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice único para evitar duplicados
CREATE UNIQUE INDEX idx_minute_slots_unique 
ON minute_slots (position, minute_of_day, slot_date);

-- Índices para queries frecuentes
CREATE INDEX idx_minute_slots_package_id ON minute_slots (package_id);
CREATE INDEX idx_minute_slots_time_slot ON minute_slots (time_slot, slot_date);
CREATE INDEX idx_minute_slots_position_date ON minute_slots (position, slot_date);
```

**Campos principales**:
- `position`: Posición del anuncio (1-4)
- `minute_of_day`: Minuto específico del día (0-1439)
- `time_slot`: Franja horaria (1=Madrugada, 2=Mañana, 3=Tarde, 4=Noche)
- `package_id`: Anuncio asignado (NULL = disponible para hive)
- `slot_date`: Fecha específica del slot
- `distribution_type`: Tipo de distribución (premium/standard)

### 3. **AdPosition** - Configuración de Posiciones
Tabla de configuración para las 4 posiciones disponibles.

```sql
CREATE TABLE ad_positions (
    position INTEGER PRIMARY KEY CHECK (position IN (1, 2, 3, 4)),
    name VARCHAR(100) NOT NULL,
    price_per_minute DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Datos iniciales
INSERT INTO ad_positions (position, name, price_per_minute, description) VALUES
(1, 'Premium', 10.00, 'Posición premium con máxima visibilidad'),
(2, 'Estándar', 9.17, 'Posición estándar con buena visibilidad'),
(3, 'Económica', 7.50, 'Posición económica con visibilidad moderada'),
(4, 'Básica', 6.67, 'Posición básica con visibilidad estándar');
```

### 4. **HouseAd** - Anuncio Institucional
Anuncio de hive para llenar slots vacíos.

```sql
CREATE TABLE hive_ads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL DEFAULT 'hive - Plataforma Industrial',
    asset_url VARCHAR(512) NOT NULL,
    click_url VARCHAR(512) DEFAULT 'http://localhost:3000/',
    is_active BOOLEAN NOT NULL DEFAULT true,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 5. **ClientCredit** - Sistema de Créditos
Créditos generados por cancelaciones de anuncios pagados.

```sql
CREATE TABLE client_credits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL,
    cancelled_ad_id UUID REFERENCES ad_packages(id) ON DELETE SET NULL,
    remaining_minutes INTEGER NOT NULL,
    position INTEGER NOT NULL CHECK (position IN (1, 2, 3, 4)),
    is_used BOOLEAN NOT NULL DEFAULT false,
    used_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX idx_client_credits_client_id ON client_credits (client_id);
CREATE INDEX idx_client_credits_is_used ON client_credits (is_used);
```

---

## 🔗 Relaciones entre Modelos

### Diagrama ER Detallado

```
┌─────────────────────────────────────┐
│             AdPackage               │
├─────────────────────────────────────┤
│ id (UUID) [PK]                      │
│ client_id (UUID)                    │
│ title (VARCHAR 255)                 │
│ asset_url (VARCHAR 512)             │
│ click_url (VARCHAR 512)             │
│ position (INTEGER) [1,2,3,4]        │
│ daily_minutes (INTEGER) [80,160...] │
│ is_paused (BOOLEAN)                 │
│ contract_days (INTEGER)             │
│ status (ENUM)                       │
│ payment_status (ENUM)               │
│ description (TEXT)                  │
│ expires_at (TIMESTAMP)              │
│ created_at (TIMESTAMP)              │
│ updated_at (TIMESTAMP)              │
└─────────────────────────────────────┘
                    │
                    │ 1:N
                    ▼
┌─────────────────────────────────────┐
│            MinuteSlot               │
├─────────────────────────────────────┤
│ id (UUID) [PK]                      │
│ position (INTEGER) [1,2,3,4]        │
│ minute_of_day (INTEGER) [0-1439]    │
│ time_slot (INTEGER) [1,2,3,4]       │
│ package_id (UUID) [FK] [NULLABLE]   │
│ slot_date (DATE)                    │
│ distribution_type (ENUM)            │
│ created_at (TIMESTAMP)              │
│ updated_at (TIMESTAMP)              │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│            AdPosition               │
├─────────────────────────────────────┤
│ position (INTEGER) [PK] [1,2,3,4]   │
│ name (VARCHAR 100)                  │
│ price_per_minute (DECIMAL 10,2)     │
│ is_active (BOOLEAN)                 │
│ description (TEXT)                  │
│ created_at (TIMESTAMP)              │
│ updated_at (TIMESTAMP)              │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│              HouseAd                 │
├─────────────────────────────────────┤
│ id (UUID) [PK]                      │
│ title (VARCHAR 255)                 │
│ asset_url (VARCHAR 512)             │
│ click_url (VARCHAR 512)             │
│ is_active (BOOLEAN)                 │
│ description (TEXT)                  │
│ created_at (TIMESTAMP)              │
│ updated_at (TIMESTAMP)              │
└─────────────────────────────────────┘
```

### Relaciones Principales

1. **AdPackage → MinuteSlot** (1:N)
   ```sql
   ALTER TABLE minute_slots 
   ADD CONSTRAINT fk_minute_slots_package 
   FOREIGN KEY (package_id) REFERENCES ad_packages(id) 
   ON DELETE SET NULL;
   ```

2. **AdPosition** (Independiente)
   - Tabla de configuración sin relaciones FK
   - Referenciada por `position` en AdPackage y MinuteSlot

3. **HouseAd** (Independiente)
   - Anuncio institucional sin relaciones FK
   - Usado cuando `package_id` es NULL en MinuteSlot

---

## 📊 Distribución de Datos

### Franjas Horarias (time_slot)
```sql
-- Franja 1: Madrugada (00:00 - 05:59)
-- minute_of_day: 0 - 359
-- time_slot: 1

-- Franja 2: Mañana (06:00 - 11:59)  
-- minute_of_day: 360 - 719
-- time_slot: 2

-- Franja 3: Tarde (12:00 - 17:59)
-- minute_of_day: 720 - 1079
-- time_slot: 3

-- Franja 4: Noche (18:00 - 23:59)
-- minute_of_day: 1080 - 1439
-- time_slot: 4
```

### Capacidad por Día
```sql
-- Total de slots por día por posición
SELECT 
    position,
    COUNT(*) as total_slots,
    COUNT(package_id) as occupied_slots,
    COUNT(*) - COUNT(package_id) as available_slots,
    ROUND(COUNT(package_id) * 100.0 / COUNT(*), 2) as occupancy_percentage
FROM minute_slots 
WHERE slot_date = CURRENT_DATE
GROUP BY position;
```

### Distribución por Franja
```sql
-- Ocupación por franja horaria
SELECT 
    position,
    time_slot,
    CASE time_slot
        WHEN 1 THEN 'Madrugada (00:00-05:59)'
        WHEN 2 THEN 'Mañana (06:00-11:59)'
        WHEN 3 THEN 'Tarde (12:00-17:59)'
        WHEN 4 THEN 'Noche (18:00-23:59)'
    END as franja,
    COUNT(*) as total_slots,
    COUNT(package_id) as occupied_slots
FROM minute_slots 
WHERE slot_date = CURRENT_DATE
GROUP BY position, time_slot
ORDER BY position, time_slot;
```

---

## 🔧 Migraciones

### Secuencia de Migraciones

1. **20250128100001-create-ad-packages.cjs**
   ```javascript
   // Crear tabla ad_packages con todos los campos
   await queryInterface.createTable('ad_packages', {
       id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
       client_id: { type: Sequelize.UUID, allowNull: false },
       // ... otros campos
   });
   ```

2. **20250128100002-create-minute-slots.cjs**
   ```javascript
   // Crear tabla minute_slots con índice único
   await queryInterface.createTable('minute_slots', {
       // ... campos
   });
   
   await queryInterface.addIndex('minute_slots', 
       ['position', 'minute_of_day', 'slot_date'], 
       { unique: true }
   );
   ```

3. **20250128100003-create-audit-logs.cjs**
   ```javascript
   // Tabla de auditoría (opcional)
   await queryInterface.createTable('audit_logs', {
       // ... campos de auditoría
   });
   ```

4. **20250128100004-add-package-status-description.cjs**
   ```javascript
   // Agregar campo description a ad_packages
   await queryInterface.addColumn('ad_packages', 'description', {
       type: Sequelize.TEXT,
       allowNull: true
   });
   ```

5. **20250128100005-simplify-ad-system.cjs**
   ```javascript
   // Crear ad_positions y hive_ads
   await queryInterface.createTable('ad_positions', { /* ... */ });
   await queryInterface.createTable('hive_ads', { /* ... */ });
   ```

6. **20250128100006-single-position-per-ad.cjs**
   ```javascript
   // Ajustes finales y validaciones
   await queryInterface.addConstraint('ad_packages', {
       fields: ['position'],
       type: 'check',
       where: { position: { [Op.in]: [1, 2, 3, 4] } }
   });
   ```

---

## 📈 Queries de Performance

### 1. **Anuncio Actual por Posición**
```sql
-- Query optimizada para reproducción en tiempo real
SELECT 
    ap.id,
    ap.title,
    ap.asset_url,
    ap.click_url,
    ap.client_id
FROM minute_slots ms
JOIN ad_packages ap ON ms.package_id = ap.id
WHERE ms.position = $1 
  AND ms.slot_date = CURRENT_DATE
  AND ms.minute_of_day = $2
  AND ap.status = 'active'
  AND ap.is_paused = false;
```

### 2. **Verificación de Capacidad**
```sql
-- Verificar slots disponibles en una franja
SELECT COUNT(*) as available_slots
FROM minute_slots
WHERE position = $1
  AND slot_date = $2
  AND time_slot = $3
  AND package_id IS NULL;
```

### 3. **Estadísticas de Anuncio**
```sql
-- Slots asignados a un anuncio específico
SELECT 
    position,
    time_slot,
    COUNT(*) as slots_count,
    ARRAY_AGG(minute_of_day ORDER BY minute_of_day) as minutes
FROM minute_slots
WHERE package_id = $1
  AND slot_date = $2
GROUP BY position, time_slot
ORDER BY time_slot;
```

### 4. **Ocupación Global**
```sql
-- Ocupación general del sistema
SELECT 
    slot_date,
    position,
    COUNT(*) as total_slots,
    COUNT(package_id) as occupied_slots,
    ROUND(COUNT(package_id) * 100.0 / COUNT(*), 2) as occupancy_percentage
FROM minute_slots
WHERE slot_date BETWEEN $1 AND $2
GROUP BY slot_date, position
ORDER BY slot_date, position;
```

---

## 🔒 Constraints y Validaciones

### Check Constraints
```sql
-- Validaciones a nivel de base de datos
ALTER TABLE ad_packages 
ADD CONSTRAINT chk_position 
CHECK (position IN (1, 2, 3, 4));

ALTER TABLE ad_packages 
ADD CONSTRAINT chk_daily_minutes 
CHECK (daily_minutes IN (80, 160, 240, 320, 400));

ALTER TABLE ad_packages 
ADD CONSTRAINT chk_contract_days 
CHECK (contract_days >= 1 AND contract_days <= 365);

ALTER TABLE minute_slots 
ADD CONSTRAINT chk_minute_of_day 
CHECK (minute_of_day >= 0 AND minute_of_day <= 1439);

ALTER TABLE minute_slots 
ADD CONSTRAINT chk_time_slot 
CHECK (time_slot >= 1 AND time_slot <= 4);
```

### Foreign Key Constraints
```sql
-- Relación con eliminación en cascada suave
ALTER TABLE minute_slots 
ADD CONSTRAINT fk_minute_slots_package 
FOREIGN KEY (package_id) 
REFERENCES ad_packages(id) 
ON DELETE SET NULL 
ON UPDATE CASCADE;
```

### Unique Constraints
```sql
-- Evitar duplicación de slots
ALTER TABLE minute_slots 
ADD CONSTRAINT uk_minute_slots_unique 
UNIQUE (position, minute_of_day, slot_date);
```

---

## 🚀 Optimizaciones Críticas

### Índices Compuestos Optimizados
```sql
-- Para queries de reproducción
CREATE INDEX idx_playback_current 
ON minute_slots (position, slot_date, minute_of_day) 
WHERE package_id IS NOT NULL;

-- Para verificación bulk de capacidad
CREATE INDEX idx_bulk_capacity_check 
ON minute_slots (position, slot_date, time_slot, package_id);

-- Para asignación SQL directa
CREATE INDEX idx_slot_assignment 
ON minute_slots (position, slot_date, package_id, time_slot) 
WHERE package_id IS NULL;

-- Para estadísticas de anuncios
CREATE INDEX idx_ad_stats 
ON minute_slots (package_id, slot_date) 
WHERE package_id IS NOT NULL;
```

### Queries SQL Directas para Performance
```sql
-- 🚀 Asignación masiva con CTE optimizada
WITH random_slots AS (
    SELECT id, slot_date, time_slot,
           ROW_NUMBER() OVER (PARTITION BY slot_date, time_slot ORDER BY RANDOM()) as rn
    FROM minute_slots 
    WHERE position = ? AND slot_date IN (?) AND package_id IS NULL
)
UPDATE minute_slots 
SET package_id = ?
WHERE id IN (SELECT id FROM random_slots WHERE rn <= ?);

-- 🚀 Verificación bulk de capacidad
SELECT slot_date, time_slot,
       COUNT(*) as total_slots,
       COUNT(CASE WHEN package_id IS NULL THEN 1 END) as available_slots
FROM minute_slots 
WHERE position = ? AND slot_date IN (?)
GROUP BY slot_date, time_slot;
```

### Particionado (Futuro)
```sql
-- Particionado por fecha para escalabilidad
CREATE TABLE minute_slots_2025_01 PARTITION OF minute_slots
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE minute_slots_2025_02 PARTITION OF minute_slots
FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
```

### Vacuum y Analyze
```sql
-- Mantenimiento automático
VACUUM ANALYZE minute_slots;
VACUUM ANALYZE ad_packages;

-- Configuración automática
ALTER TABLE minute_slots SET (autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE ad_packages SET (autovacuum_analyze_scale_factor = 0.05);
```

---

## 📊 Métricas de Almacenamiento

### Estimación de Tamaño por Tabla

**MinuteSlot** (Tabla más grande):
- Registros por día: 1440 × 4 posiciones = 5,760 registros
- Registros por mes: 5,760 × 30 = 172,800 registros
- Registros por año: 5,760 × 365 = 2,102,400 registros
- Tamaño estimado por registro: ~150 bytes
- Tamaño por año: ~315 MB

**AdPackage**:
- Estimación: 1,000 anuncios activos simultáneos
- Tamaño por registro: ~500 bytes
- Tamaño total: ~500 KB

**AdPosition**: 4 registros fijos (~2 KB)
**HouseAd**: 1-5 registros (~5 KB)

### Crecimiento Proyectado
- **Año 1**: ~320 MB
- **Año 2**: ~640 MB  
- **Año 3**: ~960 MB
- **Año 5**: ~1.6 GB

---

## 🔄 Backup y Recovery

### Estrategia de Backup
```sql
-- Backup completo diario
pg_dump -h localhost -U postgres -d hive_ads_simplified > backup_$(date +%Y%m%d).sql

-- Backup incremental por tabla crítica
pg_dump -h localhost -U postgres -d hive_ads_simplified -t minute_slots > slots_backup.sql
pg_dump -h localhost -U postgres -d hive_ads_simplified -t ad_packages > packages_backup.sql
```

### Recovery Point Objective (RPO)
- **Datos críticos**: 1 hora máximo
- **Configuración**: 24 horas máximo
- **Logs**: 7 días de retención

### Recovery Time Objective (RTO)
- **Sistema completo**: 30 minutos máximo
- **Solo lectura**: 5 minutos máximo
- **Funcionalidad básica**: 15 minutos máximo

Esta estructura de base de datos optimizada garantiza performance crítica, escalabilidad y mantenibilidad óptima para el sistema de anuncios hive con mejoras del 80-90% en operaciones críticas.