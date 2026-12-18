# Changelog - APIA Ads Microservice

## [Unreleased]

### Fixed
- Problema de slots ocupados antes de pago: Ahora solo se reservan tras confirmación [06-01-2026]
- Capacidad incorrecta: Fechas disponibles no se bloquean hasta que el pago sea exitoso [06-01-2026]

### Added
- Sistema de anuncios por defecto con rotación automática [12-12-2024]
- Configuración centralizada de anuncios en apiaDefaults.js (APIA, HUS, ELEMENTOS, ELEMENTAL, DESARROLLOS) [12-12-2024]
- Seeders individuales por empresa para mejor gestión granular [12-12-2024]
- Rotación inteligente basada en minuto del día para distribución equitativa [12-12-2024]
- DatabaseManager actualizado para crear múltiples anuncios por defecto automáticamente [12-12-2024]
- MinutePlaybackService con rotación entre 5 anuncios cuando no hay anuncios pagados [12-12-2024]
- Verificación y reporte de anuncios activos al iniciar servidor [12-12-2024]
- Formato de respuesta y visualización de seeders igual que backend principal [09-12-2025]
- Validaciones previas en seeders: verificación de registros existentes antes de crear [09-12-2025]
- Mensajes de consola con emojis y formato consistente (⚠️, ✅) [09-12-2025]
- Validación de dependencias en rollback: verificar anuncios activos antes de eliminar [09-12-2025]
- Comandos personalizados de seeders y migraciones igual que backend principal [09-12-2025]
- Scripts organizados con comentarios descriptivos para mejor mantenimiento [09-12-2025]
- Comandos legacy mantenidos por compatibilidad con versiones anteriores [09-12-2025]
- Comando version:tag para crear releases con tags automáticos [09-12-2025]
- Comando changelog para recordatorio de actualización manual [09-12-2025]
- Agregar campo startDate a ad_packages y optimizar cálculo de estado dinámico en anuncios [05-12-2025]
- Sistema de estados dinámicos basado en fechas para anuncios [28-01-2025]
- Nuevos estados: 'pending' (antes de fecha inicio), 'active' (en rango), 'inactive' (después de fecha fin) [28-01-2025]
- Validación de filtros de estado en endpoints admin y usuario [28-01-2025]
- Función calculateDynamicStatus() para determinar estado automáticamente [28-01-2025]
- Función formatPaymentResponse() para manejo inteligente de initPoint según entorno [28-01-2025]

### Changed
- Implementar rotación de anuncios APIA y mejorar lógica de selección en el servicio de reproducción [12-12-2024]
- Lógica de estados: Ahora se calculan dinámicamente basado en startDate, endDate y fecha actual [28-01-2025]
- Endpoint GET /admin/:adminId: Filtro por estado ahora usa estados dinámicos [28-01-2025]
- Endpoint GET /user/ads: Filtro por estado ahora usa estados dinámicos [28-01-2025]
- Response formatters: Campo 'status' ahora muestra estado dinámico calculado [28-01-2025]
- Frontend: Función getStatusText() actualizada para manejar estado 'inactive' [28-01-2025]
- Sistema de pagos: Respuesta de MercadoPago ahora devuelve solo initPoint correcto según entorno [28-01-2025]

### Fixed
- Corrección en formato de datos enviados al endpoint /pricing/calculate desde frontend [28-01-2025]
- Error 422 en cálculo de precios: datos ahora se envían en formato correcto [28-01-2025]

## [1.0.2] - 04-12-2025

