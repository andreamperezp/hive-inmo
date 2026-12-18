# 📊 Estado Actual del Backend APIA - Enero 2026

## 🎯 Resumen Ejecutivo

**Versión**: 1.0.0  
**Última Actualización**: 07/01/2026  
**Estado**: ✅ Producción Ready  
**Endpoints Funcionales**: 120+  
**Modelos de BD**: 29  
**Controllers**: 25  
**Services**: 30+

---

## 📁 Estructura del Proyecto

### Controllers Implementados (25)
```
src/app/controllers/
├── adminCommunityController.js      # Gestión admin de comunidades
├── adminController.js               # Panel de administración general
├── authController.js                # Autenticación y registro
├── chatController.js                # Validación de acceso a chat
├── commentController.js             # Sistema de comentarios
├── communityController.js           # Gestión de comunidades
├── consultancyController.js         # Sistema de consultorías
├── contactController.js             # Red de contactos
├── debugController.js               # Herramientas de debugging
├── metricsController.js             # Métricas y analytics
├── passwordController.js            # Recuperación de contraseña
├── paymentController.js             # Sistema de pagos
├── planController.js                # Gestión de planes
├── postController.js                # Sistema de posts
├── profileController.js             # Gestión de perfiles
├── reactionController.js            # Sistema de reacciones
├── replyController.js               # Respuestas a comentarios
├── searchController.js              # Búsqueda general
├── shareController.js               # Sistema de shares
├── subscriptionController.js        # Gestión de suscripciones
├── subscriptionSyncController.js    # Sincronización con MP
├── tokenController.js               # Gestión de tokens
├── urlPreviewController.js          # Preview de URLs
├── userController.js                # Gestión de usuarios
├── verificationController.js        # Verificación de email
└── webhookController.js             # Webhooks de MercadoPago
```

### Modelos de Base de Datos (29)
```
src/database/models/
├── adPayment.js                     # Pagos de anuncios (específico)
├── businessProfile.js               # Perfiles empresariales
├── comment.js                       # Comentarios en posts
├── community.js                     # Comunidades empresariales
├── communityAdmin.js                # Administradores de comunidades
├── communityInvitation.js           # Invitaciones a comunidades
├── communityMember.js               # Miembros de comunidades
├── communityMembershipHistory.js    # Historial de membresías
├── communityRequest.js              # Solicitudes de unión
├── consultoria.js                   # Solicitudes de consultoría
├── contact.js                       # Contactos establecidos
├── contactRequest.js                # Solicitudes de contacto
├── moderationAction.js              # Acciones de moderación
├── payment.js                       # Pagos genéricos (suscripciones)
├── paymentProof.js                  # Comprobantes de pago
├── post.js                          # Publicaciones
├── postCounter.js                   # Contadores de posts
├── processedWebhook.js              # Webhooks procesados
├── reaction.js                      # Reacciones a posts
├── refreshToken.js                  # Tokens JWT de renovación
├── reply.js                         # Respuestas a comentarios
├── replyReaction.js                 # Reacciones a replies
├── role.js                          # Roles del sistema
├── share.js                         # Compartidos de posts
├── subscriptionPlan.js              # Planes de suscripción
├── user.js                          # Usuarios base
├── userCounter.js                   # Contadores de usuarios
├── userSubscription.js              # Suscripciones de usuarios
└── userToken.js                     # Tokens de verificación
```

### Services Implementados (30+)
```
src/app/services/
├── adminCommunityService.js         # Lógica admin de comunidades
├── adminService.js                  # Lógica de administración
├── authService.js                   # Autenticación y registro
├── checkoutService.js               # Procesamiento de pagos (legacy)
├── commentService.js                # Lógica de comentarios
├── communityService.js              # Lógica de comunidades
├── consultancyService.js            # Lógica de consultorías
├── contactService.js                # Lógica de contactos
├── emailService.js                  # Envío de emails
├── googleAuthService.js             # Autenticación con Google
├── notificationService.js           # Notificaciones al microservicio
├── paymentService.js                # Lógica de pagos
├── planService.js                   # Gestión de planes
├── postIdService.js                 # Validación de IDs de posts
├── postService.js                   # Lógica de posts
├── profileService.js                # Gestión de perfiles
├── reactionService.js               # Lógica de reacciones
├── replyService.js                  # Lógica de replies
├── searchService.js                 # Búsqueda general
├── shareService.js                  # Lógica de shares
├── subscriptionService.js           # Gestión de suscripciones
├── subscriptionSyncService.js       # Sincronización con MP
├── tokenService.js                  # Gestión de tokens
├── urlPreviewService.js             # Preview de URLs
├── userIdService.js                 # Validación de IDs de usuarios
└── userService.js                   # Lógica de usuarios
```

