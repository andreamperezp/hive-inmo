# hive Seeders - Datos de Demostración

## 📋 **Orden de Ejecución**

Los seeders deben ejecutarse en orden secuencial debido a las dependencias entre tablas:

```bash
npm run db:seed  # Ejecuta todos en orden automáticamente
```

## 🗂️ **Lista de Seeders**

### **1. Base del Sistema**
- `20250128100001-demo-subscription-plans.cjs` - Planes de suscripción
- `20250814100001-demo-roles.cjs` - 4 roles del sistema
- `20250814100002-demo-admin.cjs` - Usuario administrador
- `20250814100002-demo-users.cjs` - 3 usuarios de prueba
- `20250814100003-demo-business-profiles.cjs` - Perfiles de empresa y parque
- `20250128100014-demo-plan-users.cjs` - Usuarios específicos para testing de planes

### **2. Sistema de Comunidades**
- `20250814100004-demo-communities.cjs` - 2 comunidades
- `20250814100005-demo-community-requests.cjs` - Solicitudes de unión

### **3. Sistema de Contactos**
- `20250814100006-demo-contact-requests.cjs` - Solicitudes de contacto
- `20250814100007-demo-contacts.cjs` - Conexiones establecidas

### **4. Contenido Social**
- `20250814100008-demo-posts.cjs` - 6 posts variados
- `20250814100009-demo-comments.cjs` - 6 comentarios
- `20250814100010-demo-replies.cjs` - 5 replies anidados
- `20250814100011-demo-reactions.cjs` - 9 reacciones (posts/comentarios)
- `20250814100012-demo-reply-reactions.cjs` - 6 reacciones en replies
- `20250814100013-demo-shares.cjs` - 5 shares con comentarios

### **5. Consultoría**
- `20250926200003-demo-consultorias.cjs` - Ejemplos de servicios

## 👥 **Usuarios de Prueba**

### **Usuarios Base**
| Email | Rol | Plan | Nombre | ID |
|-------|-----|------|--------|-----|
| `admin@hive.test` | Super Admin | FULL | Admin hive | `550e8400-e29b-41d4-a716-446655440000` |
| `test@persona.com` | Persona | GRATUITO | Persona Test | `550e8400-e29b-41d4-a716-446655440001` |
| `test@empresa.com` | Empresa | BÁSICO | Empresa Test | `550e8400-e29b-41d4-a716-446655440002` |
| `test@parque.com` | Parque Industrial | FULL | Parque Test | `550e8400-e29b-41d4-a716-446655440003` |

### **Usuarios para Testing de Planes**
| Email | Rol | Plan | Propósito | ID |
|-------|-----|------|-----------|-----|
| `gratuito@test.com` | Persona | GRATUITO | Testing restricciones | `550e8400-e29b-41d4-a716-446655440010` |
| `basico@test.com` | Persona | BÁSICO | Testing comunidades | `550e8400-e29b-41d4-a716-446655440011` |
| `full@test.com` | Empresa | FULL | Testing acceso completo | `550e8400-e29b-41d4-a716-446655440012` |

**Contraseña para todos:** `Password123!`

## 🎯 **Testing de Planes**

### **Plan GRATUITO** (`gratuito@test.com`)
- ✅ Puede crear posts y comentarios
- ✅ Puede usar consultoría
- ❌ **NO puede acceder a comunidades**
- ❌ **NO puede ver información personal**
- ❌ Mensajería limitada (cuando se implemente)

### **Plan BÁSICO** (`basico@test.com`)
- ✅ Puede crear posts y comentarios
- ✅ **Puede acceder a comunidades**
- ✅ **Mensajería ilimitada**
- ✅ Puede usar consultoría
- ❌ **NO puede ver información personal**

### **Plan FULL** (`full@test.com`)
- ✅ **Acceso completo a todas las funcionalidades**
- ✅ Puede acceder a comunidades
- ✅ Mensajería ilimitada
- ✅ **Puede ver información personal de otros usuarios**
- ✅ Puede usar consultoría

## 🏢 **Comunidades Creadas**

