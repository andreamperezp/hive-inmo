# Changelog - APIA Social Backend


## [unreleased]

### Added

### Changed
- Manejo de error en carga masiva, usuario eliminado de la plataforma [18/02/2026]

### Fixed

## [1.0.0] - 2026-02-18

### Added
- Sistema de Notificacion por cambio de Rol en comunidades [10/02/2026]
- Sistema de roles y permisos para comunidades [10/02/2026]
- Detección automática de cancelación de suscripciones por falta de fondos en webhook de MercadoPago [12/01/2026]
- Notificación subscriptionCancelledByFunds cuando MP cancela suscripción por fondos insuficientes [12/01/2026]
- Notificación subscriptionCancelledByMP para cancelaciones generales de MercadoPago [12/01/2026]
- Verificación de campos reason, status_detail y summarized.charged_quantity en preapproval webhook [12/01/2026]
- Metadata de cancelación en payments: cancelReason (insufficient_funds/cancelled_by_mp) y cancelledAt [12/01/2026]
- Nuevo rol 'moderator' para miembros de comunidades [29/01/2026]
- Restricción de creación de posts en comunidades de empresas/parques: ahora solo permitido para creadores, admins y moderadores [29/01/2026]

### Changed

- Mejora en processPreapprovalWebhook: ahora detecta y diferencia tipos de cancelación (fondos vs manual) [12/01/2026]
- Sistema de cancelación de suscripciones ahora SIEMPRE asigna plan gratuito cuando MP cancela [12/01/2026]
- Logging mejorado en webhook para identificar razón específica de cancelación [12/01/2026]
- Refactorización masiva de comentarios de código: se eliminaron comentarios de línea (//) en servicios core (adminCommunityService, communityService, postService) y responseFormatter, manteniendo solo comentarios JSDoc [29/01/2026]

### Fixed
- Se corrigio el problema de que no se actualizara la visibilidad de los posts cuando se actualizaba la visibilidad de la comunidad [12/02/2026]
- Corrección crítica en flujo de upgrade/downgrade de suscripciones: cambio de plan ahora se aplica SOLO cuando el pago es confirmado [09/01/2026]
- Error de referencia Role is not defined en PostService.createPost al validar permisos por rol [29/01/2026]
- Fix en upgradeSubscription: plan NO se actualiza al crear redirección de pago, se mantiene plan actual hasta confirmación [09/01/2026]
- Fix en createSubscription: cuando actualiza preapproval existente, NO actualiza plan hasta confirmación de pago [09/01/2026]
- Corrección en webhook de preapproval: detecta cambios pendientes y los aplica cuando status='authorized' [09/01/2026]
- Implementación de metadata.pendingConfirmation para tracking de cambios de plan en proceso [09/01/2026]
- Usuario mantiene plan actual activo hasta que MercadoPago confirme el pago exitoso del nuevo plan [09/01/2026]

### Added

- Sistema de notificaciones de pagos integrado con notificationService [07/01/2026]
- Notificación payment_subscription_approved cuando se aprueba pago de suscripción [07/01/2026]
- Notificación payment_subscription_upgrade cuando se hace upgrade de plan [07/01/2026]
- Notificación payment_subscription_downgrade cuando se hace downgrade de plan [07/01/2026]
- Notificación payment_ad_approved cuando se aprueba pago de anuncio [07/01/2026]
- Notificación payment_failed cuando falla un pago (suscripción o anuncio) [07/01/2026]
- Integración automática de notificaciones en paymentService para todos los flujos de pago [07/01/2026]
- Integración automática de notificaciones en subscriptionService para upgrades/downgrades [07/01/2026]

### Fixed

- Corrección de mensajes de error para usuarios bloqueados de comunidades: ahora retorna código 403 con mensaje estándar que el frontend detecta correctamente [07/01/2026]
- Mejora en mensajes de error para usuarios bloqueados por admin: ahora muestra mensaje claro en español indicando que la cuenta está bloqueada [07/01/2026]
- Corrección de manejo de errores 403 para cuentas suspendidas/bloqueadas con mensaje informativo para contactar soporte [07/01/2026]

### Added

- Sistema de sincronización automática con MercadoPago para suscripciones [05/01/2026]
- Servicio subscriptionSyncService para verificar estado real de suscripciones en MP [05/01/2026]
- Cron job diario (2:00 AM) para sincronizar todas las suscripciones activas [05/01/2026]
- Endpoints admin para sincronización manual: /subscriptions/sync/:id, /sync-all, /check-expired [05/01/2026]
- Endpoint GET /subscriptions/mp-search para buscar suscripciones en MercadoPago [05/01/2026]
- Estados adicionales en UserSubscription: payment_failed, paused [05/01/2026]
- Campo metadata en UserSubscription para tracking de sincronización [05/01/2026]
- Detección automática de cobros fallidos mediante campo summarized.semaphore de MP [05/01/2026]
- Documentación completa en SUBSCRIPTION-SYNC-ENDPOINTS.md [05/01/2026]

### Changed

- PaymentService actualizado con métodos searchSubscriptionsInMP y checkSubscriptionStatusInMP [05/01/2026]
- Modelo UserSubscription ampliado con nuevos estados y metadata JSONB [05/01/2026]
- Sistema de cron jobs integrado en inicio del servidor [05/01/2026]
- Sincronización ahora cambia automáticamente a plan gratuito cuando se cancela o falla el pago [06/01/2026]

### Removed

- Cron viejo subscriptionJob.js (23:59) reemplazado por subscriptionCron.js (2:00 AM) [06/01/2026]
- Método checkExpiredSubscriptions movido a subscriptionSyncService [06/01/2026]

### Fixed

- URL preview de YouTube ahora hace scraping normal cuando no hay video ID en la URL [05/01/2026]
- Corrección: https://www.youtube.com ahora retorna preview en lugar de error [05/01/2026]

### Added

- Endpoint GET /admin/subscriptions/:userId/history para super admin obtener historial de suscripciones de cualquier usuario [05/01/2026]

### Changed

- Mensajes de error de creación de comunidades cambiados a inglés para consistencia [23/12/2025]

### Fixed

- Corrección crítica: valores de plan corregidos de 'gratuito/basico/premium' a 'free/basic/full' [23/12/2025]
- Validación de creación de comunidades ahora funciona correctamente con valores reales de BD [23/12/2025]
- Manejo correcto de errores de validación de comunidades con código HTTP 400 [23/12/2025]
- Actualización de límites de creación de comunidades por rol y plan [23/12/2025]
- Persona gratuito: bloqueado (0 comunidades) [23/12/2025]
- Persona básico: 1 comunidad [23/12/2025]
- Persona premium: ilimitado [23/12/2025]
- Empresa/Parque gratuito: 1 comunidad [23/12/2025]
- Empresa/Parque básico: 1 comunidad [23/12/2025]
- Empresa/Parque premium: ilimitado [23/12/2025]
- Eliminada restricción de acceso a comunidades para plan GRATUITO [22/12/2025]
- Comunidades ahora tienen acceso universal sin restricciones de plan [22/12/2025]
- Removido middleware requireCommunityAccess de todas las rutas de comunidades [22/12/2025]

### Fixed

- Corrección crítica: personas ahora NO pueden crear comunidades independientemente del plan [22/12/2025]
- Validación de rol ahora se ejecuta ANTES de validación de plan [22/12/2025]

### Added

- Método sendEmailVerification en emailService para reenvío de verificación de email [19/12/2025]
- Template emailVerification.js con diseño consistente para verificación de email [19/12/2025]
- Subject emailVerificationSubject exportado desde template de verificación [19/12/2025]
- Método \_cancelPreapproval para cancelar preapprovals en MercadoPago al cancelar suscripción [19/12/2025]

### Changed

- feat: actualizar nombres de planes en los seeders de admin y usuarios
- feat: actualizar lógica de creación de pagos y validaciones para suscripciones recurrentes con Preapprovals [15/12/2025]
- Migración de sistema de suscripciones de Checkout a Preapprovals (suscripciones recurrentes) [12/12/2025]
- PaymentService actualizado con método createPlanPreapproval usando PreApproval API de MercadoPago [12/12/2025]
- SubscriptionService refactorizado para usar preapprovals en lugar de preferencias de checkout [12/12/2025]
- Webhook unificado actualizado para procesar notificaciones de tipo 'preapproval' [12/12/2025]
- Sistema de anuncios mantiene Checkout sin cambios (separación completa de lógica) [12/12/2025]
- Configuración de MercadoPago actualizada con cliente PreApproval [12/12/2025]
- Renovación automática de suscripciones habilitada con auto_recurring [12/12/2025]
- Campo paymentMethod actualizado de 'checkout' a 'preapproval' para suscripciones [12/12/2025]
- Implementación corregida según documentación oficial de MercadoPago [12/12/2025]
- Eliminado back_url (no usado en preapprovals), status (MP lo setea automáticamente) y end_date (para suscripciones sin fin) [12/12/2025]
- external_reference ahora usa subscriptionId en lugar de pattern personalizado [12/12/2025]
- Logs detallados agregados en flujo de webhook y activación de suscripciones [12/12/2025]

### Fixed

- Corrección crítica en activateSubscription: ahora cancela todas las suscripciones activas anteriores antes de activar nueva [19/12/2025]
- Fix en upgradeSubscription: cancela suscripciones pendientes anteriores antes de crear nueva [19/12/2025]
- Corrección en \_assignFreePlan: cancela suscripciones activas anteriores antes de asignar plan gratuito [19/12/2025]
- Prevención de suscripciones duplicadas en todos los flujos de cambio de plan (upgrade/downgrade/cancelación) [19/12/2025]
- Fix en sistema de reenvío de email de verificación: método sendEmailVerification faltante implementado [19/12/2025]
- Corrección en cancelSubscription: ahora cancela preapproval en MercadoPago para evitar cobros automáticos [19/12/2025]
- Corrección de sistema de pagos de anuncios: usar tabla AdPayment específica en lugar de tabla Payment genérica [12/12/2025]
- feat: actualizar verificación de plan 'full' a 'premium' y mejorar eliminación de suscripciones relacionadas [11/12/2025]
- feat: agregar verificación de existencia del plan 'full' antes de crear el admin y cambio de plan del super admin a full por problemas de acceso. [11/12/2025]
- Corrección de middleware planAccess.js para usar valores correctos del ENUM User (gratuito, basico, premium) [10/12/2025]
- Fix en mapeo de planes: gratuito=free, basico=basic, premium=full para compatibilidad con subscription_plans [10/12/2025]
- Actualización de mensajes de error para usar nombres correctos: SOCIO y PARTNER en lugar de BÁSICO y FULL [10/12/2025]
- Corrección de seeder demo-users.cjs para usar planActual (ENUM) en lugar de plan_id inexistente [10/12/2025]
- Agregada eliminación en cascada de tablas relacionadas (posts, payments, etc.) en rollback de seeders [10/12/2025]

### Added

- feat: detectar automáticamente el entorno de MercadoPago desde el token y mejorar el manejo de errores en la validación de firmas [15/12/2025]
- feat: agregar validación de subscriptionId en el endpoint de creación de pago de plan y mejorar manejo de errores
- Documentación completa del sistema de pagos: SISTEMA-PAGOS-COMPLETO.md con arquitectura, endpoints, webhooks y flujos [12/12/2025]
- feat: agregar endpoint para upgrade de suscripción y lógica de pago correspondiente [12/12/2025]
- feat: agregar verificación de suscripción activa y devolver información del plan en el perfil de usuario [12/12/2025]
- feat: agregar URLs de redirección para suscripciones y anuncios en la configuración de pagos [12/12/2025]
- feat: agregar estado 'expired' a los pagos y mejorar el manejo de suscripciones pendientes [12/12/2025]
- Agregar URLs de redirección para pagos de MercadoPago en la configuración [09/12/2025]
- Campo planPaymentDate en modelo User para registrar fecha de cambios de plan [09/12/2025]
- Valor por defecto CURRENT_TIMESTAMP para planPaymentDate en nuevos usuarios [09/12/2025]
- Campo previousPrice en modelo SubscriptionPlan para mostrar descuentos [09/12/2025]
- Nueva estructura de features con enabled (boolean) y text (string personalizable) [09/12/2025]
- Validador validatePlanUpdate con soporte para previousPrice y features avanzadas [09/12/2025]
- Migración 20250128100001-add-previous-price-to-subscription-plans.cjs [09/12/2025]
- Método \_processFeatures para convertir automáticamente formato anterior a nuevo [09/12/2025]
- Método \_getDefaultFeatureText con textos por defecto en español para cada feature [09/12/2025]
- Textos personalizables para todas las features de planes (maxAds, premiumAds, etc.) [09/12/2025]
- Endpoint POST /ads/payments/create para integración directa con microservicio ADS [09/12/2025]
- Controlador createAdPaymentFromADS para manejar pagos desde microservicio ADS [09/12/2025]
- Webhook automático unificado para procesar pagos de MercadoPago [09/12/2025]
- Compatibilidad con external*reference anterior (sub*_) y nuevo (plan\__, ad\_\*) [09/12/2025]
- Fallback automático entre nuevo sistema de pagos y sistema anterior [09/12/2025]
- CheckoutService completamente implementado con procesamiento de webhooks [09/12/2025]
- Alias de webhook /webhooks/mercadopago para compatibilidad [09/12/2025]
- Validación de límites para campo bio (1-2600 caracteres) en registro y actualización de usuarios [26/11/2025]
- Campo accountType en respuesta de GET /communities/:id/admins para identificar tipo de cuenta (empresa/parque/persona) [21/11/2025]
- Campo planActual en modelo User con ENUM (gratuito, basico, premium) [05/12/2025]

### Changed

- feat: actualizar referencia de pago de anuncio para usar adId específico y guardar suscripción en metadata [12/12/2025]
- feat: eliminar requisito de acceso a información personal en el perfil de usuario [12/12/2025]
- feat: agregar precios anteriores a los planes de suscripción en el seeder [09/12/2025]
- feat: mejorar lógica para obtener suscripción activa del usuario, incluyendo suscripciones pendientes [09/12/2025]
- Método activateSubscription actualiza planPaymentDate cuando usuario paga suscripción [09/12/2025]
- Método \_assignFreePlan actualiza planPaymentDate al asignar plan gratuito [09/12/2025]
- Método changeUserPlan en adminService actualiza planPaymentDate al cambiar plan manualmente [09/12/2025]
- Endpoint PATCH /admin/users/:id/plan ahora incluye planPaymentDate en respuesta [09/12/2025]
- Formatter \_formatApprovalUserResponse lee planPaymentDate real desde base de datos [09/12/2025]
- Método updatePlan en subscriptionService con validación de previousPrice [09/12/2025]
- Estructura de features actualizada para soportar formato { enabled: boolean, text: string } [09/12/2025]
- Compatibilidad retroactiva: formato anterior (boolean) se convierte automáticamente [09/12/2025]
- Validación de previousPrice: debe ser mayor o igual al precio actual [09/12/2025]
- SubscriptionService integrado con nuevo sistema de pagos manteniendo compatibilidad [09/12/2025]
- MercadoPagoService actualizado con external_reference compatible con webhook unificado [09/12/2025]
- PaymentController mejorado con fallback automático entre sistemas [09/12/2025]
- Sistema de webhooks unificado para procesar tanto pagos nuevos como anteriores [09/12/2025]
- feat: deshabilitar seeder de usuarios de planes y manejar eliminación [05/12/2025]
- AdminService actualizado para usar valores correctos de planes (gratuito, basico, premium) [05/12/2025]
- Validador validatePlanChange actualizado para aceptar nuevos valores de planes [05/12/2025]
- Método \_formatApprovalUserResponse refactorizado para leer planActual directamente del usuario [05/12/2025]

### Fixed

- Corrección de error auto_return en preferencias MercadoPago (conflicto con back_urls) [09/12/2025]
- Remoción de auto_return='approved' que causaba error 400 en creación de preferencias [09/12/2025]
- feat: agregar eliminación de acciones de moderación y crear suscripciones de demostración al eliminar usuarios de planes [05/12/2025]
- Corrección de valores de planes en adminService de GRATUITO/BASICO/FULL a gratuito/basico/premium [05/12/2025]
- Corrección de validaciones en adminValidators.js para usar valores en minúsculas [05/12/2025]
- Fix en respuesta de GET /admin/users/approval para mostrar planType actualizado correctamente [05/12/2025]

## [1.0.2] - 04-12-2025

- feat: update changelog con detalles de funcionalidades y cambios en el sistema de pagos y suscripciones [04/12/2025]

### Added

- Endpoint GET /plans/:id eliminado de rutas públicas [27/11/2025]
- Sistema completo de pagos con MercadoPago integrado [26/11/2025]
- Cliente MercadoPago configurado con SDK oficial (utils/mpClient.js) [26/11/2025]
- Endpoint POST /payments/plans/create para crear preferencias de planes [26/11/2025]
- Endpoint POST /payments/ads/create para crear preferencias de anuncios [26/11/2025]
- Webhook unificado POST /payments/webhook para procesamiento automático [26/11/2025]
- Método createPlanPreference en paymentService para planes Basic/Medium/Full [26/11/2025]
- Método createAdPreference en paymentService para pagos de anuncios [26/11/2025]
- Método processWebhook con dispatch automático según external_reference [26/11/2025]
- Activación automática de suscripciones tras pago aprobado [26/11/2025]
- Notificación automática a microservicio ADS tras pago de anuncio [26/11/2025]
- Validador validatePlanPayment para creación de pagos de plan [26/11/2025]
- Integración segura Backend Social ↔ Microservicio ADS [26/11/2025]
- Campo accountType en respuesta de GET /communities/:id/admins para identificar tipo de cuenta (empresa/parque/persona) [21/11/2025]
- Sistema de cambio de email seguro con verificación en dos pasos [18/11/2025]
- Endpoint PATCH /profile/me/email para solicitar cambio de email [18/11/2025]
- Endpoint GET /profile/me/email/verify/:token para confirmar cambio con token en URL [19/11/2025]
- Validador validateEmailChangeToken para verificación de tokens desde parámetros [19/11/2025]
- Tokens de verificación con expiración de 24 horas y uso único [18/11/2025]
- Campo metadata tipo JSONB en modelo UserToken para almacenar información adicional [19/11/2025]
- Tipo 'email_change' agregado al enum de user_tokens_type [19/11/2025]

### Changed

- Refactorización de paymentService con métodos MercadoPago optimizados [26/11/2025]
- Actualización de checkoutService para integración con cliente MP [26/11/2025]
- Mejora en \_notifyAdsService para usar API_KEY existente del microservicio [26/11/2025]
- Traducción de mensajes de error de inglés a español en communityService para mejor experiencia de usuario [21/11/2025]
- Refactorización de profileController para separar solicitud y verificación de cambio de email [18/11/2025]
- Métodos requestEmailChange y verifyEmailChange en profileService con validaciones robustas [18/11/2025]
- Rutas de perfil actualizadas para nuevo flujo de cambio de email [18/11/2025]
- Endpoint de verificación cambiado de POST con body a GET con token en URL [19/11/2025]
- Validator actualizado para recibir token desde req.params en lugar de req.body [19/11/2025]
- Modelo UserToken actualizado con campo metadata y nuevo tipo de token [19/11/2025]

### Fixed

- feat: agregar validaciones en el webhook de MercadoPago y manejar errores de negocio [04/12/2025]
- refactor: actualizar lógica de comunidades bloqueadas en getFeed para usar CommunityAdmin y mejorar claridad [26/11/2025]
- Corrección crítica en filtro de status del endpoint GET /communities/admin/:communityId/members/search [25/11/2025]
- Fix en lógica de mapeo de estado de miembros: ahora consulta tanto CommunityAdmin como CommunityMember [25/11/2025]
- Corrección en determinación de usuarios bloqueados: status='blocked' ahora funciona correctamente [25/11/2025]
- Mejora en lógica de filtrado por status='active' para excluir correctamente usuarios bloqueados [25/11/2025]
- Usuarios bloqueados en comunidades ya no pueden hacer share de posts de esas comunidades [25/11/2025]
- Usuarios bloqueados en comunidades ya no ven posts de esas comunidades en el feed [21/11/2025]
- Notificación automática cuando se bloquea usuario de comunidad [20/11/2025]
- Método communityMemberBlocked en notificationService para bloqueos [20/11/2025]
- Validación de membresía en comunidades antes de crear posts [20/11/2025]
- Corrección en GET /communities/requests/received: ahora permite acceso a administradores de comunidad, no solo creadores [21/11/2025]
- Corrección en GET /profile/me/stats: ahora filtra comunidades eliminadas (isActive: true) en conteos [21/11/2025]
- Corrección crítica: email de verificación ahora se envía al NUEVO email en lugar del actual [19/11/2025]
- Fix en modelo UserToken: agregado tipo 'email_change' al enum para evitar errores de BD [19/11/2025]
- Corrección en validator: código de error 400 para parámetros inválidos en lugar de 422 [19/11/2025]

### Security

- Autenticación interna segura entre Backend Social y Microservicio ADS [26/11/2025]
- Validación de external_reference único para prevenir pagos duplicados [26/11/2025]
- Protección de endpoint interno /internal/payments/confirm con API Key [26/11/2025]
- Transacciones de BD para garantizar consistencia en pagos [26/11/2025]
- Verificación de email duplicado en ambos pasos del cambio de email [18/11/2025]
- Tokens hasheados con bcrypt para seguridad de verificación [18/11/2025]
- Validación de expiración y uso único de tokens de cambio de email [18/11/2025]
- Email de verificación enviado al nuevo email para mayor seguridad [19/11/2025]
- Validación obligatoria de membresía antes de crear posts en comunidades [05/12/2025]

## [1.0.1] - 17-11-2025

### Added

- Limitación de creación de comunidades por plan: personas no pueden crear, empresas/parques según plan (GRATUITO: 1, BASICO: 3, FULL: 5) [17/11/2025]
- Sistema de control de acceso basado en planes de pago (GRATUITO, BÁSICO, FULL) [17/11/2025]
- Middleware planAccess.js para verificar permisos por funcionalidad según plan del usuario [17/11/2025]
- Campo planActual en modelo User con valores ENUM (GRATUITO, BÁSICO, FULL) [17/11/2025]
- Control de acceso a comunidades: requiere plan BÁSICO o superior [17/11/2025]
- Control de acceso a información personal de perfiles: requiere plan FULL [17/11/2025]
- Middleware validateChatAccess para restricciones de chat según plan [17/11/2025]
- Endpoints POST /chat/create y GET /chat/validate/:chatId para integración con microservicio [17/11/2025]
- Restricción de chat para plan GRATUITO: solo puede chatear con administradores [17/11/2025]
- Servicio planService.js para gestión de planes de usuario [17/11/2025]
- Controlador planController.js con endpoints GET /plan/me y PATCH /plan/update [17/11/2025]
- Rutas /api/v1/plan/\* para gestión de planes de usuario [17/11/2025]
- Sistema completo de pagos y suscripciones [31/10/2025]
- Modelos: SubscriptionPlan, UserSubscription, Payment, PaymentProof, ProcessedWebhook [31/10/2025]
- Planes configurables con features JSONB (básico, medio, full) [31/10/2025]
- Pagos por transferencia bancaria con comprobantes [31/10/2025]
- Sistema de aprobación/rechazo de pagos por admin [31/10/2025]
- Middleware requireSubscription para verificar nivel de plan [31/10/2025]
- Middleware requireAdPayment para verificar pagos de anuncios [31/10/2025]
- Middleware de validación de webhooks con idempotencia [31/10/2025]
- Integración con microservicio ADS mediante webhooks salientes [31/10/2025]
- Job programado para verificar suscripciones expiradas (diario 00:00) [31/10/2025]
- Soporte multi-moneda (ARS, USD) preparado [31/10/2025]
- Endpoints públicos de planes de suscripción [31/10/2025]
- Endpoints de gestión de suscripciones para usuarios [31/10/2025]
- Endpoints de gestión de pagos y comprobantes [31/10/2025]
- Endpoints admin para gestión de planes y aprobación de pagos [31/10/2025]
- CheckoutService preparado para integración futura con MercadoPago/Stripe [31/10/2025]
- Notificación automática al autor cuando admin rechaza post o share en PATCH /admin/posts/:id/approval [29/10/2025]
- Nuevo tipo de notificación content_deleted en notificationService para moderación [29/10/2025]
- Sistema de notificaciones community_member_join para todos los miembros cuando alguien se une a comunidad [30/10/2025]
- Agregar script para poblar usuarios desde un archivo CSV en el seeder correspondiente y actualizar package.json con el nuevo comando de seed. [30/10/2025]
- Sistema de administración de comunidades reutilizando endpoints existentes [03/11/2025]
- Validaciones de creador/admin para gestión de miembros, posts y configuración [03/11/2025]
- Endpoints específicos para moderar posts y cambiar roles en comunidades [03/11/2025]
- Sistema de bloqueo/desbloqueo de miembros de comunidad con campos isActive, blockedAt y blockReason [04/11/2025]
- Endpoint PUT /communities/admin/:communityId/members/:userId/block para bloquear/desbloquear miembros [04/11/2025]
- Endpoint GET /communities/admin/:communityId/members/search con filtros avanzados (nombre, status, rol, industria) [04/11/2025]
- Migración para agregar campos de bloqueo a tabla community_admins [04/11/2025]
- Validador validateCommunityPostSearch para búsqueda de posts con parámetros status, dateFrom, dateTo y search [04/11/2025]
- Endpoint GET /communities/admin/:communityId/posts/search mejorado con validaciones completas [04/11/2025]
- Sistema de métricas de rendimiento con endpoint GET /metrics/performance para super_admin [04/11/2025]
- Endpoint GET /metrics/trends para análisis temporal de actividad con parámetro days [04/11/2025]
- Métricas avanzadas: engagement rate, growth rate, distribución de contenido y top reacciones [04/11/2025]
- Parámetro opcional communityId en GET /communities/requests/received para filtrar solicitudes por comunidad específica [05/11/2025]
- Parámetro opcional communityId en PUT /communities/requests/:requestId para validar que la solicitud pertenece a la comunidad especificada [05/11/2025]
- Validador validateGetReceivedRequests específico para endpoint de solicitudes recibidas [05/11/2025]
- Mejora en GET /communities/admin/:communityId/posts para incluir datos completos: estado del post, nombre/apellido/representante, correo, teléfono, rubro/industria [06/11/2025]
- Mejora en GET /communities/requests/received para incluir datos completos: correo, teléfono, rubro/industria en solicitudes de comunidad [06/11/2025]
- Agregar campo phone (teléfono) en GET /communities/admin/:communityId/members/search [06/11/2025]
- Agregar campo email (correo) en GET /communities/:id/admins [06/11/2025]
- Agregar campo company (empresa/compañía) en GET /communities/admin/:communityId/posts para información completa del autor [11/11/2025]
- Agregar campo company en GET /communities/requests/received con manejo correcto según rol (user.company para todos los tipos de usuario) [11/11/2025]
- Agregar campos company e industry en GET /communities/admin/:communityId/posts/search para información completa del autor [11/11/2025]
- Endpoint GET /communities/:id/admins diferencia respuesta por roles: empresa/parque usan firstName como company [11/11/2025]
- Corrección en GET /communities/admin/:communityId/posts y /posts/search: empresa/parque usan firstName como company [11/11/2025]
- Corrección en GET /communities/admin/:communityId/members/search: empresa/parque usan firstName como company [11/11/2025]
- Corrección en GET /communities/:id/admins (communityService): empresa/parque usan firstName como company [11/11/2025]
- Tabla community_members creada para separar lógica de membresías y bloqueos [14/11/2025]
- Modelo CommunityMember agregado con campos role, status, joinedAt, blockedAt, blockReason [14/11/2025]
- Migración automática de datos existentes de community_requests y community_admins a community_members [14/11/2025]
- Sistema de bloqueo refactorizado para usar community_members en lugar de crear admins falsos [14/11/2025]
- Registro automático en community_members cuando se aprueba solicitud de unión o se acepta invitación [14/11/2025]
- Registro automático del creador en community_members al crear comunidad [14/11/2025]
- Middleware checkCommunityAccess para verificar usuarios bloqueados antes de acciones en comunidad [14/11/2025]

### Changed

- Database Manager actualizado con modelos de pagos [31/10/2025]
- ErrorHandler actualizado con errores de pagos y suscripciones [31/10/2025]
- Sistema de jobs con node-cron integrado en servidor [31/10/2025]
- Mejora en formateo de respuestas de endpoints de administración para empresas y parques [28/10/2025]
- GET /admin/users/approval ahora muestra representative en firstName y businessName en company para empresas/parques [28/10/2025]
- GET /admin/posts/approval ahora muestra representative en firstName y businessName en empresa para autores empresas/parques [28/10/2025]
- lastName se establece como null para usuarios con rol empresa o parque_industrial [28/10/2025]
- Refactorización de handleJoinRequest para incluir creator con role y businessProfile en query [30/10/2025]
- Optimización de notificaciones masivas en communityService usando notifyCommunityMembers [30/10/2025]
- Agregar soporte para vista previa de enlaces en respuestas de shares y posts [31/10/2025]
- Mejorar el método getFullUserProfile para incluir el conteo de contactos en la respuesta del perfil de usuario. [31/10/2025]
- Agregar información de comunidad en las respuestas de publicaciones compartidas y en el método sharePost. [03/11/2025]
- Refactorización de changeMemberRole para manejar casos donde usuario ya tiene el rol solicitado [04/11/2025]
- Endpoint GET /communities/:id/members ahora incluye email e información de bloqueo (isBlocked, blockedAt, blockReason) [06/11/2025]
- Corrección en filtro de rol en GET /communities/admin/:communityId/members/search para mapear correctamente persona/empresa/parque [06/11/2025]
- Mejora en normalización de email en búsqueda de miembros para ignorar acentos correctamente [06/11/2025]
- Refactorización completa del sistema de bloqueo de miembros usando nueva tabla community_members [14/11/2025]
- Lógica de \_blockMember actualizada para crear registros correctos sin convertir usuarios en administradores [14/11/2025]
- Métodos handleJoinRequest, acceptInvitation y createCommunity actualizados para registrar automáticamente en community_members [14/11/2025]

### Fixed

- Validación de concurrencia en pagos con índice único [31/10/2025]
- Corrección de sintaxis SQL en modelo processedWebhook (campo unique duplicado) [31/01/2025]
- Agregar búsqueda por representante de perfil de negocio en filtros de usuarios [28/10/2025]
- Mejorar la búsqueda de usuarios y publicaciones para ignorar acentos y permitir filtrado en memoria [29/10/2025]
- Corrección de error en \_buildUserDisplayName cuando user.role es undefined [30/10/2025]
- Fix en notificaciones de nuevos miembros: ahora se envía a TODOS los miembros de la comunidad [30/10/2025]
- Agregado metadata.communityId en communityMemberJoin para verificación de preferencias [30/10/2025]
- Agregar soporte para comunidades donde el usuario es creador y miembro aprobado en el método getCommunityPosts. [03/11/2025]
- Corrección de manejo de errores en endpoints de cambio de rol: ahora retorna respuestas informativas en lugar de errores 500 [04/11/2025]
- Fix en modelo CommunityAdmin: agregado BusinessProfile a getModels() para evitar errores de include [04/11/2025]
- Corrección de atributos en BusinessProfile include: removido businessName que no existe en el modelo [04/11/2025]
- Corrección crítica en searchCommunityMembers: ahora busca en CommunityRequest con status 'approved' en lugar de solo CommunityAdmin [06/11/2025]
- Fix en inclusión del creador de comunidad en lista de miembros cuando no está en CommunityRequest [06/11/2025]
- Corrección de filtros de búsqueda y estado (blocked/active) para mostrar todos los miembros reales de la comunidad [06/11/2025]
- Corrección de búsqueda en getAllUsersForApproval: ahora maneja correctamente nombres completos con espacios [06/11/2025]
- Fix en búsqueda de posts/shares para aprobación: usa representante como nombre para empresas/parques [06/11/2025]
- Corrección de búsqueda en searchCommunityMembers: ahora maneja nombres completos con espacios correctamente [06/11/2025]
- Fix en lógica de búsqueda para coincidir con formatContactUserResponse: busca en firstName, lastName, representative y company [06/11/2025]
- Mejora en filtros de búsqueda para ignorar acentos y manejar nombres compuestos correctamente [06/11/2025]
- Corrección crítica: usuarios bloqueados ya no se convierten incorrectamente en administradores [14/11/2025]
- Fix en lógica de bloqueo: ahora usa community_members.status='blocked' en lugar de community_admins.isActive=false [14/11/2025]
- Implementación de restricciones para usuarios bloqueados: no pueden crear posts, comentar ni reaccionar en comunidades [14/11/2025]

### Security

- Middleware de verificación de acceso a comunidades para prevenir acciones de usuarios bloqueados [14/11/2025]
- Validación de membresía antes de permitir interacciones en posts, comentarios y reacciones de comunidades [14/11/2025]

## [1.0.0] - 27-01-2025

### Added

- Sistema de autenticación JWT con refresh tokens y rotación automática
- Autenticación con Google OAuth integrada
- Sistema de roles: persona, empresa, parque_industrial, super_admin
- CRUD completo de usuarios y perfiles (personas y empresas)
- Sistema de posts con visibilidad (public, private, connections)
- Sistema de comentarios y replies anidados
- Sistema de reacciones (like, love, laugh, angry, sad)
- Sistema de shares (compartir posts) completo
- Sistema de contactos y solicitudes de conexión
- Sistema de sugerencias de contactos con conteo y estados
- Sistema de comunidades completo (CRUD, miembros, solicitudes)
- Sistema de consultorías con chat integrado
- Sistema de moderación y administración completo
- Sistema de notificaciones integrado con microservicio
- Upload de archivos a AWS S3 (avatares, banners, logos, estatutos)
- Sistema de persistencia de link preview en posts y shares
- Endpoint POST /url-preview para extraer metadatos de URLs
- Health check mejorado con estadísticas de BD, CPU, memoria
- Funcionalidad de búsqueda general con validaciones
- Plantillas de correo electrónico para todas las notificaciones
- Scripts de versionado automático y manejo de CHANGELOG
- Seeder de administrador con verificación automática
- Sistema de logs de administración y acciones de moderación
- Tests unitarios, integración y E2E completos
- Database Manager centralizado para gestión de modelos
- Response formatters centralizados para consistencia
- Validadores manuales para todos los endpoints
- Middleware de autenticación y autorización por roles
- Rate limiting en endpoints críticos
- Sistema de soft delete para usuarios y contenido

### Changed

- Refactorización de services con Database Manager
- Optimización de queries con Promise.all
- Formatters actualizados para incluir linkPreview en feed
- Posts y shares incluyen approvalStatus para moderación
- Mejoras en plantillas de correo electrónico con nuevo diseño
- Optimización de búsquedas eliminando paginado innecesario
- Refactorización de controladores con asyncHandler
- Actualización de configuraciones para desarrollo y producción
- Mejora en sincronización de modelos (force: true dev, false prod)
- Simplificación de lógica de búsqueda de comunidades
- Optimización de consultas de sugerencias
- Actualización de CORS y configuraciones de seguridad
- Validación de términos de búsqueda (mínimo 1 carácter)

### Fixed

- Corrección de búsqueda por nombre completo en aprobaciones
- Corrección de approvalStatus en shares para moderación
- Corrección de conversión de action a status en updatePostApproval
- Corrección de query para obtener nombre de comunidad en feed
- Corrección de validaciones de URL en registro y perfil
- Fix en filtros de roles para excluir super_admin
- Corrección de parámetros de seguridad en métodos de chat
- Fix en validación de cantidad de caracteres para coherencia
- Corrección de mensajes de error para cuentas bloqueadas
- Fix en manejo de errores global
- Corrección de enlaces de imágenes en plantillas de correo
- Fix en lógica de desactivación de usuario
- Validaciones de timestamps en snake_case
- Eliminación de archivos de migración obsoletos

### Security

- Validación de entrada de datos en todos los endpoints
- Protección contra ataques comunes (XSS, CSRF)
- Encriptación de contraseñas con bcrypt (12 rounds)
- Validación de clientes antes de operaciones críticas
- Sanitización de archivos subidos a S3
- Validación estricta de tipos de archivo
- Implementación de rate limiting
- Manejo seguro de sesiones de usuario
- Revocación de tokens al desactivar usuarios

---

**Versión inicial del backend APIA Social con todas las funcionalidades core implementadas.**
