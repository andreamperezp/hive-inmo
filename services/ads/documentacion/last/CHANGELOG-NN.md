# Changelog - hive Ads Simplified Microservice

## [Unreleased]

### Added
- Sistema de validación AWS S3 mejorado: Validación automática de credenciales al iniciar servidor [17-11-2025]
- Middleware awsValidator: Verificación de configuración AWS con mensajes específicos por tipo de error [17-11-2025]
- Manejo específico de errores S3: Códigos de error categorizados (credenciales, bucket, permisos, red) [17-11-2025]
- Validación de archivos mejorada: Detección de errores de formato, tamaño y tipo de archivo [17-11-2025]
- Función validateAWSConfig: Verificación de variables de entorno AWS requeridas [17-11-2025]
- Función assignSlotsOptimized: Nueva función con SQL directo para asignación masiva de slots [17-11-2025]
- Función ensureSlotsExist: Verificación optimizada de slots existentes antes de generación [17-11-2025]
- Script src/database/optimizations/indexes.sql: Índices críticos para optimización de queries de slots [17-11-2025]

### Changed
- Endpoint POST /pricing/calculate: Modificado para aceptar array de posiciones múltiples [14-11-2025]
- PricingService.calculateMultiplePositions: Simplificado para mantener estructura original con array de posiciones [14-11-2025]
- Validador validatePriceCalculation: Actualizado para validar array de posiciones con dailyMinutes y contractDays únicos [14-11-2025]
- feat: Optimizar la asignación y generación de slots para múltiples fechas [14-11-2025]
- Función createAd optimizada: Validación previa sin transacción y upload S3 paralelo con creación [17-11-2025]
- Validación assetUrl en modelo AdPackage: Permite valor temporal 'pending' durante creación optimizada [17-11-2025]
- Generación de slots con chunks: Procesamiento en lotes de 5000 para evitar memory issues [17-11-2025]
- Query SQL de asignación: Cambio de ANY() a IN() para compatibilidad con PostgreSQL [17-11-2025]

### Added
- Endpoint POST /admin/:adminId/slots/reset-daily: Resetear y regenerar slots diarios con anuncios pagados [13-11-2025]
- Filtro de rango de fechas en GET /admin/:adminId: Parámetros dateFrom y dateTo para anuncios activos [13-11-2025]
- Método resetDailySlots en AdminAdController: Elimina todos los slots del día y los regenera [13-11-2025]
- Método checkDateCapacityForReset: Verificación de capacidad durante reseteo de slots [13-11-2025]
- Método assignSlotsForDate: Asignación de slots específicos durante reseteo [13-11-2025]
- Método getTimeSlotForMinute: Utilidad para calcular franja horaria por minuto [13-11-2025]
- Campo basePrice en modelo AdPosition: Precio base por minuto configurable por super admin [12-11-2025]
- Endpoint GET /pricing/admin/:adminId/positions: Obtener todas las posiciones con precios (solo super admin) [12-11-2025]
- Endpoint PATCH /pricing/admin/:adminId/positions/:position/price: Actualizar precio base de posición (solo super admin) [12-11-2025]
- Validador validatePriceUpdate: Validación de actualización de precios con límites [12-11-2025]
- Migración add-base-price-to-ad-positions: Agregar campo basePrice con valores iniciales [12-11-2025]
- Seeder demo-ad-positions: Inicializar posiciones con precios base según documentación [12-11-2025]

### Changed
- Rutas de pricing admin: Cambiadas para usar adminId como parámetro de URL en lugar de body [13-11-2025]
- Filtro de fechas en adminAdController: De fecha específica a rango de fechas (dateFrom/dateTo) [13-11-2025]
- Lógica de filtrado: Ahora muestra anuncios activos en el período, no solo por fecha de creación [13-11-2025]
- Middleware de validación: Actualizado de validateSuperAdmin a validateSuperAdminParam [13-11-2025]
- Estructura de endpoints admin: Consistencia total con patrón /:adminId/ en todas las rutas [13-11-2025]
- PricingService refactorizado: Usar precios de base de datos en lugar de constantes estáticas [12-11-2025]
- Métodos de pricing convertidos a asíncronos: calculatePrice y getPricesByPosition ahora usan BD [12-11-2025]
- Sistema de precios dinámico: Precios obtenidos desde AdPosition.basePrice con fallback [12-11-2025]
- Middleware adminAuth aplicado: Protección de endpoints de administración de precios [12-11-2025]

### Removed
- Funcionalidad de pausa de anuncios: Eliminado endpoint PATCH /toggle [12-11-2025]
- Endpoint admin PATCH /pause: Removido del panel administrativo [12-11-2025]
- Campo `isPaused` del sistema de reproducción: Ya no se filtra por estado pausado [12-11-2025]
- Ruta GET /admin/:adminId/ads/:id: Eliminada por ser innecesaria [13-11-2025]
- Parámetro date: Reemplazado por dateFrom y dateTo en filtros de admin [13-11-2025]