### Middlewares Implementados (8)
```
src/app/middlewares/
├── auth.js                          # Autenticación JWT
├── chatAccess.js                    # Control de acceso a chat
├── checkAdPayment.js                # Verificación de pago de anuncios
├── checkSubscription.js             # Verificación de suscripción
├── communityAccess.js               # Control de acceso a comunidades
├── logger.js                        # Logging de requests
├── planAccess.js                    # Control de acceso por plan
└── uploadToS3.js                    # Upload de archivos a S3
```

### Validators Implementados (15+)
```
src/app/validators/
├── adminCommunityValidators.js      # Validaciones admin comunidades
├── adminValidators.js               # Validaciones de administración
├── approvalValidators.js            # Validaciones de aprobación
├── authValidators.js                # Validaciones de autenticación
├── baseValidator.js                 # Utilidades de validación
├── commentValidators.js             # Validaciones de comentarios
├── communityValidators.js           # Validaciones de comunidades
├── consultancyValidators.js         # Validaciones de consultorías
├── contactValidators.js             # Validaciones de contactos
├── paramValidators.js               # Validaciones de parámetros
├── passwordValidators.js            # Validaciones de contraseña
├── paymentValidators.js             # Validaciones de pagos
├── postValidators.js                # Validaciones de posts
├── profileValidators.js             # Validaciones de perfiles
├── reactionValidators.js            # Validaciones de reacciones
├── searchValidators.js              # Validaciones de búsqueda
├── shareValidators.js               # Validaciones de shares
├── subscriptionValidators.js        # Validaciones de suscripciones
├── userApprovalValidators.js        # Validaciones de aprobación usuarios
└── warningValidators.js             # Validaciones de advertencias
```

---

## 🚀 Funcionalidades Implementadas

### 🔐 Sistema de Autenticación (100%)
- ✅ Registro diferenciado por roles (persona/empresa/parque/super_admin)
- ✅ Login con JWT (access token 15min + refresh token 7 días)
- ✅ Rotación automática de refresh tokens con JTI único
- ✅ Google OAuth integrado
- ✅ Verificación de email con tokens de 24h
- ✅ Recuperación de contraseña segura
- ✅ Cambio de email con verificación en dos pasos
- ✅ Cambio de contraseña con validación
- ✅ Logout con revocación de tokens
- ✅ Cookies httpOnly para seguridad

**Endpoints**: 10  
**Controllers**: authController, passwordController, verificationController, tokenController  
**Services**: authService, googleAuthService, tokenService, emailService

### 👥 Gestión de Usuarios y Perfiles (100%)
- ✅ Perfiles diferenciados (persona/empresa/parque)
- ✅ BusinessProfile para empresas y parques
- ✅ Upload de avatares y banners a S3
- ✅ Upload de logos y estatutos (empresas)
- ✅ Búsqueda de usuarios con filtros
- ✅ Estadísticas de perfil (posts, contactos, comunidades)
- ✅ Soft delete de usuarios
- ✅ Desactivación de cuentas
- ✅ Validaciones robustas por rol

**Endpoints**: 15+  
**Controllers**: profileController, userController  
**Services**: profileService, userService, userIdService  
**Modelos**: user, businessProfile, userCounter

