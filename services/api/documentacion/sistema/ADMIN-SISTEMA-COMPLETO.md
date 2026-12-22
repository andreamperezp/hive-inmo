# hive Backend - Sistema de Administración (LEGACY)

## ⚠️ **DOCUMENTACIÓN ACTUALIZADA DISPONIBLE**

**Esta documentación ha sido reemplazada por una versión más completa y actualizada.**

### 📋 **Nueva Documentación:**
**Archivo:** `SUPER-ADMIN-SISTEMA-COMPLETO.md`

### 🚀 **Mejoras en la Nueva Versión:**
- Documentación más detallada y organizada
- Ejemplos de requests/responses más completos
- Casos de uso específicos y prácticos
- Información de arquitectura y performance
- Códigos de error más detallados
- Configuraciones y límites específicos
- Guías de seguridad y auditoría

### 📖 **Por favor, consulta:**
```
documentacion/SUPER-ADMIN-SISTEMA-COMPLETO.md
```

---

# hive Backend - Sistema de Administración Completo (LEGACY)

## 🔐 **Autenticación Requerida**
Todos los endpoints requieren:
- **Token JWT válido** en header `Authorization: Bearer <token>` o cookie `accessToken`
- **Rol super_admin** - Solo usuarios con rol `super_admin` pueden acceder

---

## 📊 **DASHBOARD PRINCIPAL**

### **GET /api/v1/admin/dashboard**
Obtener métricas completas del dashboard principal del sistema.

