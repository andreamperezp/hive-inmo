# 📚 APIA Backend - Documentación Completa

## 🌟 Bienvenido al Sistema APIA Social Platform

Esta es la documentación técnica completa del backend de **APIA Social Platform**, una red social empresarial que conecta personas, empresas y parques industriales en un ecosistema colaborativo único.

---

## 📋 Índice de Documentación

### 🏗️ Arquitectura y Diseño
- [Database ER Diagram](./sistema/database-er-diagram.md) - Esquema completo de base de datos
- [Architecture](./sistema/ARCHITECTURE.md) - Arquitectura del sistema

### 🔐 Autenticación y Seguridad
- [Sistema de Autenticación](./sistema/AUTENTICACION-SISTEMA-COMPLETO.md) - JWT, OAuth, Tokens
- [Sistema de Tokens](./sistema/TOKENS-SISTEMA-COMPLETO.md) - Refresh tokens y rotación
- [Sistema de Roles](./sistema/ROLES-SISTEMA-COMPLETO.md) - Permisos por rol

### 👥 Gestión de Usuarios
- [Flujo de Autenticación](./flujos/autenticacion.md) - Login, registro, verificación
- [Flujo de Perfiles](./flujos/perfiles.md) - Gestión de perfiles
- [Sistema de Perfiles](./sistema/PERFILES-SISTEMA-COMPLETO.md) - Perfiles diferenciados
- [Flujos de Usuarios](./sistema/FLUJOS-USUARIOS-SISTEMA-COMPLETO.md) - Ciclo de vida completo

### 💬 Sistema Social
- [Flujo de Posts](./flujos/posts.md) - Creación y gestión de posts
- [Sistema de Posts](./sistema/POSTS-SISTEMA-COMPLETO.md) - Posts completo
- [Flujo de Comentarios](./flujos/comentarios.md) - Comentarios y replies
- [Sistema de Reacciones](./sistema/REACCIONES-SISTEMA-COMPLETO.md) - Sistema de reacciones
- [Comentarios y Shares](./flujos/COMENTARIOS-SHARES-FLUJO-REAL.md) - Flujo real implementado

### 🤝 Red de Contactos
- [Flujo de Contactos](./flujos/contactos.md) - Solicitudes y conexiones
- [Sistema de Contactos](./sistema/CONTACTOS-SISTEMA-COMPLETO.md) - Red empresarial

### 🏢 Comunidades
- [Flujo de Comunidades](./flujos/comunidades.md) - Gestión de comunidades
- [Sistema de Comunidades](./sistema/COMUNIDADES-SISTEMA-COMPLETO.md) - Comunidades completo
- [Historial de Membresías](./HISTORIAL-MEMBRESIAS-COMUNIDADES.md) - Tracking de membresías

### 💼 Consultorías
- [Sistema de Consultorías](./sistema/CONSULTANCY-SISTEMA-COMPLETO.md) - Plataforma B2B

### 💰 Pagos y Suscripciones
- [Sistema de Pagos Completo](./SISTEMA-PAGOS-COMPLETO.md) - Arquitectura de pagos
- [Pagos de Anuncios](./sistema/PAGOS-ADS-SISTEMA-COMPLETO.md) - Integración con ADS
- [Endpoints de Pagos](./sistema/PAGOS-ENDPOINTS.md) - API de pagos
- [Endpoints de Suscripciones](./sistema/SUSCRIPCIONES-ENDPOINTS.md) - API de suscripciones
- [MercadoPago Endpoints](./mercadopago/MERCADOPAGO-ENDPOINTS.md) - Integración MP
- [MercadoPago Implementación](./mercadopago/MERCADOPAGO-IMPLEMENTACION-COMPLETA.md) - Detalles técnicos
- [Sistema de Webhooks](./sistema/WEBHOOKS-SISTEMA-COMPLETO.md) - Procesamiento automático
- [Integración ADS-Pagos](./sistema/INTEGRACION-ADS-PAGOS.md) - Backend ↔ ADS

### 📊 Planes y Control de Acceso
- [Planes de Usuario](./sistema/PLANES-USUARIO-SISTEMA-COMPLETO.md) - Sistema de planes
- [Control de Acceso](./sistema/PLANES-CONTROL-ACCESO.md) - Restricciones por plan
- [Permisos por Rol](./APIA-PERMISOS-DOCUMENTO.txt) - Matriz de permisos

### 🔧 Administración
- [Sistema Super Admin](./sistema/SUPER-ADMIN-SISTEMA-COMPLETO.md) - Panel administrativo
- [Sistema Admin](./sistema/ADMIN-SISTEMA-COMPLETO.md) - Gestión completa

### 📧 Notificaciones
- [Sistema de Emails](./sistema/EMAILS-SISTEMA-COMPLETO.md) - Notificaciones por email

### 🛠️ Desarrollo y Testing
- [Sistema de Seeders](./sistema/SEEDERS-SISTEMA-COMPLETO.md) - Datos de demostración
- [Sistema de Debug](./sistema/DEBUG-SISTEMA-COMPLETO.md) - Herramientas de debugging
- [Sistema de Métricas](./sistema/METRICAS-SISTEMA-COMPLETO.md) - Performance y analytics