### 💬 Sistema Social Completo (100%)
- ✅ Posts con visibilidad (public/private/connections)
- ✅ Posts en comunidades
- ✅ Comentarios en posts
- ✅ Replies anidados en comentarios
- ✅ Sistema de reacciones (like, love, laugh, angry, sad)
- ✅ Reacciones en posts, replies y shares
- ✅ Sistema de shares con comentarios adicionales
- ✅ Link preview automático con scraping
- ✅ Feed personalizado por conexiones
- ✅ Feed público
- ✅ Moderación de contenido
- ✅ Soft delete de contenido

**Endpoints**: 40+  
**Controllers**: postController, commentController, replyController, reactionController, shareController  
**Services**: postService, commentService, replyService, reactionService, shareService, urlPreviewService  
**Modelos**: post, comment, reply, reaction, replyReaction, share, postCounter

### 🤝 Red de Contactos (100%)
- ✅ Solicitudes de contacto
- ✅ Aceptar/rechazar solicitudes
- ✅ Cancelar solicitudes enviadas
- ✅ Eliminar contactos
- ✅ Sugerencias inteligentes de contactos
- ✅ Estados de conexión (none/pending/connected)
- ✅ Búsqueda de usuarios disponibles
- ✅ Conteo de contactos en perfil

**Endpoints**: 10+  
**Controllers**: contactController  
**Services**: contactService  
**Modelos**: contact, contactRequest

### 🏢 Sistema de Comunidades (100%)
- ✅ Creación de comunidades (solo empresas/parques según plan)
- ✅ Límites por plan (FREE: 1, BASIC: 1, PREMIUM: ilimitado)
- ✅ Sistema de membresías con roles (member/admin)
- ✅ Solicitudes de unión
- ✅ Invitaciones a comunidades
- ✅ Gestión de administradores
- ✅ Bloqueo/desbloqueo de miembros
- ✅ Posts exclusivos de comunidad
- ✅ Moderación de posts de comunidad
- ✅ Búsqueda de miembros con filtros
- ✅ Historial de membresías
- ✅ Notificaciones automáticas

**Endpoints**: 25+  
**Controllers**: communityController, adminCommunityController  
**Services**: communityService, adminCommunityService  
**Modelos**: community, communityMember, communityAdmin, communityRequest, communityInvitation, communityMembershipHistory

### 💼 Sistema de Consultorías (100%)
- ✅ Solicitudes de consultoría
- ✅ Gestión de estados (pending/in_progress/completed)
- ✅ Mensajería especializada
- ✅ Notificaciones automáticas
- ✅ Validaciones robustas
- ✅ Panel de administración

**Endpoints**: 5+  
**Controllers**: consultancyController  
**Services**: consultancyService  
**Modelos**: consultoria

### 💰 Sistema de Pagos y Suscripciones (100%)
- ✅ 3 planes (FREE/BASIC/PREMIUM)
- ✅ Integración MercadoPago con Preapprovals
- ✅ Suscripciones recurrentes automáticas
- ✅ Pagos de anuncios (tabla AdPayment específica)
- ✅ Webhooks unificados (payment, preapproval, merchant_order)
- ✅ Activación automática de suscripciones
- ✅ Upgrades con cálculo de prorrateado
- ✅ Downgrades y cancelación
- ✅ Cancelación de preapprovals en MP
- ✅ Sincronización automática con MP (cron diario 2:00 AM)
- ✅ Detección de cobros fallidos
- ✅ Cambio automático a plan FREE en caso de fallo
- ✅ Integración con microservicio ADS
- ✅ Notificaciones de pagos automáticas (6 tipos)
- ✅ Endpoint específico para microservicio ADS

**Endpoints**: 15+  
**Controllers**: paymentController, subscriptionController, subscriptionSyncController, webhookController  
**Services**: paymentService, subscriptionService, subscriptionSyncService, checkoutService  
**Modelos**: subscriptionPlan, userSubscription, payment, adPayment, paymentProof, processedWebhook  
**Jobs**: subscriptionCron.js (diario 2:00 AM)

### 🛡️ Control de Acceso por Planes (100%)
- ✅ Middleware checkSubscription
- ✅ Middleware checkAdPayment
- ✅ Middleware planAccess
- ✅ Middleware communityAccess
- ✅ Middleware chatAccess
- ✅ Restricciones por plan (FREE/BASIC/PREMIUM)
- ✅ Límites de comunidades por rol y plan
- ✅ Control de chat según plan
- ✅ Validaciones por rol