### Added
- feat: agregar cálculo de precio total y actualizar formato de respuesta en anuncios [03-12-2025]
- Integración completa con MercadoPago para pagos de anuncios [26-11-2025]
- Endpoint interno POST /internal/payments/confirm para confirmación de pagos [26-11-2025]
- Middleware internalAuth para autenticación segura entre servicios [26-11-2025]
- Método confirmAdPayment en adSimpleService para procesamiento automático [26-11-2025]
- Campo mpPaymentId en modelo AdPackage para tracking de pagos MP [26-11-2025]
- Actualización automática de paymentStatus tras confirmación de pago [26-11-2025]
- Asignación automática de slots cuando pago es aprobado [26-11-2025]
- Controlador internalController para manejo de webhooks internos [26-11-2025]
- Rutas internas protegidas con API Key existente (apia-ads-secret-key-2024) [26-11-2025]
- Sistema de Response Formatters: 10 formatters centralizados para consistencia total [28-01-2025]
- Modelo ClientCredit: Sistema de créditos por cancelaciones de anuncios pagados [28-01-2025]
- Endpoint GET /api/v1/user/ads/credits: Consultar créditos disponibles [28-01-2025]
- Endpoint GET /api/v1/ads/minute-schedule/:adId: Programación específica por anuncio [28-01-2025]
- Script check-db-locks.js: Verificación y resolución automática de bloqueos [28-01-2025]
- Utilidades de validación reutilizables en utils/validators.js [28-01-2025]
- Sistema de WebSocket para anuncios en tiempo real [18-11-2025]
- Endpoint GET /api/v1/ads/all-positions/now: Obtener anuncios de todas las posiciones en una sola llamada [18-11-2025]
- Servicio adBroadcastService: Envío automático de anuncios por WebSocket cada minuto [18-11-2025]
- Controlador adAllPositionsController: Manejo de anuncios para múltiples posiciones [18-11-2025]
- Configuración Socket.IO sin restricciones CORS para desarrollo [18-11-2025]
- Auto-broadcast de anuncios: Sistema automático que envía anuncios cada 60 segundos [18-11-2025]
- Response Formatters: Sistema centralizado de formateo de respuestas para consistencia [20-11-2025]
- Endpoint GET /ads/minute-schedule/:position con parámetro adId: Ver minutos específicos de un anuncio [20-11-2025]
- Optimización de WebSocket: Solo emite cuando los anuncios cambian (cache comparison) [20-11-2025]

### Changed
- feat: optimizar cálculo de precios y validaciones para múltiples posiciones en anuncios [03-12-2025]
- Reutilización de API_KEY existente para autenticación interna [26-11-2025]
- Integración en router principal para rutas internas [26-11-2025]
- Flujo de pago optimizado: Backend Social → Webhook → ADS automático [26-11-2025]
- fix: actualizar URLs de assets en la configuración por defecto de anuncios [28/11/2025]
- Performance crítica: 80-90% mejora en creación de anuncios con optimizaciones [28-01-2025]
- Validación previa: Verificación de capacidad ANTES de transacción para evitar rollbacks [28-01-2025]
- Upload S3 paralelo: Asset upload simultáneo con creación de AdPackage [28-01-2025]
- Asignación SQL directa: Query CTE optimizada para asignación masiva de slots [28-01-2025]
- Generación de slots: Chunks de 1000 registros con pausas de 10ms para evitar bloqueos [28-01-2025]
- Verificación bulk: Capacidad de múltiples fechas en una sola query agregada [28-01-2025]
- Response Formatters: 10 formatters centralizados en todos los endpoints [28-01-2025]
- Arquitectura Controller-Service: Separación total con formatters para consistencia [28-01-2025]
- Sistema de créditos: Compensación automática por cancelaciones de anuncios pagados [28-01-2025]
- Configuración CORS de Socket.IO: Cambiada a `origin: true` para permitir cualquier origen [18-11-2025]
- Sistema de broadcast: De envío por posición individual a envío masivo con todas las posiciones [18-11-2025]
- Evento WebSocket: Cambio de `adUpdate` por posición a `allAdsUpdate` con array de posiciones [18-11-2025]
- Estructura de respuesta WebSocket: Ahora incluye array `positions` con datos de las 4 posiciones [18-11-2025]
- Rutas de minutePlaybackRoutes: Agregada ruta para endpoint de todas las posiciones [18-11-2025]
- Endpoint GET /api/v1/user/ads: Paginación opcional, si no se envían page/limit traer todos los anuncios [18-11-2025]
- Servicio adSimpleService.getAds(): Soporte para consultas con y sin paginación [18-11-2025]
- Respuestas de API: Implementación de formatters en todos los endpoints de usuario y admin [20-11-2025]
- Estructura de respuesta: `data` cambiado a `ads` para mayor claridad semántica [20-11-2025]
- Campos de timestamp: `created_at`/`updated_at` formateados a `createdAt`/`updatedAt` [20-11-2025]
- Información de duración: Agregado objeto `duration` con startDate, endDate y totalDays [20-11-2025]
- Endpoint minute-schedule: Soporte para consulta de minutos específicos por adId [20-11-2025]