### Fixed
- Endpoint de disponibilidad de fechas: Corregida lógica que marcaba fechas disponibles como ocupadas [13-11-2025]
- Query de disponibilidad optimizada: Ahora cuenta correctamente slots disponibles (packageId IS NULL) [13-11-2025]
- Fechas sin slots generados: Ahora se consideran disponibles automáticamente [13-11-2025]
- Generación automática de slots: Mejorada para funcionar dentro de transacciones [13-11-2025]
- Error "MinuteSlot is not defined": Agregados imports correctos en métodos helper de AdminAdController [13-11-2025]
- Error de timestamps snake_case: Corregido createdAt por created_at en filtros de fecha [13-11-2025]
- Vulnerabilidad CSRF en WebSocket: Agregada autenticación y validación de origen [13-11-2025]
- Manejo de errores en Socket.IO: Implementado try/catch en todos los eventos [13-11-2025]
- Filtro de usuario en GET /user/ads: Ahora requiere clientId como query param para mostrar solo anuncios del usuario específico [13-11-2025]
- Lógica de créditos en cancelación: Solo genera remainingMinutes y créditos si el anuncio tiene paymentStatus 'paid' [13-11-2025]
- Problema de slots vacíos: Endpoint de reseteo permite regenerar slots con anuncios pagados [13-11-2025]
- Estadísticas de anuncios: Los anuncios con paymentStatus 'paid' ahora aparecen correctamente [13-11-2025]
- Dashboard de ocupación: Muestra ocupación real después del reseteo de slots [13-11-2025]
- Sistema de créditos por cancelación: Tabla client_credits para minutos no utilizados [12-11-2025]
- Endpoint GET /user/ads/credits: Consultar créditos disponibles por cliente [12-11-2025]
- Endpoint PATCH /admin/ads/:id/payment: Actualizar estado de pago desde admin [12-11-2025]
- Endpoint GET /admin/dashboard: Dashboard de estadísticas administrativas [12-11-2025]
- Endpoint GET /ads/minute-position/:position/minute/:minute: Consulta por minuto específico [12-11-2025]
- Sección completa de pricing: 5 endpoints para cálculos y validaciones [12-11-2025]
- Validación de contrato mínimo: 15 días mínimos de contratación obligatorios [12-11-2025]
- Error de validación isUrl en creación de anuncios: Corregida validación para permitir valor temporal 'pending' [17-11-2025]
- Error de sintaxis SQL en assignSlotsOptimized: Corregido ANY() por IN() para compatibilidad PostgreSQL [17-11-2025]

### Performance
- Optimización crítica de creación de anuncios: 80-90% mejora en velocidad de procesamiento [17-11-2025]
- Validación previa de capacidad: Evita rollbacks costosos verificando disponibilidad antes de transacción [17-11-2025]
- Upload S3 paralelo: Asset upload simultáneo con creación de AdPackage y asignación de slots [17-11-2025]
- SQL directo para asignación: Reemplaza loops JavaScript con query SQL optimizada para miles de slots [17-11-2025]

### Security
- Postman Collection actualizada: 24 endpoints organizados en 5 secciones [12-11-2025]
- Sistema de cancelación: DELETE ahora genera créditos automáticamente [12-11-2025]
- Filtro de reproducción: Solo ads con paymentStatus 'paid' se muestran [12-11-2025]
- Modelo ClientCredit: Relaciones con AdPackage para tracking de créditos [12-11-2025]

## [1.0.0] - 28-01-2025

### Added - Sistema de Anuncios Simplificado
- **Sistema de slots por minuto**: Transformación completa de bloques de 60s a slots individuales por minuto (1440 slots/día por posición) [12-11-2025]
- **Modelo AdPackage simplificado**: Campo `position` (integer) único por anuncio, eliminado `allowedPositions` array [12-11-2025]
- **Sistema de precios fijo**: Tarifas por posición ($10.00, $9.17, $7.50, $6.67) con calculadora automática [12-11-2025]
- **Minutos múltiplos de 80**: Solo acepta 80, 160, 240, 320, 400 minutos diarios [12-11-2025]
- **Distribución automática**: 20 minutos por franja horaria para anuncios de 80 min base [12-11-2025]
- **4 posiciones fijas**: Sistema limitado a posiciones 1, 2, 3, 4 únicamente [12-11-2025]
- **Fechas específicas**: Campo `startDate` obligatorio para seleccionar días consecutivos del anuncio [12-11-2025]

