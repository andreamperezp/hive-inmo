# 📝 APIA Social - Flujos de Usuario: Posts

## 📋 Índice de Flujos

1. [Creación de Posts](#1-creación-de-posts)
2. [Visualización del Feed](#2-visualización-del-feed)
3. [Interacciones con Posts](#3-interacciones-con-posts)
4. [Gestión de Posts Propios](#4-gestión-de-posts-propios)
5. [Compartir Posts](#5-compartir-posts)
6. [Moderación de Contenido](#6-moderación-de-contenido)

---

## 1. ✍️ Creación de Posts

### **Flujo Principal: Publicar Nuevo Contenido**

```
Usuario → POST /api/v1/posts
```

**Pasos del flujo:**
1. **Usuario accede** al editor de posts
2. **Usuario selecciona** tipo de contenido:
   - Solo texto
   - Texto + imagen
   - Solo imagen
3. **Usuario escribe** contenido (opcional si hay imagen)
4. **Usuario sube** imagen (opcional):
   - Validación de formato (jpg, png, gif)
   - Compresión automática
   - Subida a S3
5. **Usuario selecciona** visibilidad:
   - Público (feed general)
   - Privado (solo contactos)
   - Conexiones (red extendida)
6. **Usuario selecciona** comunidad (opcional):
   - Publicar en comunidad específica
   - Mantener como post personal
7. **Sistema valida** contenido:
   - Al menos texto o imagen
   - Límites de caracteres
   - Formato de imagen válido
   - Permisos de comunidad (si aplica)
8. **Sistema crea** post en BD con communityId
9. **Sistema retorna** post creado con datos completos

**Validaciones aplicadas:**
- Contenido no puede estar vacío si no hay imagen
- Imagen máximo 5MB
- Texto máximo 2000 caracteres
- Usuario debe estar verificado

**Estados de respuesta:**
- ✅ **201 Created**: Post creado exitosamente
- ❌ **400 Bad Request**: Datos inválidos
- ❌ **413 Payload Too Large**: Imagen muy grande

---

## 2. 📱 Visualización del Feed

### **Flujo Principal: Consumir Contenido**

```
Usuario → GET /api/v1/feed
```

**Pasos del flujo:**
1. **Usuario accede** al feed principal
2. **Sistema determina** contenido relevante:
   - Posts de contactos confirmados
   - Posts públicos recientes
   - Posts de comunidades del usuario
3. **Sistema aplica** algoritmo de ordenamiento:
   - Cronológico con boost por interacciones
   - Prioridad a contactos directos
   - Diversidad de tipos de contenido
4. **Sistema pagina** resultados (10 posts por página)
5. **Sistema incluye** datos completos:
   - Información del autor
   - Contadores de interacciones
   - Estado de interacción del usuario actual
6. **Usuario puede** cargar más contenido (scroll infinito)

**Datos incluidos por post:**
- Contenido y metadatos
- Autor (nombre, avatar, rol)
- Contadores (likes, comentarios, shares)
- Estado de interacción del usuario
- Fecha de publicación

### **Flujo Alternativo: Feed de Usuario Específico**

```
Usuario → GET /api/v1/users/:userId/posts
```

**Pasos del flujo:**
1. **Usuario visita** perfil de otro usuario
2. **Sistema verifica** permisos de visualización
3. **Sistema retorna** posts públicos del usuario
4. **Sistema aplica** paginación estándar

---

## 3. 💝 Interacciones con Posts

### **Flujo A: Dar Like/Unlike**

```
Usuario → POST /api/v1/posts/:id/reactions
Usuario → DELETE /api/v1/posts/:id/reactions
```

**Pasos del flujo:**
1. **Usuario hace clic** en botón de like
2. **Sistema verifica** si ya existe reacción
3. **Si no existe reacción:**
   - Crea nueva reacción
   - Incrementa contador
   - Actualiza UI a "liked"
4. **Si existe reacción:**
   - Elimina reacción existente
   - Decrementa contador
   - Actualiza UI a "not liked"
5. **Sistema retorna** estado actualizado

### **Flujo B: Comentar Post**

```
Usuario → POST /api/v1/posts/:id/comments
```

**Pasos del flujo:**
1. **Usuario escribe** comentario en post
2. **Usuario envía** comentario
3. **Sistema valida** contenido:
   - No vacío
   - Máximo 500 caracteres
4. **Sistema crea** comentario en BD
5. **Sistema incrementa** contador de comentarios
6. **Sistema retorna** comentario con datos del autor
7. **UI actualiza** lista de comentarios

### **Flujo C: Responder Comentario**

```
Usuario → POST /api/v1/comments/:id/replies
```

**Pasos del flujo:**
1. **Usuario selecciona** "Responder" en comentario
2. **Usuario escribe** respuesta
3. **Sistema crea** reply vinculada al comentario
4. **Sistema notifica** al autor del comentario original
5. **UI muestra** respuesta anidada

---

## 4. 🛠️ Gestión de Posts Propios

### **Flujo A: Editar Post**

```
Usuario → PATCH /api/v1/posts/:id
```

**Pasos del flujo:**
1. **Usuario selecciona** "Editar" en su post
2. **Sistema verifica** permisos de edición
3. **Usuario modifica** contenido:
   - Texto editable
   - Imagen se puede cambiar/remover
   - Visibilidad modificable
   - Comunidad modificable
4. **Sistema valida** nuevo contenido
5. **Sistema actualiza** post en BD
6. **Sistema marca** post como editado
7. **Sistema retorna** post actualizado

### **Flujo B: Eliminar Post**

```
Usuario → DELETE /api/v1/posts/:id
```

**Pasos del flujo:**
1. **Usuario selecciona** "Eliminar" en su post
2. **Sistema solicita** confirmación
3. **Usuario confirma** eliminación
4. **Sistema verifica** permisos
5. **Sistema realiza** soft delete:
   - Marca post como eliminado
   - Mantiene datos para auditoría
   - Elimina de feeds públicos
6. **Sistema elimina** imagen de S3 (si existe)
7. **UI remueve** post de la vista

**Restricciones:**
- Solo el autor puede editar/eliminar
- Posts con muchas interacciones requieren confirmación adicional
- Eliminación es irreversible para el usuario

---

## 5. 🔄 Compartir Posts

### **Flujo Principal: Reshare de Contenido**

```
Usuario → POST /api/v1/posts/:id/shares
```

**Pasos del flujo:**
1. **Usuario selecciona** "Compartir" en post
2. **Usuario puede agregar** comentario personal (opcional)
3. **Sistema valida** permisos:
   - Post debe ser público o accesible
   - Usuario no puede compartir sus propios posts
4. **Sistema crea** registro de share
5. **Sistema incrementa** contador de shares
6. **Sistema crea** nuevo post tipo "share":
   - Referencia al post original
   - Comentario del usuario (si existe)
   - Metadatos de share
7. **Post compartido** aparece en feed del usuario

**Datos del share:**
- Post original completo
- Comentario del usuario que comparte
- Fecha de share
- Cadena de shares (si es reshare de reshare)

### **Flujo de Visualización de Shares**

```
Usuario → GET /api/v1/posts/:id/shares
```

**Ver quién compartió un post:**
1. **Usuario selecciona** contador de shares
2. **Sistema retorna** lista de usuarios que compartieron
3. **UI muestra** lista con avatares y nombres

---

## 6. 🛡️ Moderación de Contenido

### **Flujo A: Reportar Post**

```
Usuario → POST /api/v1/posts/:id/reports
```

**Pasos del flujo:**
1. **Usuario selecciona** "Reportar" en post
2. **Usuario selecciona** motivo del reporte:
   - Contenido inapropiado
   - Spam
   - Información falsa
   - Violación de derechos
3. **Usuario agrega** descripción adicional (opcional)
4. **Sistema crea** reporte en BD
5. **Sistema notifica** a moderadores
6. **Sistema retorna** confirmación al usuario

### **Flujo B: Moderación Administrativa**

```
Admin → GET /api/v1/admin/posts/reported
Admin → PATCH /api/v1/admin/posts/:id/moderate
```

**Pasos del flujo:**
1. **Moderador revisa** posts reportados
2. **Moderador evalúa** contenido
3. **Moderador toma acción:**
   - Aprobar (mantener post)
   - Eliminar post
   - Suspender usuario
   - Marcar como spam
4. **Sistema ejecuta** acción seleccionada
5. **Sistema notifica** al usuario afectado

---

## 🔄 Estados del Post

### **Ciclo de Vida del Post**

```
[Borrador] 
    ↓ (Publicar)
[Publicado]
    ↓ (Editar)          ↓ (Eliminar)        ↓ (Reportar)
[Editado]              [Eliminado]         [Bajo revisión]
                                               ↓ (Moderar)
                                          [Aprobado/Eliminado]
```

### **Estados de Visibilidad**

- **Público**: Visible en feed general
- **Privado**: Solo visible para contactos confirmados
- **Conexiones**: Visible para red extendida
- **Comunidad**: Asociado a comunidad específica (combinable con visibilidad)
- **Eliminado**: No visible para usuarios
- **Moderado**: Oculto temporalmente

---

## 📊 Métricas de Posts

### **KPIs del Sistema**
- Posts creados por día/semana
- Tasa de interacción por post
- Distribución de tipos de contenido
- Tiempo promedio de engagement
- Posts más compartidos/comentados

### **Analíticas por Usuario**
- Alcance promedio de posts
- Mejor horario de publicación
- Tipo de contenido más exitoso
- Crecimiento de seguidores

### **Métricas de Moderación**
- Posts reportados vs total
- Tiempo de respuesta de moderación
- Tasa de falsos positivos
- Usuarios suspendidos por contenido

---

## 🎯 Optimizaciones de Rendimiento

### **Caching Estratégico**
- Cache de feeds por usuario
- Cache de contadores de interacciones
- CDN para imágenes
- Precarga de contenido popular

### **Algoritmo de Feed**
- Scoring basado en interacciones
- Diversidad de contenido
- Freshness vs relevancia
- Personalización por comportamiento

### **Escalabilidad**
- Paginación eficiente
- Lazy loading de imágenes
- Compresión de respuestas
- Índices optimizados en BD