### Fixed
- Manejo de errores 500 por UUID inválido: Validación previa y respuesta 400 específica [25-11-2025]
- Error SequelizeDatabaseError: Detección de código 22P02 para UUID malformado [25-11-2025]
- Endpoints con parámetro :id: Validación de formato UUID antes de query a BD [25-11-2025]
- Performance de creación: Eliminación de cuellos de botella con validación previa [28-01-2025]
- Bloqueos de base de datos: Chunks inteligentes de 1000 + pausas para evitar locks [28-01-2025]
- Queries lentas: SQL directo con CTE para asignación masiva optimizada [28-01-2025]
- Inconsistencia de respuestas: Response Formatters para estructura uniforme [28-01-2025]
- Sistema de créditos: Tracking correcto de minutos no utilizados por cancelación [28-01-2025]
- Import de asyncHandler: Corregido path de `../utils/errorHandler.js` a `../utils/asyncHandler.js` [18-11-2025]
- Error de módulo no encontrado: Solucionado problema de imports en adAllPositionsController [18-11-2025]
- Configuración WebSocket: Eliminadas validaciones de autenticación que causaban "socket hang up" [18-11-2025]
- Endpoint /api/v1/ads/all-positions/now: Corregida lógica para devolver datos reales de anuncios [18-11-2025]
- Controlador adAllPositionsController: Reimplementado usando la misma lógica que el endpoint individual [18-11-2025]

### Security
- Autenticación interna con API Key para endpoints de confirmación de pago [26-11-2025]
- Validación de external_reference para prevenir confirmaciones duplicadas [26-11-2025]
- Transacciones de BD para garantizar consistencia en confirmación de pagos [26-11-2025]

### Performance
- Optimización de broadcast: Una sola llamada HTTP en lugar de 4 llamadas individuales por posición [18-11-2025]
- Reducción de tráfico WebSocket: Un solo emit `allAdsUpdate` en lugar de 4 emits individuales [18-11-2025]
- Sincronización mejorada: Todas las posiciones se actualizan simultáneamente [18-11-2025]
- WebSocket inteligente: Solo emite cuando detecta cambios reales en anuncios (cache comparison) [20-11-2025]
- Reducción de tráfico innecesario: Evita broadcasts cuando no hay cambios de contenido [20-11-2025]
- Response formatters: Centralización de lógica de formateo para mejor performance [20-11-2025]

### Architecture
- Patrón de broadcast unificado: Sistema centralizado para envío de anuncios por WebSocket [18-11-2025]
- Separación de responsabilidades: adBroadcastService maneja lógica de WebSocket, controladores manejan HTTP [18-11-2025]
- Integración híbrida: Soporte tanto para WebSocket (tiempo real) como HTTP (fallback) [18-11-2025]

## [1.0.1] - 17-11-2025

### Added
- Endpoint POST /admin/:adminId/slots/reset-daily: Resetear y regenerar slots diarios con anuncios pagados [13-11-2025]
- Filtro de rango de fechas en GET /admin/:adminId: Parámetros dateFrom y dateTo para anuncios activos [13-11-2025]
- Función assignSlotsOptimized: Nueva función con SQL directo para asignación masiva de slots [28-01-2025]
- Función ensureSlotsExist: Verificación optimizada de slots existentes antes de generación [28-01-2025]
- Script src/database/optimizations/indexes.sql: Índices críticos para optimización de queries de slots [28-01-2025]

### Changed
- Endpoint POST /pricing/calculate: Modificado para aceptar array de posiciones múltiples [14-11-2025]
- Función createAd optimizada: Validación previa sin transacción y upload S3 paralelo con creación [28-01-2025]
- Validación assetUrl en modelo AdPackage: Permite valor temporal 'pending' durante creación optimizada [28-01-2025]
- Generación de slots con chunks: Procesamiento en lotes de 5000 para evitar memory issues [28-01-2025]
- Query SQL de asignación: Cambio de ANY() a IN() para compatibilidad con PostgreSQL [28-01-2025]
- Rutas de pricing admin: Cambiadas para usar adminId como parámetro de URL en lugar de body [13-11-2025]
- Filtro de fechas en adminAdController: De fecha específica a rango de fechas (dateFrom/dateTo) [13-11-2025]
- Lógica de filtrado: Ahora muestra anuncios activos en el período, no solo por fecha de creación [13-11-2025]
- Middleware de validación: Actualizado de validateSuperAdmin a validateSuperAdminParam [13-11-2025]
- Estructura de endpoints admin: Consistencia total con patrón /:adminId/ en todas las rutas [13-11-2025]
- PricingService refactorizado: Usar precios de base de datos en lugar de constantes estáticas [12-11-2025]
- Métodos de pricing convertidos a asíncronos: calculatePrice y getPricesByPosition ahora usan BD [12-11-2025]
- Sistema de precios dinámico: Precios obtenidos desde AdPosition.basePrice con fallback [12-11-2025]

