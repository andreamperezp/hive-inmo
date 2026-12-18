# 🏘️ APIA Social - Flujos de Usuario: Comunidades

## 📋 Índice de Flujos

1. [Descubrimiento de Comunidades](#1-descubrimiento-de-comunidades)
2. [Creación de Comunidades](#2-creación-de-comunidades)
3. [Solicitudes de Membresía](#3-solicitudes-de-membresía)
4. [Gestión de Miembros](#4-gestión-de-miembros)
5. [Administración de Comunidades](#5-administración-de-comunidades)
6. [Contenido en Comunidades](#6-contenido-en-comunidades)

---

## 1. 🔍 Descubrimiento de Comunidades

### **Flujo Principal: Explorar Comunidades**

```
Usuario → GET /api/v1/communities
```

**Pasos del flujo:**
1. **Usuario accede** a "Explorar comunidades"
2. **Sistema retorna** comunidades públicas:
   - Ordenadas por popularidad/actividad
   - Filtros por categoría/tema
   - Información básica de cada comunidad
3. **Usuario puede** aplicar filtros:
   - Por categoría (tecnología, negocios, etc.)
   - Por tamaño (número de miembros)
   - Por actividad reciente
4. **Sistema aplica** paginación (20 por página)
5. **Usuario puede** ver detalles de comunidad específica

**Datos mostrados por comunidad:**
- Nombre y descripción
- Avatar/imagen de portada
- Número de miembros
- Actividad reciente
- Categoría/tags
- Estado de membresía del usuario

### **Flujo de Búsqueda de Comunidades**

```
Usuario → GET /api/v1/communities/search?q=término
```

**Pasos del flujo:**
1. **Usuario ingresa** término de búsqueda
2. **Sistema busca** en:
   - Nombre de la comunidad
   - Descripción
   - Tags/categorías
3. **Sistema retorna** resultados relevantes
4. **UI muestra** coincidencias destacadas

---

## 2. 🏗️ Creación de Comunidades

### **Flujo Principal: Crear Nueva Comunidad**

```
Usuario → POST /api/v1/communities
```

**Pasos del flujo:**
1. **Usuario selecciona** "Crear comunidad"
2. **Sistema verifica** permisos:
   - Usuario verificado
   - Límite de comunidades por usuario (máx 3)
3. **Usuario completa** formulario:
   - Nombre único (3-50 caracteres)
   - Descripción (máx 500 caracteres)
   - Categoría/tema principal
   - Tipo de privacidad (pública/privada)
   - Reglas de la comunidad (opcional)
4. **Sistema valida** datos:
   - Nombre no duplicado
   - Descripción apropiada
   - Categoría válida
5. **Sistema crea** comunidad en BD
6. **Sistema asigna** al usuario como administrador
7. **Sistema retorna** comunidad creada
8. **UI redirige** a página de la nueva comunidad

**Validaciones aplicadas:**
- Nombre único en el sistema
- Descripción no vacía
- Usuario puede crear máximo 3 comunidades
- Contenido apropiado (filtro de palabras)

### **Flujo de Configuración Inicial**

**Después de crear la comunidad:**
1. **Usuario configura** imagen de portada
2. **Usuario define** reglas específicas
3. **Usuario invita** primeros miembros
4. **Usuario crea** primer post de bienvenida

---

## 3. 📨 Solicitudes de Membresía

### **Flujo A: Unirse a Comunidad Pública**

```
Usuario → POST /api/v1/communities/:id/join
```

**Pasos del flujo:**
1. **Usuario visita** página de comunidad pública
2. **Usuario hace clic** en "Unirse"
3. **Sistema verifica** elegibilidad:
   - Usuario no es miembro actual
   - No está bloqueado de la comunidad
   - Comunidad acepta nuevos miembros
4. **Sistema agrega** usuario como miembro inmediatamente
5. **Sistema notifica** a administradores
6. **UI actualiza** estado a "Miembro"
7. **Usuario recibe** acceso al contenido de la comunidad

### **Flujo B: Solicitar Unirse a Comunidad Privada**

```
Usuario → POST /api/v1/communities/:id/requests
```

**Pasos del flujo:**
1. **Usuario visita** comunidad privada
2. **Usuario hace clic** en "Solicitar unirse"
3. **Usuario escribe** mensaje de solicitud (opcional)
4. **Sistema crea** solicitud pendiente
5. **Sistema notifica** a administradores
6. **UI muestra** estado "Solicitud enviada"
7. **Administradores revisan** y aprueban/rechazan

### **Flujo C: Gestión de Solicitudes (Admin)**

```
Admin → GET /api/v1/communities/:id/requests
Admin → PATCH /api/v1/communities/:id/requests/:requestId
```

**Pasos del flujo:**
1. **Administrador accede** a panel de solicitudes
2. **Sistema muestra** solicitudes pendientes:
   - Datos del solicitante
   - Mensaje de solicitud
   - Fecha de solicitud
3. **Administrador revisa** cada solicitud
4. **Administrador toma decisión:**
   - Aprobar: usuario se convierte en miembro
   - Rechazar: solicitud se marca como rechazada
5. **Sistema notifica** al solicitante del resultado

---

## 4. 👥 Gestión de Miembros

### **Flujo A: Ver Miembros de la Comunidad**

```
Usuario → GET /api/v1/communities/:id/members
```

**Pasos del flujo:**
1. **Usuario accede** a lista de miembros
2. **Sistema verifica** permisos de visualización
3. **Sistema retorna** miembros con:
   - Información básica del perfil
   - Rol en la comunidad
   - Fecha de unión
   - Nivel de actividad
4. **UI muestra** lista paginada con filtros

### **Flujo B: Abandonar Comunidad**

```
Usuario → DELETE /api/v1/communities/:id/members/me
```

**Pasos del flujo:**
1. **Usuario selecciona** "Abandonar comunidad"
2. **Sistema solicita** confirmación
3. **Usuario confirma** salida
4. **Sistema remueve** membresía del usuario
5. **Sistema notifica** a administradores (opcional)
6. **UI redirige** a explorar comunidades

### **Flujo C: Expulsar Miembro (Admin)**

```
Admin → DELETE /api/v1/communities/:id/members/:userId
```

**Pasos del flujo:**
1. **Administrador selecciona** "Expulsar" en miembro
2. **Sistema solicita** motivo de expulsión
3. **Administrador confirma** acción
4. **Sistema remueve** membresía
5. **Sistema puede** bloquear reingreso (opcional)
6. **Sistema notifica** al usuario expulsado

---

## 5. ⚙️ Administración de Comunidades

### **Flujo A: Editar Información de la Comunidad**

```
Admin → PUT /api/v1/communities/:id
```

**Pasos del flujo:**
1. **Administrador accede** a configuración
2. **Sistema carga** datos actuales de la comunidad
3. **Administrador modifica** campos editables:
   - Descripción
   - Reglas
   - Configuración de privacidad
   - Imagen de portada
4. **Sistema valida** cambios
5. **Sistema actualiza** comunidad en BD
6. **Sistema notifica** cambios a miembros (si es relevante)

### **Flujo B: Gestión de Roles y Permisos**

```
Admin → PATCH /api/v1/communities/:id/members/:userId/role
```

**Roles disponibles:**
- **Miembro**: Acceso básico, puede publicar y comentar
- **Moderador**: + puede moderar contenido y gestionar miembros
- **Administrador**: + puede editar comunidad y gestionar roles

**Pasos del flujo:**
1. **Administrador selecciona** miembro
2. **Administrador asigna** nuevo rol
3. **Sistema valida** permisos del administrador
4. **Sistema actualiza** rol del miembro
5. **Sistema notifica** al miembro del cambio

### **Flujo C: Eliminar Comunidad**

```
Admin → DELETE /api/v1/communities/:id
```

**Pasos del flujo:**
1. **Administrador selecciona** "Eliminar comunidad"
2. **Sistema solicita** confirmación múltiple
3. **Sistema verifica** que es el creador original
4. **Administrador confirma** con contraseña
5. **Sistema realiza** soft delete:
   - Marca comunidad como eliminada
   - Mantiene datos para auditoría
   - Notifica a todos los miembros
6. **Sistema archiva** todo el contenido

---

## 6. 📝 Contenido en Comunidades

### **Flujo A: Publicar en Comunidad**

```
Usuario → POST /api/v1/posts (con communityId en body)
```

**Pasos del flujo:**
1. **Usuario miembro** accede a la comunidad
2. **Usuario crea** nuevo post y selecciona la comunidad
3. **Sistema valida** permisos de publicación:
   - Usuario es miembro de la comunidad
   - Comunidad permite publicaciones
4. **Sistema aplica** reglas de la comunidad:
   - Filtros de contenido
   - Límites de frecuencia
   - Moderación previa (si está habilitada)
5. **Sistema crea** post con `communityId` vinculado
6. **Post aparece** en feed de la comunidad y personal
7. **Miembros reciben** notificación (según configuración)

### **Flujo A.1: Mover Post a Comunidad**

```
Usuario → PATCH /api/v1/posts/:id (con communityId en body)
```

**Pasos del flujo:**
1. **Usuario** edita su post existente
2. **Usuario selecciona** comunidad de destino
3. **Sistema valida** permisos:
   - Usuario es autor del post
   - Usuario es miembro de la comunidad
4. **Sistema actualiza** post con nuevo `communityId`
5. **Post aparece** en feed de la comunidad
6. **Miembros de la comunidad** pueden ver el post

### **Flujo B: Feed de la Comunidad**

```
Usuario → GET /api/v1/posts?communityId=:id
```

**Pasos del flujo:**
1. **Usuario accede** a página de la comunidad
2. **Sistema verifica** membresía del usuario
3. **Sistema carga** posts con `communityId` específico:
   - Ordenados por relevancia/fecha
   - Solo contenido de miembros
   - Aplicando reglas de moderación
   - Respetando visibilidad del post
4. **UI muestra** feed específico de la comunidad
5. **Posts mantienen** su visibilidad original (público/privado/conexiones)

### **Flujo C: Moderación de Contenido**

```
Moderador → GET /api/v1/communities/:id/moderation
Moderador → PATCH /api/v1/communities/:id/posts/:postId/moderate
```

**Pasos del flujo:**
1. **Moderador revisa** contenido reportado
2. **Sistema muestra** posts/comentarios pendientes
3. **Moderador evalúa** contenido según reglas
4. **Moderador toma acción:**
   - Aprobar contenido
   - Eliminar contenido
   - Advertir al autor
   - Suspender miembro temporalmente
5. **Sistema ejecuta** acción y notifica

---

## 🔄 Estados de la Comunidad

### **Ciclo de Vida de la Comunidad**

```
[Creada] 
    ↓ (Configurar)
[Configurada]
    ↓ (Primeros miembros)
[Activa]
    ↓ (Inactividad)        ↓ (Violaciones)
[Inactiva]               [Suspendida]
    ↓ (Reactivar)           ↓ (Resolver)
[Activa]                 [Activa]
                            ↓ (Eliminar)
                         [Eliminada]
```

### **Estados de Membresía**

- **Solicitante**: Ha enviado solicitud, pendiente de aprobación
- **Miembro**: Acceso completo a la comunidad
- **Moderador**: Permisos adicionales de moderación
- **Administrador**: Control total de la comunidad
- **Expulsado**: Bloqueado de la comunidad
- **Ex-miembro**: Abandonó voluntariamente

---

## 📊 Métricas de Comunidades

### **KPIs del Sistema**
- Número total de comunidades activas
- Promedio de miembros por comunidad
- Tasa de crecimiento de membresías
- Actividad promedio por comunidad
- Retención de miembros

### **Métricas por Comunidad**
- Crecimiento de miembros en el tiempo
- Posts y comentarios por período
- Miembros más activos
- Contenido más popular
- Tasa de moderación

### **Analíticas de Engagement**
- Tiempo promedio en la comunidad
- Interacciones por miembro
- Conversiones de visitante a miembro
- Abandono de comunidades

---

## 🎯 Funcionalidades Avanzadas

### **Gamificación**
- Badges por participación
- Niveles de miembro por actividad
- Reconocimientos especiales
- Leaderboards de contribución

### **Herramientas de Moderación**
- Filtros automáticos de contenido
- Sistema de reportes específico
- Moderación colaborativa
- Historial de acciones de moderación

### **Integración Social**
- Invitaciones por email
- Compartir comunidad en redes sociales
- Eventos y reuniones virtuales
- Integración con calendario

### **Personalización**
- Temas visuales por comunidad
- Widgets personalizables
- Reglas específicas por comunidad
- Configuración de notificaciones granular