# APIA Social Backend

**Plataforma social empresarial** que conecta personas, empresas y parques industriales en un ecosistema colaborativo único.

## 📊 Estado Actual

**Versión**: 1.0.0  
**Última Actualización**: Enero 2026  
**Estado**: ✅ Producción Ready  
**Endpoints**: 120+  
**Modelos**: 29  
**Controllers**: 25  
**Services**: 30+

📝 **[Ver Estado Completo del Backend](./documentacion/ESTADO-ACTUAL-BACKEND.md)**

---

## 🚀 Funcionalidades Principales

### 🔐 Autenticación y Seguridad
- **JWT con refresh tokens**: Access 15min, Refresh 7 días
- **Google OAuth**: Autenticación social integrada
- **Verificación de email**: Tokens de 24h
- **Recuperación de contraseña**: Sistema seguro
- **Cambio de email**: Verificación en dos pasos
- **4 roles**: persona, empresa, parque_industrial, super_admin

### 👥 Gestión de Usuarios
- **Perfiles diferenciados**: Persona, Empresa, Parque Industrial
- **BusinessProfile**: Datos empresariales completos
- **Upload a S3**: Avatares, banners, logos, estatutos
- **Búsqueda avanzada**: Con filtros por rol, industria
- **Estadísticas**: Posts, contactos, comunidades

### 💬 Sistema Social
- **Posts**: Visibilidad (public/private/connections)
- **Comentarios y Replies**: Sistema anidado
- **Reacciones**: 5 tipos (like, love, laugh, angry, sad)
- **Shares**: Compartir con comentarios adicionales
- **Link Preview**: Scraping automático de URLs
- **Feed personalizado**: Por conexiones y comunidades

### 🤝 Red de Contactos
- **Solicitudes**: Enviar, aceptar, rechazar
- **Sugerencias inteligentes**: Basadas en industria y ubicación
- **Estados de conexión**: none, pending, connected
- **Gestión completa**: Eliminar contactos

### 🏢 Comunidades Empresariales
- **Creación**: Solo empresas/parques según plan
- **Límites por plan**: FREE: 1, BASIC: 1, PREMIUM: ilimitado
- **Membresías**: Roles (member/admin)
- **Solicitudes e invitaciones**: Sistema completo
- **Moderación**: Bloqueo de miembros, gestión de posts
- **Historial**: Tracking de membresías

### 💰 Pagos y Suscripciones
- **3 planes**: FREE, BASIC, PREMIUM
- **MercadoPago**: Preapprovals (suscripciones recurrentes)
- **Pagos de anuncios**: Tabla AdPayment específica
- **Webhooks unificados**: payment, preapproval, merchant_order
- **Sincronización automática**: Cron diario 2:00 AM
- **Upgrades con prorrateado**: Cálculo automático
- **Notificaciones**: 6 tipos de notificaciones de pagos
- **Integración ADS**: Endpoint específico para microservicio

### 🛡️ Control de Acceso
- **5 middlewares**: checkSubscription, checkAdPayment, planAccess, communityAccess, chatAccess
- **Restricciones por plan**: FREE/BASIC/PREMIUM
- **Límites de comunidades**: Por rol y plan
- **Control de chat**: Según plan del usuario
- **Validaciones por rol**: persona/empresa/parque/super_admin

### 🔧 Panel de Administración
- **Dashboard**: Estadísticas del sistema
- **Gestión de usuarios**: Aprobar, rechazar, bloquear, eliminar
- **Moderación de contenido**: Posts, shares, comentarios
- **Gestión de comunidades**: Supervisión completa
- **Gestión de planes**: Cambios manuales de suscripción
- **Métricas y reportes**: Analytics avanzados

### 📧 Notificaciones
- **15+ tipos**: Emails transaccionales
- **Templates HTML**: Responsivos con SendGrid
- **Notificaciones de pagos**: 6 tipos implementados
- **Integración microservicio**: Notificaciones en tiempo real
- **Envío asíncrono**: Sin bloquear la aplicación

### 💼 Consultorías
- **Solicitudes**: Sistema B2B de consultoría
- **Gestión de estados**: pending, in_progress, completed
- **Mensajería especializada**: Comunicación directa
- **Panel admin**: Gestión completa

---

## 🏗️ Arquitectura Técnica