### Removed
- Funcionalidad de pausa de anuncios: Eliminado endpoint PATCH /toggle [12-11-2025]
- Endpoint admin PATCH /pause: Removido del panel administrativo [12-11-2025]
- Campo isPaused del sistema de reproducción: Ya no se filtra por estado pausado [12-11-2025]
- Ruta GET /admin/:adminId/ads/:id: Eliminada por ser innecesaria [13-11-2025]
- Parámetro date: Reemplazado por dateFrom y dateTo en filtros de admin [13-11-2025]

### Fixed
- Endpoint de disponibilidad de fechas: Corregida lógica que marcaba fechas disponibles como ocupadas [13-11-2025]
- Query de disponibilidad optimizada: Ahora cuenta correctamente slots disponibles (packageId IS NULL) [13-11-2025]
- Fechas sin slots generados: Ahora se consideran disponibles automáticamente [13-11-2025]
- Generación automática de slots: Mejorada para funcionar dentro de transacciones [13-11-2025]
- Error "MinuteSlot is not defined": Agregados imports correctos en métodos helper de AdminAdController [13-11-2025]
- Error de timestamps snake_case: Corregido createdAt por created_at en filtros de fecha [13-11-2025]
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
- Error de validación isUrl en creación de anuncios: Corregida validación para permitir valor temporal 'pending' [28-01-2025]
- Error de sintaxis SQL en assignSlotsOptimized: Corregido ANY() por IN() para compatibilidad PostgreSQL [28-01-2025]

### Performance
- Optimización crítica de creación de anuncios: 80-90% mejora en velocidad de procesamiento [28-01-2025]
- Validación previa de capacidad: Evita rollbacks costosos verificando disponibilidad antes de transacción [28-01-2025]
- Upload S3 paralelo: Asset upload simultáneo con creación de AdPackage y asignación de slots [28-01-2025]
- SQL directo para asignación: Reemplaza loops JavaScript con query SQL optimizada para miles de slots [28-01-2025]
- Bulk operations con chunks: Generación de slots en lotes de 5000 para optimizar memoria [28-01-2025]
- Índices de base de datos: 5 índices críticos para optimizar queries de slots y capacidad [28-01-2025]
- Logging desactivado: Eliminados logs en operaciones bulk para mejorar performance [28-01-2025]

### Security
- Postman Collection actualizada: 24 endpoints organizados en 5 secciones [12-11-2025]
- Sistema de cancelación: DELETE ahora genera créditos automáticamente [12-11-2025]
- Filtro de reproducción: Solo ads con paymentStatus 'paid' se muestran [12-11-2025]
- Modelo ClientCredit: Relaciones con AdPackage para tracking de créditos [12-11-2025]

## [1.0.0] - 17-11-2025

### Added - Sistema Completo de Anuncios
- **Microservicio de anuncios**: Sistema completo para gestión de publicidad en plataforma APIA Social [17-11-2025]
- **Sistema de slots por minuto**: 1440 slots individuales por día y posición para máxima granularidad [17-11-2025]
- **4 posiciones publicitarias**: Posiciones fijas 1, 2, 3, 4 con precios diferenciados [17-11-2025]
- **Minutos múltiplos de 80**: Sistema optimizado para 80, 160, 240, 320, 400 minutos diarios [17-11-2025]
- **Distribución automática**: 20 minutos por franja horaria (4 franjas de 6 horas) [17-11-2025]
- **Fechas específicas**: Selección de días consecutivos con validación de capacidad [17-11-2025]
- **Upload S3 integrado**: Subida automática de assets publicitarios a Amazon S3 [17-11-2025]

