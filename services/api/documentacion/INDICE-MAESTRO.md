# 📚 Índice Maestro de Documentación - APIA Backend

## 🎯 Guía de Navegación

Este documento es el índice maestro de toda la documentación del backend APIA. Usa esta guía para encontrar rápidamente la información que necesitas.

---

## 📁 Estructura de Documentación

```
documentacion/
├── README.md                           # Este archivo - Índice principal
├── INDICE-MAESTRO.md                   # Índice detallado (este documento)
├── ESTADO-ACTUAL-BACKEND.md            # Estado completo del backend (NUEVO)
├── RESUMEN-EJECUTIVO.md                # Resumen ejecutivo actualizado
├── CHANGELOG_041225.md                 # Historial de cambios antiguo
├── APIA-PERMISOS-DOCUMENTO.txt         # Matriz de permisos por rol
├── HISTORIAL-MEMBRESIAS-COMUNIDADES.md # Tracking de membresías
├── SISTEMA-PAGOS-COMPLETO.md           # Arquitectura de pagos
├── SOLUCION-SINCRONIZACION-MP.md       # Sincronización con MercadoPago
├── SUBSCRIPTION-SYNC-ENDPOINTS.md      # Endpoints de sincronización
│
├── flujos/                             # Flujos de usuario y procesos
│   ├── README.md
│   ├── autenticacion.md
│   ├── perfiles.md
│   ├── posts.md
│   ├── comentarios.md
│   ├── COMENTARIOS-SHARES-FLUJO-REAL.md
│   ├── contactos.md
│   └── comunidades.md
│
├── sistema/                            # Documentación técnica de sistemas
│   ├── ARCHITECTURE.md
│   ├── database-er-diagram.md
│   ├── ENDPOINTS.md
│   ├── AUTENTICACION-SISTEMA-COMPLETO.md
│   ├── TOKENS-SISTEMA-COMPLETO.md
│   ├── ROLES-SISTEMA-COMPLETO.md
│   ├── PERFILES-SISTEMA-COMPLETO.md
│   ├── FLUJOS-USUARIOS-SISTEMA-COMPLETO.md
│   ├── POSTS-SISTEMA-COMPLETO.md
│   ├── REACCIONES-SISTEMA-COMPLETO.md
│   ├── CONTACTOS-SISTEMA-COMPLETO.md
│   ├── COMUNIDADES-SISTEMA-COMPLETO.md
│   ├── CONSULTANCY-SISTEMA-COMPLETO.md
│   ├── PLANES-USUARIO-SISTEMA-COMPLETO.md
│   ├── PLANES-CONTROL-ACCESO.md
│   ├── PAGOS-ADS-SISTEMA-COMPLETO.md
│   ├── PAGOS-ENDPOINTS.md
│   ├── SUSCRIPCIONES-ENDPOINTS.md
│   ├── INTEGRACION-ADS-PAGOS.md
│   ├── WEBHOOKS-SISTEMA-COMPLETO.md
│   ├── SUPER-ADMIN-SISTEMA-COMPLETO.md
│   ├── ADMIN-SISTEMA-COMPLETO.md
│   ├── EMAILS-SISTEMA-COMPLETO.md
│   ├── SEEDERS-SISTEMA-COMPLETO.md
│   ├── DEBUG-SISTEMA-COMPLETO.md
│   └── METRICAS-SISTEMA-COMPLETO.md
│
└── mercadopago/                        # Integración MercadoPago
    ├── MERCADOPAGO-ENDPOINTS.md
    └── MERCADOPAGO-IMPLEMENTACION-COMPLETA.md
```

---

## 🔍 Búsqueda Rápida por Tema

### 📊 Estado del Sistema
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Estado Actual Backend | Estado completo del sistema | `ESTADO-ACTUAL-BACKEND.md` |
| Resumen Ejecutivo | Resumen de funcionalidades | `RESUMEN-EJECUTIVO.md` |
| Guía Rápida | Inicio rápido | `GUIA-RAPIDA.md` |

### 🔐 Autenticación y Seguridad
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Autenticación | JWT, OAuth, Tokens, Refresh | `sistema/AUTENTICACION-SISTEMA-COMPLETO.md` |
| Sistema de Tokens | Refresh tokens, rotación, JTI | `sistema/TOKENS-SISTEMA-COMPLETO.md` |
| Flujo de Autenticación | Login, registro, verificación | `flujos/autenticacion.md` |
| Sistema de Roles | Permisos por rol | `sistema/ROLES-SISTEMA-COMPLETO.md` |
| Matriz de Permisos | Permisos detallados | `APIA-PERMISOS-DOCUMENTO.txt` |