### Stack Tecnológico
- **Node.js 18+** con ES Modules
- **Express.js 5** - Framework web
- **PostgreSQL** - Base de datos
- **Sequelize 6** - ORM
- **JWT** - Autenticación
- **AWS S3** - Almacenamiento
- **SendGrid** - Emails
- **MercadoPago SDK** - Pagos
- **Jest** - Testing

### Patrones Implementados
- **Controller-Service Pattern**
- **Database Manager Pattern**
- **Response Formatters**
- **AsyncHandler Pattern**
- **Middleware Chain**
- **Soft Delete**
- **UUID Primary Keys**
- **Snake Case Timestamps**

---

## 🚀 Inicio Rápido

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Configurar base de datos
npm run db:fresh

# Iniciar servidor
npm run dev
```

### Scripts Principales

```bash
# Servidor
npm start                    # Producción
npm run dev                  # Desarrollo

# Base de datos
npm run migrate              # Ejecutar migraciones
npm run seeders              # Ejecutar seeders
npm run db:fresh             # Migrar y poblar
npm run db:reset             # Reset completo

# Seeders específicos
npm run seed:all             # Todos los seeders
npm run seed:roles           # Solo roles
npm run seed:admin           # Solo admin
npm run seed:plans           # Solo planes

# Testing
npm test                     # Todos los tests
npm run test:coverage        # Con coverage
npm run test:watch           # Modo watch
```

---

## 📊 Estadísticas del Sistema

### Componentes
| Componente | Cantidad |
|------------|----------|
| Endpoints | 120+ |
| Modelos | 29 |
| Controllers | 25 |
| Services | 30+ |
| Middlewares | 8 |
| Validators | 15+ |
| Seeders | 17 |

### Endpoints por Categoría
- Autenticación: 10
- Perfiles: 8
- Posts: 12
- Comentarios: 6
- Replies: 6
- Reacciones: 8
- Shares: 8
- Contactos: 10
- Comunidades: 25
- Consultorías: 5
- Pagos: 8
- Suscripciones: 10
- Administración: 25
- Sistema: 5

---

## 📚 Documentación

### Documentos Principales
- **[📊 Estado Actual del Backend](./documentacion/ESTADO-ACTUAL-BACKEND.md)** - Estado completo
- **[📊 Resumen Ejecutivo](./documentacion/RESUMEN-EJECUTIVO.md)** - Resumen funcionalidades
- **[📚 Índice Maestro](./documentacion/INDICE-MAESTRO.md)** - Índice completo
- **[🚀 Guía Rápida](./documentacion/GUIA-RAPIDA.md)** - Inicio rápido

### Documentación por Sistema
- **Sistema de Autenticación**: `documentacion/sistema/AUTENTICACION-SISTEMA-COMPLETO.md`
- **Sistema de Pagos**: `documentacion/SISTEMA-PAGOS-COMPLETO.md`
- **Sistema de Comunidades**: `documentacion/sistema/COMUNIDADES-SISTEMA-COMPLETO.md`
- **Sistema de Administración**: `documentacion/sistema/ADMIN-SISTEMA-COMPLETO.md`
- **Base de Datos**: `documentacion/sistema/database-er-diagram.md`
- **Endpoints**: `documentacion/sistema/ENDPOINTS.md`

### Reglas de Backend
- **Arquitectura**: `.amazonq/rules/backend/architecture.md`
- **API Design**: `.amazonq/rules/backend/api-design.md`
- **Autenticación**: `.amazonq/rules/backend/authentication.md`
- **Base de Datos**: `.amazonq/rules/backend/database.md`
- **Validaciones**: `.amazonq/rules/backend/validation.md`
- **Pagos**: `.amazonq/rules/backend/payments.md`

---

## 🔗 Integraciones

### Servicios Externos
- **AWS S3**: Almacenamiento de archivos
- **SendGrid**: Envío de emails
- **MercadoPago**: Procesamiento de pagos
- **Google OAuth**: Autenticación social

### Microservicios
- **ADS Service**: Sistema de anuncios
- **Chat & Notification Service**: Mensajería en tiempo real

---

- 📖 **Documentación**: [./documentacion/](./documentacion/)

---

*Documentación actualizada: Enero 2026*  
*Versión del Sistema: 1.0.0*  
*Estado: ✅ Producción Ready*
