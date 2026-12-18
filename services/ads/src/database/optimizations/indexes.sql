-- 🚀 ÍNDICES CRÍTICOS PARA OPTIMIZACIÓN DE ANUNCIOS
-- Ejecutar en PostgreSQL para mejorar performance significativamente

-- Índice compuesto principal para búsquedas de slots
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_minute_slots_position_date_package 
ON minute_slots(position, slot_date, package_id);

-- Índice para slots disponibles (package_id IS NULL)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_minute_slots_available 
ON minute_slots(position, slot_date, time_slot) 
WHERE package_id IS NULL;

-- Índice para queries por minuto del día
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_minute_slots_minute_position 
ON minute_slots(minute_of_day, position, slot_date);

-- Índice para time_slot queries
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_minute_slots_timeslot 
ON minute_slots(time_slot, position, slot_date, package_id);

-- Índice para queries de capacidad
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_minute_slots_capacity 
ON minute_slots(position, slot_date) 
INCLUDE (time_slot, package_id);

-- Verificar índices creados
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'minute_slots'
ORDER BY indexname;