| Comunidad | Creador | Plan Creador | Miembros |
|-----------|---------|--------------|----------|
| **Innovación Industrial** | Empresa Test (BÁSICO) | BÁSICO | Persona (aceptado) |
| **Parque Tecnológico Rosario** | Parque Test (FULL) | FULL | Admin (aceptado), Empresa (pendiente) |

## 🤝 **Red de Contactos**

### **Conexiones Establecidas (Bidireccionales)**
- **Persona ↔ Empresa** (aceptada hace 6 días)
- **Persona ↔ Parque** (aceptada hace 4 días)

### **Solicitudes Pendientes**
- **Admin → Empresa** (pendiente hace 2 días)
- **Empresa → Parque** (pendiente hace 1 día)

## 💬 **Contenido Social Generado**

### **Posts (6 total)**
| Autor | Plan | Tipo | Ubicación | Contenido |
|-------|------|------|-----------|-----------| 
| Persona | GRATUITO | Público | Feed general | Presentación personal |
| Empresa | BÁSICO | Público + Media | Feed general | Búsqueda de talento |
| Empresa | BÁSICO | Comunidad | Su comunidad | Bienvenida a comunidad |
| Parque | FULL | Comunidad + Media | Su comunidad | Nuevas instalaciones |
| Admin | FULL | Público | Feed general | Bienvenida a hive |
| Persona | GRATUITO | Conexiones | Feed privado | Proyecto de automatización |

## 🔧 **Casos de Uso para Testing**

### **Restricciones de Plan GRATUITO**
```bash
# 1. Login con gratuito@test.com
# 2. Intentar GET /communities (debe fallar con 403)
# 3. Intentar GET /users/:id/profile (debe fallar con 403)
# 4. Crear posts (debe funcionar)
```

### **Funcionalidades Plan BÁSICO**
```bash
# 1. Login con basico@test.com  
# 2. Acceder a GET /communities (debe funcionar)
# 3. Intentar GET /users/:id/profile (debe fallar con 403)
# 4. Crear/unirse a comunidades (debe funcionar)
```

### **Acceso Completo Plan FULL**
```bash
# 1. Login con full@test.com
# 2. Acceder a GET /communities (debe funcionar)
# 3. Acceder a GET /users/:id/profile (debe funcionar)
# 4. Todas las funcionalidades disponibles
```

## 🔄 **Gestión de Planes**

### **Cambiar Plan de Usuario (Solo Admin)**
```bash
# 1. Login como admin@hive.test
# 2. PATCH /plan/update con { "newPlan": "BASICO" }
# 3. Verificar nuevas restricciones/permisos
```

### **Verificar Plan Actual**
```bash
# GET /plan/me - Muestra plan actual y funcionalidades disponibles
```

## 🧹 **Rollback Seguro**

Todos los seeders implementan rollback seguro:

```bash
npm run db:seed:undo  # Elimina SOLO datos de seeders
```

- ✅ Eliminan solo registros específicos por ID
- ✅ No afectan datos reales del sistema
- ✅ Verifican usuarios no-seeder antes de eliminar roles

## 📊 **Estadísticas de Datos**

| Entidad | Cantidad | Descripción |
|---------|----------|-------------|
| Planes | 3 | GRATUITO, BÁSICO, FULL |
| Roles | 4 | persona, empresa, parque_industrial, super_admin |
| Usuarios | 7 | 1 admin + 3 base + 3 testing planes |
| Perfiles Negocio | 3 | 2 empresas + 1 parque |
| Comunidades | 2 | Una por empresa y parque |
| Solicitudes Comunidad | 3 | 2 aceptadas, 1 pendiente |
| Solicitudes Contacto | 4 | 2 aceptadas, 2 pendientes |
| Contactos | 4 | 2 conexiones bidireccionales |
| Posts | 6 | Públicos, privados y de comunidad |
| Comentarios | 6 | Distribuidos en todos los posts |
| Replies | 5 | Conversaciones anidadas |
| Reacciones Posts | 7 | Like y love |
| Reacciones Comentarios | 2 | Like y love |
| Reacciones Replies | 6 | Like y love |
| Shares | 5 | Con y sin comentarios |
| Consultorias | Varios | Ejemplos de servicios |

**Total de registros:** ~70 registros de datos relacionales completos para testing integral del sistema de planes.