**Response 200:**
```json
{
    "users": {
        "total": 1250,
        "active": 1100,
        "inactive": 120,
        "deleted": 30,
        "byRole": [
            {
                "role": "persona",
                "name": "Persona",
                "count": 800
            },
            {
                "role": "empresa",
                "name": "Empresa",
                "count": 300
            },
            {
                "role": "parque_industrial",
                "name": "Parque Industrial",
                "count": 50
            }
        ],
        "verification": {
            "verified": 1000,
            "unverified": 220
        }
    },
    "content": {
        "posts": {
            "total": 5420,
            "active": 5180,
            "deleted": 240
        },
        "comments": 18750,
        "reactions": {
            "total": 45200,
            "byType": {
                "like": 28500,
                "love": 8200,
                "laugh": 4800,
                "angry": 2100,
                "sad": 1600
            }
        },
        "shares": 3250,
        "visibility": {
            "public": 3890,
            "private": 890,
            "connections": 400
        },
        "media": {
            "withMedia": 2180,
            "withoutMedia": 3000,
            "percentage": 42
        }
    },
    "activity": {
        "last24h": {
            "users": 15,
            "posts": 45,
            "comments": 120
        },
        "last7d": {
            "users": 85,
            "posts": 280
        }
    },
    "moderation": {
        "total": 156,
        "last7d": 12,
        "byAction": {
            "delete": 89,
            "suspend": 34,
            "approve": 23,
            "reject": 10
        }
    },
    "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## 👥 **GESTIÓN DE USUARIOS**

### **GET /api/v1/admin/users**
Listar todos los usuarios del sistema con filtros y paginación.

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Elementos por página (default: 10, max: 100)
- `role` (opcional): Filtrar por rol (`persona`, `empresa`, `parque_industrial`, `super_admin`)
- `status` (opcional): Filtrar por estado (`active`, `inactive`, `deleted`)
- `emailVerified` (opcional): Filtrar por verificación (`true`, `false`)
- `search` (opcional): Buscar por nombre o email (min: 2 chars)

**Response 200:**
```json
{
    "data": [
        {
            "id": "uuid",
            "email": "usuario@example.com",
            "firstName": "Juan",
            "lastName": "Pérez",
            "phone": "+5491123456789",
            "avatarUrl": "https://...",
            "isActive": true,
            "isDeleted": false,
            "emailVerified": true,
            "role": {
                "key": "persona",
                "name": "Persona"
            },
            "businessProfile": null,
            "created_at": "2024-01-15T10:30:00Z",
            "updated_at": "2024-01-15T10:30:00Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 150,
        "pages": 8
    }
}
```

### **GET /api/v1/admin/users/stats**
Obtener estadísticas generales de usuarios.

**Response 200:**
```json
{
    "total": 1250,
    "active": 1100,
    "inactive": 120,
    "deleted": 30,
    "byRole": [
        {
            "role": "persona",
            "name": "Persona",
            "count": 800
        },
        {
            "role": "empresa",
            "name": "Empresa",
            "count": 300
        }
    ],
    "verification": {
        "verified": 1000,
        "unverified": 220
    }
}
```

### **GET /api/v1/admin/users/:id**
Obtener detalles completos de un usuario específico.

**Response 200:**
```json
{
    "id": "uuid",
    "email": "usuario@example.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "phone": "+5491123456789",
    "avatarUrl": "https://...",
    "bannerUrl": "https://...",
    "bio": "Descripción del usuario",
    "province": "Buenos Aires",
    "city": "La Plata",
    "industry": "Tecnología",
    "company": "Tech Corp",
    "industrialSectors": ["software", "hardware"],
    "isActive": true,
    "isDeleted": false,
    "emailVerified": true,
    "role": {
        "key": "persona",
        "name": "Persona"
    },
    "businessProfile": null,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
}
```

### **PATCH /api/v1/admin/users/:id/status**
Activar o desactivar un usuario.

**Request Body:**
```json
{
    "isActive": true
}
```

**Response 200:**
```json
{
    "message": "User activated successfully",
    "userId": "uuid",
    "isActive": true
}
```

### **DELETE /api/v1/admin/users/:id**
Eliminar usuario (soft delete).

**Response 200:**
```json
{
    "message": "User deleted successfully",
    "userId": "uuid"
}
```

### **PATCH /api/v1/admin/users/:id/role**
Cambiar el rol de un usuario.

**Request Body:**
```json
{
    "roleKey": "empresa"
}
```

**Response 200:**
```json
{
    "message": "User role updated successfully",
    "userId": "uuid",
    "newRole": "empresa"
}
```

---

## 💬 **GESTIÓN DE PUBLICACIONES**

### **GET /api/v1/admin/posts**
Listar todas las publicaciones del sistema con filtros y paginación.

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Elementos por página (default: 10, max: 100)
- `visibility` (opcional): Filtrar por visibilidad (`public`, `private`, `connections`)
- `hasMedia` (opcional): Filtrar por contenido multimedia (`true`, `false`)
- `authorRole` (opcional): Filtrar por rol del autor (`persona`, `empresa`, `parque_industrial`)
- `search` (opcional): Buscar en contenido del post (min: 2 chars)

**Response 200:**
```json
{
    "data": [
        {
            "id": "uuid",
            "content": "Este es el contenido del post truncado a 200 caracteres...",
            "mediaUrl": "https://bucket.s3.amazonaws.com/posts/image.jpg",
            "visibility": "public",
            "isDeleted": false,
            "author": {
                "id": "uuid",
                "name": "Juan Pérez",
                "email": "juan@example.com",
                "role": "persona"
            },
            "stats": {
                "comments": 15,
                "reactions": 42,
                "shares": 8
            },
            "created_at": "2024-01-15T10:30:00Z",
            "updated_at": "2024-01-15T10:30:00Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 1250,
        "pages": 63
    }
}
```

### **GET /api/v1/admin/posts/stats**
Obtener estadísticas completas de contenido del sistema.

**Response 200:**
```json
{
    "posts": {
        "total": 5420,
        "active": 5180,
        "deleted": 240
    },
    "comments": 18750,
    "reactions": {
        "total": 45200,
        "byType": {
            "like": 28500,
            "love": 8200,
            "laugh": 4800,
            "angry": 2100,
            "sad": 1600
        }
    },
    "shares": 3250,
    "visibility": {
        "public": 3890,
        "private": 890,
        "connections": 400
    },
    "media": {
        "withMedia": 2180,
        "withoutMedia": 3000,
        "percentage": 42
    }
}
```

### **GET /api/v1/admin/posts/:id**
Obtener detalles completos de una publicación específica.

**Response 200:**
```json
{
    "id": "uuid",
    "content": "Contenido completo de la publicación sin truncar...",
    "mediaUrl": "https://bucket.s3.amazonaws.com/posts/image.jpg",
    "visibility": "public",
    "isDeleted": false,
    "moderationReason": null,
    "author": {
        "id": "uuid",
        "firstName": "Juan",
        "lastName": "Pérez",
        "email": "juan@example.com",
        "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/avatar.jpg",
        "isActive": true,
        "role": {
            "key": "persona",
            "name": "Persona"
        }
    },
    "comments": [
        {
            "id": "uuid",
            "content": "Comentario truncado a 100 caracteres...",
            "author": {
                "id": "uuid",
                "name": "María García"
            },
            "created_at": "2024-01-15T11:00:00Z"
        }
    ],
    "reactions": [
        {
            "id": "uuid",
            "type": "like",
            "user": {
                "id": "uuid",
                "name": "Carlos López"
            },
            "created_at": "2024-01-15T10:45:00Z"
        }
    ],
    "shares": [
        {
            "id": "uuid",
            "user": {
                "id": "uuid",
                "name": "Ana Martínez"
            },
            "created_at": "2024-01-15T12:00:00Z"
        }
    ],
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
}
```

### **DELETE /api/v1/admin/posts/:id**
Eliminar publicación (soft delete) por contenido inapropiado.

**Request Body (opcional):**
```json
{
    "reason": "Contenido inapropiado que viola las políticas de la comunidad"
}
```

**Response 200:**
```json
{
    "message": "Post deleted successfully",
    "postId": "uuid",
    "reason": "Contenido inapropiado que viola las políticas de la comunidad"
}
```

---

## 📋 **HISTORIAL DE MODERACIÓN**

### **GET /api/v1/admin/moderation/history**
Obtener historial completo de acciones de moderación.

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Elementos por página (default: 10, max: 100)
- `targetType` (opcional): Filtrar por tipo (`user`, `post`, `comment`)
- `action` (opcional): Filtrar por acción (`delete`, `suspend`, `activate`, `role_change`)
- `adminId` (opcional): Filtrar por administrador específico

**Response 200:**
```json
{
    "data": [
        {
            "id": "uuid",
            "targetType": "post",
            "targetId": "uuid",
            "action": "delete",
            "reason": "Contenido inapropiado",
            "admin": {
                "id": "uuid",
                "email": "admin@hive.test",
                "firstName": "Admin",
                "lastName": "Sistema"
            },
            "metadata": {
                "previousStatus": "active",
                "newStatus": "deleted"
            },
            "created_at": "2024-01-15T10:30:00Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 156,
        "pages": 8
    }
}
```

---

## 📈 **REPORTES DE ACTIVIDAD**

### **GET /api/v1/admin/reports/activity**
Generar reporte detallado de actividad del sistema por período.

**Query Parameters:**
- `period` (opcional): Período del reporte (default: `7d`)
  - `1d`: Último día
  - `7d`: Última semana
  - `30d`: Último mes
  - `90d`: Últimos 3 meses

**Response 200:**
```json
{
    "period": "30d",
    "startDate": "2023-12-15T10:30:00Z",
    "endDate": "2024-01-15T10:30:00Z",
    "daily": [
        {
            "date": "2024-01-15",
            "total": 45
        },
        {
            "date": "2024-01-14",
            "total": 38
        }
    ],
    "users": {
        "newRegistrations": 125,
        "activeUsers": 890
    },
    "content": {
        "newPosts": 450,
        "newComments": 1250,
        "newReactions": 3200
    }
}
```

---

## 📥 **EXPORTACIÓN DE DATOS**

### **GET /api/v1/admin/export/:type**
Exportar datos del sistema en formato CSV o JSON.

**Path Parameters:**
- `type`: Tipo de datos a exportar
  - `users`: Datos de usuarios
  - `posts`: Datos de publicaciones
  - `moderation`: Historial de moderación

**Query Parameters:**
- `format` (opcional): Formato de exportación (default: `csv`)
  - `csv`: Archivo CSV para descarga
  - `json`: Respuesta JSON estructurada
- Filtros adicionales según el tipo de datos

**Response 200 (CSV):**
```
Content-Type: text/csv
Content-Disposition: attachment; filename="hive-export-1705312200000.csv"

ID,Email,Nombre,Apellido,Rol,Estado,Verificado,Fecha Registro
uuid1,empresa@example.com,Empresa,Demo SA,empresa,Activo,Sí,2024-01-15T10:30:00Z
```

**Response 200 (JSON):**
```json
{
    "headers": ["ID", "Email", "Nombre", "Apellido", "Rol", "Estado", "Verificado", "Fecha Registro"],
    "data": [
        [
            "uuid1",
            "empresa@example.com",
            "Empresa",
            "Demo SA",
            "empresa",
            "Activo",
            "Sí",
            "2024-01-15T10:30:00Z"
        ]
    ]
}
```

---

## 🚨 **CÓDIGOS DE ERROR**

### **400 Bad Request**
- ID inválido (usuario/publicación)
- Usuario/Post ya eliminado
- No se puede modificar usuario eliminado
- Rol inválido
- Tipo de exportación inválido

### **401 Unauthorized**
- Token JWT faltante o inválido
- Token expirado

### **403 Forbidden**
- Usuario no tiene rol `super_admin`
- Permisos insuficientes

### **404 Not Found**
- Usuario no encontrado
- Publicación no encontrada

### **422 Unprocessable Entity**
- Datos de validación incorrectos
- Parámetros de filtro inválidos
- Período de reporte inválido

### **500 Internal Server Error**
- Error del servidor
- Error de base de datos
- Error en generación de archivos

---

## 📊 **RESUMEN DE ENDPOINTS**

### **Dashboard y Reportes (4 endpoints)**
```
GET    /api/v1/admin/dashboard          ✅ Dashboard principal
GET    /api/v1/admin/reports/activity   ✅ Reportes de actividad
GET    /api/v1/admin/export/:type       ✅ Exportación de datos
GET    /api/v1/admin/moderation/history ✅ Historial de moderación
```

### **Gestión de Usuarios (6 endpoints)**
```
GET    /api/v1/admin/users              ✅ Listado con filtros
GET    /api/v1/admin/users/stats        ✅ Estadísticas generales
GET    /api/v1/admin/users/:id          ✅ Detalles específicos
PATCH  /api/v1/admin/users/:id/status   ✅ Activar/Desactivar
DELETE /api/v1/admin/users/:id          ✅ Eliminar (soft delete)
PATCH  /api/v1/admin/users/:id/role     ✅ Cambiar rol
```

### **Gestión de Publicaciones (4 endpoints)**
```
GET    /api/v1/admin/posts              ✅ Listado con filtros
GET    /api/v1/admin/posts/stats        ✅ Estadísticas de contenido
GET    /api/v1/admin/posts/:id          ✅ Detalles completos
DELETE /api/v1/admin/posts/:id          ✅ Moderación con razón
```

### **TOTAL: 14 ENDPOINTS COMPLETAMENTE FUNCIONALES**

---

## 🔐 **SEGURIDAD IMPLEMENTADA**

- ✅ **Autenticación JWT** obligatoria en todos los endpoints
- ✅ **Autorización super_admin** exclusiva
- ✅ **Validaciones robustas** en todos los parámetros
- ✅ **Filtros seguros** con whitelist de valores
- ✅ **Límites de exportación** para prevenir abusos
- ✅ **Auditoría completa** de todas las acciones

---

## 📝 **FUNCIONALIDADES PRINCIPALES**

### **Dashboard Inteligente**
- Métricas en tiempo real actualizadas dinámicamente
- Consolidación de datos de múltiples fuentes
- Timestamp de actualización para tracking
- Estructura JSON optimizada para frontend

### **Gestión Completa de Usuarios**
- Listado con filtros avanzados (rol, estado, verificación)
- Detalles completos incluyendo perfiles de negocio
- Operaciones de activación/desactivación
- Eliminación segura (soft delete)
- Cambio dinámico de roles
- Estadísticas detalladas por categorías

### **Moderación de Contenido**
- Listado de publicaciones con filtros múltiples
- Detalles completos con comentarios y reacciones
- Eliminación con registro de razones
- Estadísticas de engagement y visibilidad
- Análisis de contenido multimedia

### **Auditoría y Trazabilidad**
- Historial completo de acciones administrativas
- Filtros por tipo de acción y administrador
- Registro de cambios con metadata
- Trazabilidad completa del sistema

### **Reportes y Análisis**
- Reportes de actividad por períodos flexibles
- Análisis de tendencias y patrones
- Métricas de crecimiento y engagement
- Exportación en múltiples formatos

### **Exportación Avanzada**
- Múltiples tipos de datos (usuarios, posts, moderación)
- Formatos CSV (Excel) y JSON (APIs)
- Filtros aplicables heredados de listados
- Límites de seguridad para prevenir timeouts

---

## 🔍 **FILTROS Y VALIDACIONES DETALLADAS**

### **Filtros de Usuarios**
- **role**: `persona`, `empresa`, `parque_industrial`, `super_admin`
- **status**: `active`, `inactive`, `deleted`
- **emailVerified**: `true`, `false`
- **search**: 2-100 caracteres (busca en nombre y email)

### **Filtros de Publicaciones**
- **visibility**: `public`, `private`, `connections`
- **hasMedia**: `true`, `false`
- **authorRole**: `persona`, `empresa`, `parque_industrial`
- **search**: 2-100 caracteres (busca en contenido)

### **Filtros de Moderación**
- **targetType**: `user`, `post`, `comment`
- **action**: `delete`, `suspend`, `activate`, `role_change`
- **adminId**: UUID del administrador

### **Períodos de Reportes**
- **1d**: Último día (24 horas)
- **7d**: Última semana (7 días)
- **30d**: Último mes (30 días)
- **90d**: Últimos 3 meses (90 días)

### **Tipos de Exportación**
- **users**: Datos completos de usuarios con filtros
- **posts**: Publicaciones con estadísticas de engagement
- **moderation**: Historial completo de acciones administrativas

### **Formatos de Exportación**
- **csv**: Archivo CSV para descarga directa (Excel compatible)
- **json**: Respuesta JSON estructurada para APIs

---

## ⚙️ **CONFIGURACIONES Y LÍMITES**

### **Paginación**
- **Página mínima**: 1
- **Límite mínimo**: 1 elemento por página
- **Límite máximo**: 100 elementos por página
- **Default**: 10 elementos por página

### **Búsquedas**
- **Longitud mínima**: 2 caracteres
- **Longitud máxima**: 100 caracteres
- **Campos buscables usuarios**: firstName, lastName, email
- **Campos buscables posts**: content (texto del post)

### **Exportación**
- **Límite de registros**: 10,000 por exportación
- **Timeout**: 30 segundos máximo
- **Formatos soportados**: CSV, JSON
- **Encoding**: UTF-8 para caracteres especiales

### **Validaciones de Entrada**
- **UUIDs**: Formato RFC 4122 válido
- **Roles**: Lista cerrada de roles válidos
- **Estados**: Lista cerrada de estados válidos
- **Razones de moderación**: 5-200 caracteres (opcional)

---

## 🛠️ **MIDDLEWARE Y SEGURIDAD**

### **Autenticación Obligatoria**
```javascript
// Todos los endpoints requieren:
authenticateToken()     // JWT válido
requireRole(['super_admin'])  // Rol super_admin exclusivo
```

### **Validaciones por Endpoint**
- **Paginación**: `validatePagination` en listados
- **UUIDs**: `validateAdminUUIDParam` en parámetros
- **Filtros**: Validadores específicos por tipo
- **Datos**: Validación de formato y rangos

### **Auditoría Automática**
- **Registro de acciones**: Todas las operaciones se auditan
- **Metadata**: Información adicional de cambios
- **Trazabilidad**: Administrador responsable de cada acción
- **Timestamps**: Fecha y hora exacta de operaciones

---

## 📋 **CASOS DE USO PRINCIPALES**

### **Gestión Diaria**
1. **Revisar dashboard** - Métricas generales del sistema
2. **Moderar contenido** - Revisar publicaciones reportadas
3. **Gestionar usuarios** - Activar/desactivar cuentas problemáticas
4. **Revisar actividad** - Analizar tendencias y patrones

### **Análisis Periódico**
1. **Reportes semanales** - Actividad de los últimos 7 días
2. **Reportes mensuales** - Crecimiento y engagement
3. **Exportación de datos** - Análisis externos en Excel
4. **Auditoría de moderación** - Revisión de acciones tomadas

### **Operaciones Especiales**
1. **Cambio de roles** - Promoción de usuarios a empresas
2. **Eliminación masiva** - Contenido inapropiado
3. **Análisis de tendencias** - Identificar patrones de uso
4. **Backup de datos** - Exportación completa del sistema

---

## 🚨 **MANEJO DE ERRORES ESPECÍFICOS**

### **Errores de Validación (422)**
```json
{
    "error": "Validation Error",
    "message": "Invalid input data",
    "details": [
        "Search term must be between 2 and 100 characters",
        "Invalid role filter"
    ]
}
```

### **Errores de Autorización (403)**
```json
{
    "error": "Forbidden",
    "message": "Insufficient permissions"
}
```

### **Errores de Recursos (404)**
```json
{
    "error": "Not Found",
    "message": "User not found"
}
```

### **Errores de Estado (400)**
```json
{
    "error": "Bad Request",
    "message": "User already deleted"
}
```

---

## 🎉 **ESTADO: SISTEMA COMPLETO Y PRODUCCIÓN READY**

El sistema de **Super Admin** está **100% COMPLETADO** con:

- **14 endpoints funcionales** cubriendo todas las necesidades administrativas
- **Seguridad robusta** con autenticación y autorización completas
- **Arquitectura escalable** siguiendo patrones establecidos hive
- **Validaciones completas** para entrada de datos segura
- **Auditoría total** de acciones administrativas
- **Exportación flexible** para análisis externos
- **Dashboard inteligente** para monitoreo en tiempo real
- **Documentación exhaustiva** para desarrollo y mantenimiento

### **🚀 LISTO PARA DEPLOY Y USO EN PRODUCCIÓN**