### 👥 Usuarios y Perfiles
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Perfiles | Perfiles diferenciados | `sistema/PERFILES-SISTEMA-COMPLETO.md` |
| Flujo de Perfiles | Gestión de perfiles | `flujos/perfiles.md` |
| Flujos de Usuarios | Ciclo de vida completo | `sistema/FLUJOS-USUARIOS-SISTEMA-COMPLETO.md` |

### 💬 Sistema Social
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Posts | Posts completo | `sistema/POSTS-SISTEMA-COMPLETO.md` |
| Flujo de Posts | Creación y gestión | `flujos/posts.md` |
| Sistema de Reacciones | Reacciones emocionales | `sistema/REACCIONES-SISTEMA-COMPLETO.md` |
| Flujo de Comentarios | Comentarios y replies | `flujos/comentarios.md` |
| Comentarios y Shares | Flujo real implementado | `flujos/COMENTARIOS-SHARES-FLUJO-REAL.md` |

### 🤝 Red de Contactos
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Contactos | Red empresarial | `sistema/CONTACTOS-SISTEMA-COMPLETO.md` |
| Flujo de Contactos | Solicitudes y conexiones | `flujos/contactos.md` |

### 🏢 Comunidades
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Comunidades | Comunidades completo | `sistema/COMUNIDADES-SISTEMA-COMPLETO.md` |
| Flujo de Comunidades | Gestión de comunidades | `flujos/comunidades.md` |
| Historial de Membresías | Tracking de membresías | `HISTORIAL-MEMBRESIAS-COMUNIDADES.md` |

### 💼 Consultorías
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Consultorías | Plataforma B2B | `sistema/CONSULTANCY-SISTEMA-COMPLETO.md` |

### 💰 Pagos y Suscripciones
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Pagos Completo | Arquitectura de pagos | `SISTEMA-PAGOS-COMPLETO.md` |
| Pagos de Anuncios | Integración con ADS | `sistema/PAGOS-ADS-SISTEMA-COMPLETO.md` |
| Endpoints de Pagos | API de pagos | `sistema/PAGOS-ENDPOINTS.md` |
| Endpoints de Suscripciones | API de suscripciones | `sistema/SUSCRIPCIONES-ENDPOINTS.md` |
| MercadoPago Endpoints | Integración MP | `mercadopago/MERCADOPAGO-ENDPOINTS.md` |
| MercadoPago Implementación | Detalles técnicos | `mercadopago/MERCADOPAGO-IMPLEMENTACION-COMPLETA.md` |
| Sistema de Webhooks | Procesamiento automático | `sistema/WEBHOOKS-SISTEMA-COMPLETO.md` |
| Integración ADS-Pagos | Backend ↔ ADS | `sistema/INTEGRACION-ADS-PAGOS.md` |

### 📊 Planes y Control de Acceso
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Planes de Usuario | Sistema de planes | `sistema/PLANES-USUARIO-SISTEMA-COMPLETO.md` |
| Control de Acceso | Restricciones por plan | `sistema/PLANES-CONTROL-ACCESO.md` |

### 🔧 Administración
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema Super Admin | Panel administrativo | `sistema/SUPER-ADMIN-SISTEMA-COMPLETO.md` |
| Sistema Admin | Gestión completa | `sistema/ADMIN-SISTEMA-COMPLETO.md` |

### 📧 Notificaciones
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Emails | Notificaciones por email | `sistema/EMAILS-SISTEMA-COMPLETO.md` |

### 🛠️ Desarrollo
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Sistema de Seeders | Datos de demostración | `sistema/SEEDERS-SISTEMA-COMPLETO.md` |
| Sistema de Debug | Herramientas de debugging | `sistema/DEBUG-SISTEMA-COMPLETO.md` |
| Sistema de Métricas | Performance y analytics | `sistema/METRICAS-SISTEMA-COMPLETO.md` |

### 🏗️ Arquitectura
| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Architecture | Arquitectura del sistema | `sistema/ARCHITECTURE.md` |
| Database ER Diagram | Esquema de base de datos | `sistema/database-er-diagram.md` |
| Endpoints Completos | Listado completo de API | `sistema/ENDPOINTS.md` |

---

## 🎯 Guías por Rol

### Para Desarrolladores Backend
1. **Empezar aquí**: `README.md`
2. **Arquitectura**: `sistema/ARCHITECTURE.md`
3. **Base de datos**: `sistema/database-er-diagram.md`
4. **Endpoints**: `sistema/ENDPOINTS.md`
5. **Seeders**: `sistema/SEEDERS-SISTEMA-COMPLETO.md`
6. **Testing**: `../.amazonq/rules/backend/testing.md`