### Added - Endpoints de Usuario
- **POST /api/v1/user/ads**: Crear anuncio con validación previa de capacidad [17-11-2025]
- **GET /api/v1/user/ads**: Listar anuncios propios con filtros y paginación [17-11-2025]
- **GET /api/v1/user/ads/:id**: Obtener anuncio específico por ID [17-11-2025]
- **PUT /api/v1/user/ads/:id**: Actualizar título, asset o clickUrl [17-11-2025]
- **DELETE /api/v1/user/ads/:id**: Cancelar anuncio con generación automática de créditos [17-11-2025]
- **GET /api/v1/user/ads/:id/stats**: Estadísticas detalladas del anuncio [17-11-2025]
- **GET /api/v1/user/ads/availability**: Verificar disponibilidad de fechas para calendario [17-11-2025]
- **GET /api/v1/user/ads/credits**: Consultar créditos disponibles por cancelaciones [17-11-2025]

### Added - Endpoints de Administrador
- **GET /api/v1/admin/:adminId/ads**: Listar todos los anuncios con filtros avanzados [17-11-2025]
- **GET /api/v1/admin/:adminId/ads/occupancy**: Dashboard de ocupación por posición y franja [17-11-2025]
- **PATCH /api/v1/admin/:adminId/ads/:id**: Actualizar anuncio desde panel admin [17-11-2025]
- **DELETE /api/v1/admin/:adminId/ads/:id**: Eliminar anuncio (admin override) [17-11-2025]
- **PATCH /api/v1/admin/:adminId/ads/:id/payment**: Actualizar estado de pago [17-11-2025]
- **GET /api/v1/admin/:adminId/dashboard**: Dashboard de estadísticas administrativas [17-11-2025]
- **POST /api/v1/admin/:adminId/slots/reset-daily**: Resetear y regenerar slots diarios [17-11-2025]

### Added - Sistema de Precios
- **POST /api/v1/pricing/calculate**: Calculadora de precios para múltiples posiciones [17-11-2025]
- **GET /api/v1/pricing/admin/:adminId/positions**: Obtener precios por posición (super admin) [17-11-2025]
- **PATCH /api/v1/pricing/admin/:adminId/positions/:position/price**: Actualizar precios base [17-11-2025]
- **Precios dinámicos**: Sistema configurable desde base de datos [17-11-2025]
- **Tarifas base**: $10.00, $9.17, $7.50, $6.67 por minuto según posición [17-11-2025]

### Added - Sistema de Reproducción
- **GET /api/v1/ads/minute-position/:position/minute/:minute**: Consulta por minuto específico [17-11-2025]
- **Filtro de pago**: Solo anuncios con paymentStatus 'paid' se reproducen [17-11-2025]
- **Distribución aleatoria**: Selección aleatoria de minutos dentro de franjas horarias [17-11-2025]

### Added - Modelos de Base de Datos
- **AdPackage**: Modelo principal de anuncios con validaciones completas [17-11-2025]
- **MinuteSlot**: Slots individuales por minuto con asignación a paquetes [17-11-2025]
- **AdPosition**: Posiciones con precios base configurables [17-11-2025]
- **ClientCredit**: Sistema de créditos por cancelaciones de anuncios pagados [17-11-2025]

### Added - Validaciones y Seguridad
- **Validación de archivos**: Solo imágenes/GIFs, máximo 100MB, detección de tipo [17-11-2025]
- **Validación de posiciones**: Únicamente 1, 2, 3, 4 permitidas [17-11-2025]
- **Validación de minutos**: Solo múltiplos de 80 (80, 160, 240, 320, 400) [17-11-2025]
- **Validación de fechas**: Formato YYYY-MM-DD, no fechas pasadas, máximo 365 días [17-11-2025]
- **Validación de capacidad**: Verificación en tiempo real antes de crear anuncio [17-11-2025]
- **Autenticación admin**: Middleware de validación para endpoints administrativos [17-11-2025]
- **Validación AWS S3**: Verificación automática de credenciales al iniciar servidor [17-11-2025]