**Middlewares**: 5  
**Services**: planService

### 🔧 Panel de Administración (100%)
- ✅ Dashboard con estadísticas
- ✅ Gestión de usuarios (aprobar/rechazar/bloquear/eliminar)
- ✅ Moderación de posts y shares
- ✅ Gestión de comunidades
- ✅ Gestión de planes de suscripción
- ✅ Cambio manual de planes
- ✅ Métricas y reportes
- ✅ Historial de auditoría
- ✅ Exportación de datos
- ✅ Búsqueda avanzada con filtros

**Endpoints**: 25+  
**Controllers**: adminController, adminCommunityController, metricsController  
**Services**: adminService, adminCommunityService  
**Modelos**: moderationAction

### 📧 Sistema de Notificaciones (100%)
- ✅ 15+ tipos de notificaciones
- ✅ Templates HTML responsivos con SendGrid
- ✅ Envío asíncrono
- ✅ Notificaciones de bienvenida
- ✅ Notificaciones de contactos
- ✅ Notificaciones de comunidades
- ✅ Notificaciones de moderación
- ✅ Notificaciones de pagos (6 tipos):
  - payment_subscription_approved
  - payment_subscription_upgrade
  - payment_subscription_downgrade
  - payment_ad_approved
  - payment_failed
  - payment_subscription_cancelled
- ✅ Integración con microservicio de notificaciones
- ✅ Sistema de preferencias de notificaciones

**Services**: emailService, notificationService

### 📁 Gestión de Archivos (100%)
- ✅ Upload a AWS S3
- ✅ Avatares de usuarios
- ✅ Banners de usuarios
- ✅ Logos empresariales
- ✅ Estatutos (PDF)
- ✅ Imágenes de posts
- ✅ Validación de tipos (image/jpeg, image/png, image/webp, application/pdf)
- ✅ Validación de tamaños (100MB máximo)
- ✅ Cleanup automático de archivos antiguos

**Middlewares**: uploadToS3.js

### 🛠️ Herramientas de Desarrollo (100%)
- ✅ Sistema de seeders completo (17 seeders)
- ✅ Sistema de debugging
- ✅ Sistema de métricas
- ✅ Logs estructurados
- ✅ Health checks avanzados
- ✅ Scripts de gestión (seed:all, seed:roles, etc.)
- ✅ Testing automatizado (Jest)

**Controllers**: debugController, metricsController  
**Seeders**: 17 archivos .cjs con datos de demostración

---

## 📊 Estadísticas del Sistema

### Endpoints por Categoría
| Categoría | Cantidad | Estado |
|-----------|----------|--------|
| Autenticación | 10 | ✅ |
| Perfiles | 8 | ✅ |
| Posts | 12 | ✅ |
| Comentarios | 6 | ✅ |
| Replies | 6 | ✅ |
| Reacciones | 8 | ✅ |
| Shares | 8 | ✅ |
| Contactos | 10 | ✅ |
| Comunidades | 25 | ✅ |
| Consultorías | 5 | ✅ |
| Pagos | 8 | ✅ |
| Suscripciones | 10 | ✅ |
| Administración | 25 | ✅ |
| Sistema | 5 | ✅ |
| **TOTAL** | **120+** | ✅ |

### Modelos por Categoría
| Categoría | Modelos | Total |
|-----------|---------|-------|
| Usuarios | user, businessProfile, role, userCounter | 4 |
| Autenticación | refreshToken, userToken | 2 |
| Social | post, comment, reply, reaction, replyReaction, share, postCounter | 7 |
| Contactos | contact, contactRequest | 2 |
| Comunidades | community, communityMember, communityAdmin, communityRequest, communityInvitation, communityMembershipHistory | 6 |
| Consultorías | consultoria | 1 |
| Pagos | subscriptionPlan, userSubscription, payment, adPayment, paymentProof, processedWebhook | 6 |
| Moderación | moderationAction | 1 |
| **TOTAL** | | **29** |

