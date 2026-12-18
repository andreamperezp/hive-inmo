# Changelog - APIA Chat & Notification Microservice

## [Unreleased]

### Added
- Nueva notificacion por cambio de Rol en Comunidades [10/02/26]
- Nuevos tipos de notificación de pagos: payment_subscription_approved, payment_subscription_upgrade, payment_subscription_downgrade, payment_ad_approved, payment_failed [07/01/2026]
- Notificación payment_subscription_approved para suscripciones aprobadas con detalles de plan y monto [07/01/2026]
- Notificación payment_subscription_upgrade para upgrades de plan con comparación de planes [07/01/2026]
- Notificación payment_subscription_downgrade para downgrades de plan [07/01/2026]
- Notificación payment_ad_approved para anuncios aprobados con título y monto [07/01/2026]
- Notificación payment_failed para pagos rechazados con razón del fallo [07/01/2026]
- Nuevo tipo de notificación community_member_blocked para bloqueos de comunidad [20/11/2025]
- Nuevo tipo de notificación content_deleted para moderación de contenido [29/10/2025]

### Changed
- fix: mejorar el mensaje de notificación para contenido eliminado por moderación [29/10/2025]

### Fixed
- (Agregar aquí correcciones de bugs)

### Security
- (Agregar aquí mejoras de seguridad)

---

## [1.0.0] - 27-01-2025

### Added
- Sistema de chat en tiempo real con Socket.IO
- Sistema de notificaciones en tiempo real con WebSocket
- Sistema completo de consultorías con chat integrado
- Asignación automática de administradores mediante Round Robin
- Sistema de preferencias de notificaciones personalizable por usuario
- Preferencias de notificaciones específicas por comunidad
- Funcionalidad de eliminación suave de notificaciones
- Tipos de notificación: post_comment, post_reaction, comment_reply, reply_reaction, post_share, contact_request, contact_accepted, community_invite, community_join_request, community_member_join, community_post_tag, consultancy_message
- Enriquecimiento de notificaciones con datos de usuario (avatarUrl)
- Soporte para archivos en mensajes de chat con columna weight
- Funcionalidad de responder mensajes (reply) en chat
- Endpoint GET /chat/latest-message para obtener último mensaje enviado
- Endpoint GET /chat/files con paginación para archivos de chat
- Endpoint GET /chat/room/:id para obtener detalles de sala específica
- Endpoint POST /chat para crear salas de chat
- Endpoint GET /chat/rooms para listar salas del usuario
- Endpoint GET /chat/messages/:roomId para obtener mensajes de sala
- Endpoint POST /chat/send para enviar mensajes
- Endpoint PATCH /chat/read/:roomId para marcar mensajes como leídos
- Endpoint POST /notifications para crear notificaciones
- Endpoint GET /notifications/:userId para obtener notificaciones
- Endpoint PATCH /notifications/:id/read para marcar como leída
- Endpoint DELETE /notifications/:id para eliminar notificación
- Endpoint GET /notifications/preferences/:userId para obtener preferencias
- Endpoint PUT /notifications/preferences/:userId para actualizar preferencias
- Endpoint GET /notifications/community-preferences/:userId/:communityId
- Endpoint PUT /notifications/community-preferences/:userId/:communityId
- Soporte para múltiples rooms en joinChat y leaveChat de Socket.IO
- Conteo de mensajes no leídos por sala (totalUnreadMessages)
- Middleware de clave API para seguridad en creación de chats
- Scripts de versionado automático y manejo de CHANGELOG
- Documentación completa del microservicio con ejemplos
- Seeders para tipos de notificación y preferencias de usuario
- Base de datos PostgreSQL independiente para chat y notificaciones
- Integración completa con backend principal via API calls
- Health check endpoint con métricas del microservicio
- Database Manager centralizado para gestión de modelos
- Eventos WebSocket: newMessage, messageRead, newNotification, notificationRead

### Changed
- Configuración de CORS mejorada para Socket.IO server
- Enlaces de notificaciones actualizados para usar query params
- Optimización en manejo de administradores en chats de consultoría
- Seguridad mejorada en obtención de usuarios usando API_KEY
- Refactorización completa de constructor de notificaciones
- Tipo de notificación cambiado de ENUM a VARCHAR para flexibilidad
- Normalización completa del sistema de notificaciones
- Respuestas de preferencias más claras y organizadas
- Optimización de conexiones WebSocket y manejo de rooms
- Separación de preferencias de plataforma vs comunidad
- Preferencias de usuario controlan solo notificaciones de plataforma
- Preferencias de comunidad controlan notificaciones específicas de comunidad
- Inclusión de communityId en data de notificaciones de comunidad
- Sistema de force sync según entorno (dev: false, test: true, prod: false)
- Logs mejorados de inicio del servidor con información de sincronización

### Fixed
- Corrección crítica en separación de preferencias plataforma/comunidad
- Eliminación de notificaciones de comunidad de DEFAULT_PREFERENCES
- Mejora en logs de debugging para notificaciones bloqueadas
- Corrección en controlador de consultorías
- Fix en clave de seguridad de chat y validaciones
- Corrección de migraciones de base de datos
- Fix en prevención de creación de múltiples chats entre mismos usuarios
- Corrección en endpoint de último mensaje enviado
- Fix en envío de mensajes reply con archivos adjuntos
- Corrección en endpoint getRooms y lógica de salas
- Fix en variables de entorno y configuración
- Corrección en manejo de errores en creación de chats
- Eliminación de logs de debug innecesarios
- Corrección en consulta y validación de API key
- Fix en URLs de notificaciones de comunidad

### Security
- Implementación de middleware API_KEY para endpoints críticos
- Autenticación de usuarios en sistema de chat
- Validaciones en creación de chats de consultoría
- Manejo seguro de conexiones WebSocket
- Validación de permisos en acceso a salas de chat
- Protección de endpoints con API Key del backend principal

---

**Versión inicial del microservicio de chat y notificaciones APIA con todas las funcionalidades core implementadas.**