### Added - Sistema de Capacidad Inteligente
- **Verificación previa**: Chequeo de disponibilidad en todas las fechas antes de transacción [17-11-2025]
- **Errores detallados**: Información específica sobre fechas sin capacidad [17-11-2025]
- **Sugerencias automáticas**: Alternativas viables cuando no hay capacidad suficiente [17-11-2025]
- **Generación automática**: Creación de slots faltantes durante asignación [17-11-2025]

### Added - Servicios Core
- **adSimpleService**: Service principal con lógica optimizada de asignación de slots [17-11-2025]
- **pricingService**: Calculadora de precios con tarifas dinámicas desde BD [17-11-2025]
- **clientService**: Gestión de clientes y autenticación [17-11-2025]
- **Database Manager**: Gestión centralizada de modelos y asociaciones [17-11-2025]

### Added - Middlewares y Utilidades
- **uploadToS3**: Middleware para subida de archivos a Amazon S3 [17-11-2025]
- **awsValidator**: Validación de configuración AWS con mensajes específicos [17-11-2025]
- **adminAuth**: Autenticación y autorización para endpoints administrativos [17-11-2025]
- **errorHandler**: Manejo específico de errores con códigos HTTP apropiados [17-11-2025]
- **logger**: Sistema de logging para requests y responses [17-11-2025]

### Performance - Optimizaciones Críticas
- **Creación optimizada**: 80-90% mejora en velocidad de creación de anuncios [17-11-2025]
- **Validación previa**: Evita rollbacks costosos verificando capacidad antes de transacción [17-11-2025]
- **Upload paralelo**: Asset S3 simultáneo con creación de AdPackage y asignación de slots [17-11-2025]
- **SQL directo**: Query SQL optimizada para asignación masiva de miles de slots [17-11-2025]
- **Bulk operations**: Generación de slots en chunks de 5000 para optimizar memoria [17-11-2025]
- **Índices críticos**: 5 índices específicos para optimizar queries de slots y capacidad [17-11-2025]
- **Logging optimizado**: Desactivado en operaciones bulk para mejorar performance [17-11-2025]

### Architecture - Estructura del Proyecto
- **Arquitectura limpia**: Separación clara entre controllers, services, models y middlewares [17-11-2025]
- **Database Manager**: Patrón centralizado para gestión de modelos Sequelize [17-11-2025]
- **Error handling**: Sistema robusto de manejo de errores con códigos específicos [17-11-2025]
- **Validadores**: Validaciones manuales específicas para cada endpoint [17-11-2025]
- **Configuración modular**: Archivos de configuración separados por funcionalidad [17-11-2025]

### Documentation - Documentación Completa
- **API Endpoints**: Documentación detallada de todos los endpoints [17-11-2025]
- **Database Schema**: Esquema completo de base de datos con relaciones [17-11-2025]
- **Architecture**: Documentación de arquitectura y patrones utilizados [17-11-2025]
- **Pricing System**: Documentación del sistema de precios y cálculos [17-11-2025]
- **Frontend Integration**: Guía de integración con frontend [17-11-2025]
- **Postman Collection**: 24 endpoints organizados en 5 secciones [17-11-2025]

### Business Logic - Lógica de Negocio
- **Contrato mínimo**: 15 días mínimos de contratación obligatorios [17-11-2025]
- **Sistema de créditos**: Generación automática de créditos por cancelaciones de anuncios pagados [17-11-2025]
- **Estados de pago**: Gestión completa de estados (pending, paid, failed, refunded) [17-11-2025]
- **Estados de anuncio**: Control de estados (active, expired, blocked, cancelled) [17-11-2025]
- **Capacidad máxima**: 72 anuncios/día teórico, 60 anuncios/día práctico (83% ocupación) [17-11-2025]
- **Proyección de ingresos**: $1,440,288/mes teórico, $1,152,000/mes realista [17-11-2025]

### Database - Optimizaciones de Base de Datos
- **Índices específicos**: src/database/optimizations/indexes.sql con 5 índices críticos [17-11-2025]
- **Queries optimizadas**: Uso de SQL directo para operaciones masivas [17-11-2025]
- **Transacciones robustas**: Manejo seguro de transacciones en operaciones complejas [17-11-2025]
- **Seeders incluidos**: Datos de demostración para posiciones publicitarias [17-11-2025]

---

**APIA Ads Microservice v1.0.0** - Sistema completo de gestión publicitaria para plataforma APIA Social con optimizaciones de performance, validaciones robustas y arquitectura escalable.