### 📡 API y Endpoints
- [Endpoints Completos](./sistema/ENDPOINTS.md) - Listado completo de API

---

## 🛠️ Tecnologías Utilizadas

### Backend Stack
- **Node.js 18+** - Runtime de JavaScript
- **Express.js 5** - Framework web
- **PostgreSQL** - Base de datos relacional
- **Sequelize 6** - ORM para PostgreSQL
- **JWT** - Autenticación con tokens
- **AWS S3** - Almacenamiento de archivos
- **SendGrid** - Servicio de emails
- **MercadoPago SDK** - Procesamiento de pagos
- **Jest** - Framework de testing
- **ES Modules** - Sistema de módulos moderno

### Herramientas de Desarrollo
- **Postman** - Testing de API
- **Nodemon** - Hot reload en desarrollo
- **Sequelize CLI** - Gestión de migraciones
- **Node-cron** - Jobs programados

---

## 📊 Estado del Proyecto

### ✅ Funcionalidades Implementadas

#### 🔐 Autenticación y Usuarios
- Sistema de autenticación JWT con refresh tokens
- Autenticación con Google OAuth
- Sistema de roles (persona/empresa/parque/super_admin)
- Gestión de perfiles diferenciados
- Verificación de email
- Recuperación de contraseña
- Cambio de email seguro

#### 💬 Sistema Social
- Posts con visibilidad (public/private/connections)
- Comentarios y replies anidados
- Sistema de reacciones (like/love/laugh/angry/sad)
- Sistema de shares con comentarios
- Link preview automático
- Moderación de contenido

#### 🤝 Red de Contactos
- Solicitudes de contacto
- Sugerencias inteligentes
- Estados de conexión
- Gestión de contactos

#### 🏢 Comunidades
- Creación y gestión de comunidades
- Sistema de membresías con roles
- Invitaciones y solicitudes
- Moderación avanzada
- Bloqueo de miembros
- Posts de comunidad
- Historial de membresías

#### 💼 Consultorías
- Ofertas de consultoría
- Sistema de solicitudes
- Mensajería especializada
- Gestión de estados
- Notificaciones automáticas

#### 💰 Pagos y Suscripciones
- 3 planes de suscripción (FREE/BASIC/FULL)
- Integración con MercadoPago
- Sistema de preapprovals (suscripciones recurrentes)
- Pagos de anuncios
- Webhooks automáticos
- Activación automática de planes
- Upgrades y downgrades
- Cancelación de suscripciones

#### 🛡️ Control de Acceso
- Restricciones por plan de pago
- Límites de creación de comunidades
- Control de acceso a chat
- Control de información personal
- Validaciones por rol

#### 🔧 Administración
- Dashboard administrativo completo
- Gestión de usuarios (18+ endpoints)
- Moderación de contenido
- Gestión de comunidades
- Métricas y reportes
- Historial de auditoría
- Exportación de datos

#### 📧 Notificaciones
- 9 tipos de emails implementados
- Templates HTML responsivos
- Envío asíncrono
- Integración con SendGrid

#### 📁 Archivos
- Upload a AWS S3
- Avatares y banners
- Logos y documentos
- Validación de tipos y tamaños
- Cleanup automático

#### 🛠️ Desarrollo
- 20+ seeders con datos realistas
- 200+ registros de demostración
- Sistema de debugging
- Métricas de performance
- Testing completo
- Database Manager centralizado
- Response Formatters estandarizados

---

## 📈 Métricas de Calidad

- **30+ modelos** de base de datos
- **100+ endpoints** funcionales
- **200+ tests** pasando
- **85%+ coverage** en métricas críticas
- **20+ seeders** seguros
- **9 tipos de emails** con templates
- **18+ endpoints** de administración
- **5 middlewares** de control de acceso
- **Arquitectura centralizada** con Database Manager
- **Formatters centralizados** para consistencia
- **Timestamps estandarizados** en snake_case

---

## 📝 Proceso de Desarrollo Obligatorio

1. **Implementar** funcionalidad (controller → service → routes)
2. **Crear tests** inmediatamente después
3. **Ejecutar** tests específicos del módulo
4. **Validar** que todos los tests pasen
5. **Actualizar** documentación correspondiente
6. **Actualizar** CHANGELOG.md
7. **Commit** solo con tests pasando

---

## 🔄 Flujo de Testing

```bash
# 1. Implementar funcionalidad
# 2. Crear tests
npm run test:unit

# 3. Si pasan, ejecutar todos
npm test

# 4. Solo hacer commit si todo pasa ✅
```

---

## 📚 Actualización de Documentación

Cada nueva funcionalidad **DEBE** actualizar:
- ✅ Documento de sistema específico
- ✅ Documento de flujo correspondiente
- ✅ Postman collection
- ✅ Database ER diagram (si hay cambios de BD)
- ✅ CHANGELOG.md
- ✅ Tests correspondientes

---

## 📞 Soporte y Contacto

Para dudas técnicas o contribuciones:
- 📧 **Email**: dev@apia.com
- 📱 **Slack**: #apia-backend
- 🐛 **Issues**: GitHub Issues
- 📖 **Wiki**: Confluence interno

---

*Documentación actualizada: Enero 2026*  
*Versión del Sistema: 1.0.0*  
*Estado: ✅ Producción Ready*