### Seeders Implementados (17)
```
1. demo-roles.cjs                    # Roles del sistema
2. demo-admin.cjs                    # Super admin
3. demo-users.cjs                    # Usuarios de prueba
4. demo-business-profiles.cjs        # Perfiles empresariales
5. demo-subscription-plans.cjs       # Planes de suscripción
6. demo-plan-users.cjs               # Usuarios con planes
7. demo-communities.cjs              # Comunidades
8. demo-community-requests.cjs       # Solicitudes de comunidad
9. demo-contact-requests.cjs         # Solicitudes de contacto
10. demo-contacts.cjs                # Contactos establecidos
11. demo-posts.cjs                   # Posts de prueba
12. demo-comments.cjs                # Comentarios
13. demo-replies.cjs                 # Replies
14. demo-reactions.cjs               # Reacciones a posts
15. demo-reply-reactions.cjs         # Reacciones a replies
16. demo-shares.cjs                  # Shares de posts
17. demo-consultorias.cjs            # Consultorías
```

---

## 🔗 Integraciones

### Servicios Externos
- **AWS S3**: Almacenamiento de archivos (avatares, banners, documentos)
- **SendGrid**: Envío de emails transaccionales
- **MercadoPago**: Procesamiento de pagos y suscripciones
- **Google OAuth**: Autenticación social

### Microservicios
- **ADS Service**: Sistema de anuncios publicitarios
  - Endpoint específico: POST /ads/payments/create
  - Notificación automática tras pago aprobado
  - API Key: apia-ads-secret-key-2024
- **Chat & Notification Service**: Mensajería y notificaciones en tiempo real
  - Validación de acceso a chat
  - Notificaciones push automáticas

---

## 🎯 Características Técnicas

### Arquitectura
- **Patrón Controller-Service**: Separación de responsabilidades
- **Database Manager**: Gestión centralizada de modelos
- **Response Formatters**: Respuestas consistentes
- **AsyncHandler**: Manejo de errores centralizado
- **Middleware Chain**: Validaciones y autenticación
- **Soft Delete**: Integridad referencial
- **Timestamps snake_case**: Consistencia con PostgreSQL

### Seguridad
- **JWT con rotación**: Access token 15min, Refresh token 7 días
- **Cookies httpOnly**: Protección contra XSS
- **Bcrypt 12 rounds**: Hash seguro de contraseñas
- **Validaciones manuales**: Sin dependencias externas
- **Rate limiting**: Protección contra ataques
- **CORS configurado**: Seguridad de origen cruzado
- **Soft delete**: Recuperación de datos

### Performance
- **Promise.all**: Operaciones paralelas
- **Includes selectivos**: Solo campos necesarios
- **Database Manager**: Conexión compartida
- **Queries optimizadas**: Índices estratégicos
- **Caching**: En desarrollo

---

## 📝 Scripts Disponibles

### Servidor
```bash
npm start                    # Producción
npm run dev                  # Desarrollo con nodemon
```

### Base de Datos
```bash
npm run migrate              # Ejecutar migraciones
npm run migrate:rollback     # Deshacer última migración
npm run seeders              # Ejecutar todos los seeders
npm run seeders:rollback     # Rollback de seeders
npm run db:fresh             # Migrar y poblar
npm run db:reset             # Reset completo
```

### Seeders Específicos
```bash
npm run seed:all             # Todos los seeders
npm run seed:roles           # Solo roles
npm run seed:admin           # Solo admin
npm run seed:plans           # Solo planes
npm run seed:usersmp         # Usuarios de MercadoPago
```

### Testing
```bash
npm test                     # Todos los tests
npm run test:unit            # Tests unitarios
npm run test:integration     # Tests de integración
npm run test:e2e             # Tests end-to-end
npm run test:coverage        # Con coverage
npm run test:watch           # Modo watch
```

### Versionado
```bash
npm run version:patch        # Incrementar patch
npm run version:minor        # Incrementar minor
npm run version:major        # Incrementar major
npm run version:tag          # Crear tag
```

---

*Documento actualizado: 07/01/2026*  
*Versión del Sistema: 1.0.0*  
*Estado: ✅ Producción Ready*