### Added - Endpoints de Usuario
- **POST /api/v1/user/ads**: Crear anuncio con fechas específicas y validación de capacidad [12-11-2025]
- **GET /api/v1/user/ads**: Listar anuncios propios con filtros y paginación [12-11-2025]
- **GET /api/v1/user/ads/:id**: Obtener anuncio específico por ID [12-11-2025]
- **PUT /api/v1/user/ads/:id**: Actualizar título, asset o clickUrl [12-11-2025]
- **PATCH /api/v1/user/ads/:id/toggle**: Pausar/reanudar anuncio [12-11-2025]
- **DELETE /api/v1/user/ads/:id**: Eliminar anuncio (soft delete) [12-11-2025]
- **GET /api/v1/user/ads/:id/stats**: Estadísticas detalladas del anuncio [12-11-2025]
- **GET /api/v1/user/ads/availability**: Verificar disponibilidad de fechas para DayPicker [12-11-2025]

### Added - Endpoints de Administrador
- **GET /api/v1/admin/ads**: Listar todos los anuncios con filtros avanzados [12-11-2025]
- **GET /api/v1/admin/ads/occupancy**: Ocupación detallada por posición y franja horaria [12-11-2025]
- **GET /api/v1/admin/ads/:id**: Obtener anuncio específico (vista admin) [12-11-2025]
- **PATCH /api/v1/admin/ads/:id**: Actualizar anuncio desde panel admin [12-11-2025]
- **DELETE /api/v1/admin/ads/:id**: Eliminar anuncio (admin override) [12-11-2025]

### Added - Sistema de Capacidad Inteligente
- **Verificación previa**: Chequeo de disponibilidad en todas las fechas antes de crear anuncio [12-11-2025]
- **Errores detallados**: Información específica sobre disponibilidad por franja horaria [12-11-2025]
- **Sugerencias automáticas**: Alternativas viables cuando no hay capacidad suficiente [12-11-2025]
- **Validación de fechas**: No permite fechas pasadas, máximo 365 días de contrato [12-11-2025]

### Added - Servicios Core
- **adSimpleService**: Service principal con lógica de asignación de slots y manejo de errores [12-11-2025]
- **pricingService**: Calculadora de precios con tarifas fijas por posición [12-11-2025]
- **Database Manager**: Gestión centralizada de modelos AdPackage y MinuteSlot [12-11-2025]
- **Error Handler mejorado**: Manejo específico de errores de capacidad insuficiente (409) [12-11-2025]

### Added - Validaciones y Seguridad
- **Validación de archivos**: Solo imágenes/GIFs, máximo 100MB [12-11-2025]
- **Validación de posiciones**: Únicamente 1, 2, 3, 4 permitidas [12-11-2025]
- **Validación de minutos**: Solo múltiplos de 80 (80, 160, 240, 320, 400) [12-11-2025]
- **Validación de fechas**: Formato YYYY-MM-DD, no fechas pasadas [12-11-2025]
- **Validación de capacidad**: Verificación en tiempo real de disponibilidad [12-11-2025]

### Changed - Arquitectura Simplificada
- **Eliminación masiva**: Reducción de ~50 archivos a 12 archivos esenciales [12-11-2025]
- **Modelo único**: AdPackage con `position` integer en lugar de array complejo [12-11-2025]
- **Slots individuales**: MinuteSlot por minuto específico vs bloques de 60 segundos [12-11-2025]
- **Distribución fija**: 4 franjas de 6 horas con 20 min por franja automático [12-11-2025]
- **Precios simplificados**: Tarifas fijas sin multiplicadores complejos [12-11-2025]

### Changed - Postman Collection
- **Nueva collection**: hive_Ads_Simplified.postman_collection.json con 23 endpoints [12-11-2025]
- **Organización por categorías**: User Ads, Admin Ads, System endpoints [12-11-2025]
- **Ejemplos actualizados**: Requests con nuevo formato de fechas específicas [12-11-2025]
- **Variables simplificadas**: Menos variables de entorno requeridas [12-11-2025]

### Removed - Limpieza de Código Legacy
- **Sistema de bloques**: Eliminado AdBlock, AdBlockItem, BlockConfig [12-11-2025]
- **Posiciones dinámicas**: Eliminado AdPosition, ahora 4 posiciones fijas [12-11-2025]
- **Configuraciones complejas**: Eliminado HouseAdConfig y configuraciones variables [12-11-2025]
- **Cron jobs**: Eliminado GenerateBlocks y CleanupExpired [12-11-2025]
- **WebSocket**: Eliminado Socket.IO y notificaciones en tiempo real [12-11-2025]
- **Endpoints legacy**: Eliminados todos los endpoints del sistema anterior [12-11-2025]

### Performance - Optimizaciones
- **Capacidad máxima**: 72 anuncios/día teórico, 60 anuncios/día práctico (83% ocupación) [12-11-2025]
- **Ingresos proyectados**: $1,440,288/mes teórico, $1,152,000/mes realista [12-11-2025]
- **Queries optimizadas**: Verificación de capacidad con Promise.all [12-11-2025]
- **Transacciones**: Manejo robusto de transacciones en creación de anuncios [12-11-2025]

---