### Para Desarrolladores Frontend
1. **Endpoints**: `sistema/ENDPOINTS.md`
2. **Autenticación**: `sistema/AUTENTICACION-SISTEMA-COMPLETO.md`
3. **Flujos de usuario**: `flujos/`
4. **Pagos**: `SISTEMA-PAGOS-COMPLETO.md`
5. **Permisos**: `APIA-PERMISOS-DOCUMENTO.txt`

### Para Product Managers
1. **README**: `README.md`
2. **Flujos**: `flujos/`
3. **Planes**: `sistema/PLANES-USUARIO-SISTEMA-COMPLETO.md`
4. **Comunidades**: `sistema/COMUNIDADES-SISTEMA-COMPLETO.md`
5. **Consultorías**: `sistema/CONSULTANCY-SISTEMA-COMPLETO.md`

### Para DevOps
1. **Architecture**: `sistema/ARCHITECTURE.md`
2. **Database**: `sistema/database-er-diagram.md`
3. **Webhooks**: `sistema/WEBHOOKS-SISTEMA-COMPLETO.md`
4. **Debug**: `sistema/DEBUG-SISTEMA-COMPLETO.md`
5. **Métricas**: `sistema/METRICAS-SISTEMA-COMPLETO.md`

---

## 📊 Documentos por Estado

### ✅ Completos y Actualizados (Enero 2026)
- Estado Actual del Backend (NUEVO)
- Resumen Ejecutivo
- Sistema de Autenticación
- Sistema de Tokens
- Sistema de Roles
- Sistema de Perfiles
- Sistema de Posts
- Sistema de Reacciones
- Sistema de Contactos
- Sistema de Comunidades
- Sistema de Consultorías
- Sistema de Planes
- Sistema de Pagos
- Sistema de Webhooks
- Sistema Super Admin
- Sistema de Emails
- Sistema de Seeders
- Sistema de Debug
- Sistema de Métricas

### 🔄 En Actualización
- Ninguno (todos actualizados)

### 📝 Pendientes de Crear
- Testing Documentation (en reglas de backend)
- Performance Optimization Guide
- Security Best Practices
- Deployment Guide

---

## 🔗 Enlaces Externos Importantes

### Reglas de Backend (`.amazonq/rules/backend/`)
- `architecture.md` - Patrones arquitectónicos
- `api-design.md` - Diseño de API
- `authentication.md` - Autenticación
- `database.md` - Base de datos
- `validation.md` - Validaciones
- `file-upload.md` - Upload de archivos
- `seeders.md` - Seeders seguros
- `response-formatters.md` - Formatters
- `refactoring.md` - Refactoring
- `timestamps.md` - Timestamps
- `changelog.md` - Changelog
- `payments.md` - Sistema de pagos

### Postman Collections
- `1. APIA Social Backend.postman_collection.json`
- `2. APIA Social Backend (Super Admin).postman_collection.json`

### Changelog
- `../CHANGELOG.md` - Historial de cambios completo

---

## 🔍 Cómo Usar Este Índice

### Buscar por Funcionalidad
1. Identifica la categoría (Autenticación, Pagos, etc.)
2. Busca en la tabla correspondiente
3. Navega al documento específico

### Buscar por Rol
1. Encuentra tu rol en "Guías por Rol"
2. Sigue la secuencia recomendada
3. Profundiza según necesites

### Buscar por Documento
1. Usa la estructura de carpetas
2. Navega a la ubicación específica
3. Lee el documento completo

---

## 📝 Convenciones de Documentación

### Formato de Documentos
- **Títulos**: Usar H1 para título principal
- **Secciones**: Usar H2 para secciones principales
- **Subsecciones**: Usar H3 para subsecciones
- **Código**: Usar bloques de código con sintaxis
- **Ejemplos**: Incluir ejemplos prácticos
- **Tablas**: Para comparaciones y listas

### Nomenclatura
- **Sistema**: Documentación técnica completa
- **Flujo**: Proceso de usuario o negocio
- **Endpoints**: Documentación de API
- **Implementación**: Detalles técnicos

### Emojis Estándar
- 🔐 Autenticación/Seguridad
- 👥 Usuarios/Perfiles
- 💬 Sistema Social
- 🤝 Contactos
- 🏢 Comunidades
- 💼 Consultorías
- 💰 Pagos
- 📊 Planes
- 🔧 Administración
- 📧 Notificaciones
- 🛠️ Desarrollo
- 🏗️ Arquitectura
- ✅ Completo
- 🚧 En desarrollo
- 📝 Pendiente

---

*Índice actualizado: Enero 2026*  
*Versión: 2.0.0*  
*Mantenedor: Equipo Backend APIA*
