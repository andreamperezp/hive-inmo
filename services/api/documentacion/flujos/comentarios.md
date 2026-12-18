# 💬 APIA Social - Flujos de Usuario: Comentarios y Respuestas

## 📋 Índice de Flujos

1. [Comentarios en Posts](#1-comentarios-en-posts)
2. [Respuestas a Comentarios](#2-respuestas-a-comentarios)
3. [Reacciones a Comentarios](#3-reacciones-a-comentarios)
4. [Gestión de Comentarios Propios](#4-gestión-de-comentarios-propios)
5. [Moderación de Comentarios](#5-moderación-de-comentarios)
6. [Notificaciones de Interacciones](#6-notificaciones-de-interacciones)

---

## 1. 💭 Comentarios en Posts

### **Flujo Principal: Comentar un Post**

```
Usuario → POST /api/v1/posts/:postId/comments
```

**Pasos del flujo:**
1. **Usuario visualiza** post en el feed
2. **Usuario hace clic** en "Comentar"
3. **UI expande** caja de comentarios
4. **Usuario escribe** comentario:
   - Texto libre hasta 500 caracteres
   - Posibilidad de mencionar usuarios (@usuario)
   - Emojis y formato básico
5. **Usuario envía** comentario
6. **Sistema valida** contenido:
   - No vacío después de trim
   - Máximo 500 caracteres
   - Usuario autenticado y activo
7. **Sistema crea** comentario en BD
8. **Sistema incrementa** contador de comentarios del post
9. **Sistema notifica** al autor del post
10. **UI actualiza** lista de comentarios en tiempo real

**Validaciones aplicadas:**
- Contenido no vacío
- Máximo 500 caracteres
- Usuario debe estar verificado
- Post debe existir y ser accesible

### **Flujo de Visualización de Comentarios**

```
Usuario → GET /api/v1/posts/:postId/comments
```

**Pasos del flujo:**
1. **Usuario visualiza** post con comentarios
2. **Sistema carga** comentarios paginados:
   - Ordenados por fecha (más recientes primero)
   - 10 comentarios por página
   - Incluye datos del autor
   - Incluye contadores de reacciones
3. **Sistema incluye** respuestas anidadas (máximo 2 niveles)
4. **UI renderiza** comentarios con:
   - Avatar y nombre del autor
   - Contenido del comentario
   - Fecha relativa (hace X minutos)
   - Botones de interacción (like, responder)

---

## 2. 🔄 Respuestas a Comentarios

### **Flujo Principal: Responder un Comentario**

```
Usuario → POST /api/v1/comments/:commentId/replies
```

**Pasos del flujo:**
1. **Usuario selecciona** "Responder" en comentario
2. **UI muestra** caja de respuesta anidada
3. **Usuario escribe** respuesta:
   - Automáticamente menciona al autor del comentario
   - Mismo límite de 500 caracteres
4. **Usuario envía** respuesta
5. **Sistema valida** contenido similar a comentarios
6. **Sistema crea** reply vinculada al comentario padre
7. **Sistema notifica** al autor del comentario original
8. **Sistema incrementa** contador de respuestas
9. **UI muestra** respuesta anidada bajo el comentario

**Estructura de anidamiento:**
```
Post
├── Comentario 1
│   ├── Respuesta 1.1
│   ├── Respuesta 1.2
│   └── Respuesta 1.3
├── Comentario 2
└── Comentario 3
    └── Respuesta 3.1
```

### **Flujo de Carga de Respuestas**

```
Usuario → GET /api/v1/comments/:commentId/replies
```

**Pasos del flujo:**
1. **Usuario hace clic** en "Ver X respuestas"
2. **Sistema carga** respuestas del comentario específico
3. **UI expande** sección de respuestas
4. **Sistema aplica** paginación si hay muchas respuestas

---

## 3. ❤️ Reacciones a Comentarios

### **Flujo Principal: Like/Unlike en Comentarios**

```
Usuario → POST /api/v1/comments/:commentId/reactions
Usuario → DELETE /api/v1/comments/:commentId/reactions
```

**Pasos del flujo:**
1. **Usuario hace clic** en ícono de like del comentario
2. **Sistema verifica** si ya existe reacción del usuario
3. **Si no existe reacción:**
   - Crea nueva reacción tipo "like"
   - Incrementa contador del comentario
   - Actualiza UI a estado "liked"
   - Notifica al autor del comentario
4. **Si existe reacción:**
   - Elimina reacción existente
   - Decrementa contador
   - Actualiza UI a estado "not liked"
5. **Sistema retorna** estado actualizado

**Tipos de reacciones soportadas:**
- `like`: Reacción positiva básica
- Futuro: `love`, `laugh`, `angry`, etc.

### **Flujo de Visualización de Reacciones**

```
Usuario → GET /api/v1/comments/:commentId/reactions
```

**Ver quién reaccionó:**
1. **Usuario hace clic** en contador de likes
2. **Sistema retorna** lista de usuarios que reaccionaron
3. **UI muestra** modal con avatares y nombres

---

## 4. 🛠️ Gestión de Comentarios Propios

### **Flujo A: Editar Comentario**

```
Usuario → PUT /api/v1/comments/:commentId
```

**Pasos del flujo:**
1. **Usuario selecciona** "Editar" en su comentario
2. **Sistema verifica** permisos de edición:
   - Usuario es el autor
   - Comentario no está eliminado
   - Dentro del tiempo límite (24h)
3. **UI convierte** comentario a modo edición
4. **Usuario modifica** contenido
5. **Sistema valida** nuevo contenido
6. **Sistema actualiza** comentario en BD
7. **Sistema marca** comentario como editado
8. **UI muestra** indicador de "editado"

**Restricciones de edición:**
- Solo el autor puede editar
- Máximo 24 horas después de creación
- No se puede editar si tiene muchas respuestas (>5)

### **Flujo B: Eliminar Comentario**

```
Usuario → DELETE /api/v1/comments/:commentId
```

**Pasos del flujo:**
1. **Usuario selecciona** "Eliminar" en su comentario
2. **Sistema solicita** confirmación
3. **Usuario confirma** eliminación
4. **Sistema verifica** permisos
5. **Sistema realiza** soft delete:
   - Marca comentario como eliminado
   - Mantiene estructura para respuestas
   - Oculta contenido del usuario
6. **Sistema decrementa** contador del post
7. **UI muestra** "[Comentario eliminado]"

**Manejo de respuestas:**
- Si comentario tiene respuestas: se mantiene estructura
- Respuestas quedan huérfanas pero visibles
- Contenido se reemplaza por texto genérico

---

## 5. 🛡️ Moderación de Comentarios

### **Flujo A: Reportar Comentario**

```
Usuario → POST /api/v1/comments/:commentId/reports
```

**Pasos del flujo:**
1. **Usuario selecciona** "Reportar" en comentario
2. **UI muestra** formulario de reporte
3. **Usuario selecciona** motivo:
   - Spam o contenido repetitivo
   - Lenguaje ofensivo
   - Acoso o bullying
   - Información falsa
   - Contenido inapropiado
4. **Usuario agrega** descripción adicional (opcional)
5. **Sistema crea** reporte en BD
6. **Sistema notifica** a moderadores
7. **UI muestra** confirmación al usuario

### **Flujo B: Moderación Administrativa**

```
Admin → GET /api/v1/admin/comments/reported
Admin → PATCH /api/v1/admin/comments/:commentId/moderate
```

**Pasos del flujo:**
1. **Moderador revisa** comentarios reportados
2. **Moderador evalúa** contenido y contexto
3. **Moderador toma acción:**
   - Aprobar: mantener comentario
   - Eliminar: soft delete del comentario
   - Advertir: notificar al usuario
   - Suspender: bloquear usuario temporalmente
4. **Sistema ejecuta** acción seleccionada
5. **Sistema notifica** al usuario afectado
6. **Sistema actualiza** estado del reporte

---

## 6. 🔔 Notificaciones de Interacciones

### **Flujo de Notificaciones Automáticas**

**Eventos que generan notificaciones:**
1. **Nuevo comentario en mi post**
2. **Respuesta a mi comentario**
3. **Like en mi comentario**
4. **Mención en comentario (@usuario)**

**Proceso de notificación:**
1. **Sistema detecta** evento de interacción
2. **Sistema verifica** configuración de notificaciones del usuario
3. **Sistema crea** notificación en BD
4. **Sistema envía** notificación push (si está habilitada)
5. **Sistema actualiza** contador de notificaciones no leídas

### **Flujo de Gestión de Notificaciones**

```
Usuario → GET /api/v1/notifications
Usuario → PATCH /api/v1/notifications/:id/read
```

**Pasos del flujo:**
1. **Usuario accede** a centro de notificaciones
2. **Sistema carga** notificaciones recientes
3. **Usuario puede** marcar como leídas individualmente
4. **Usuario puede** marcar todas como leídas
5. **Sistema actualiza** estados en BD

---

## 🔄 Estados de Comentarios

### **Ciclo de Vida del Comentario**

```
[Borrador] 
    ↓ (Enviar)
[Publicado]
    ↓ (Editar)          ↓ (Eliminar)        ↓ (Reportar)
[Editado]              [Eliminado]         [Bajo revisión]
                                               ↓ (Moderar)
                                          [Aprobado/Eliminado]
```

### **Estados de Visibilidad**

- **Visible**: Comentario normal, visible para todos
- **Editado**: Comentario modificado, marcado como tal
- **Eliminado**: Soft delete, no visible para usuarios
- **Moderado**: Oculto temporalmente por moderación
- **Spam**: Marcado como spam, filtrado automáticamente

---

## 📊 Métricas de Comentarios

### **KPIs del Sistema**
- Comentarios por post promedio
- Tasa de respuesta a comentarios
- Tiempo promedio de primera respuesta
- Distribución de longitud de comentarios
- Comentarios eliminados vs totales

### **Métricas de Engagement**
- Posts con más comentarios
- Usuarios más activos en comentarios
- Horarios de mayor actividad
- Tasa de conversación (comentarios → respuestas)

### **Métricas de Moderación**
- Comentarios reportados por día
- Tiempo de respuesta de moderación
- Tasa de reportes válidos vs falsos positivos
- Usuarios más reportados

---

## 🎯 Optimizaciones de UX

### **Experiencia de Comentarios**
- Autocompletado de menciones (@usuario)
- Vista previa de comentarios largos
- Carga lazy de comentarios antiguos
- Indicadores de "escribiendo..." en tiempo real

### **Funcionalidades Avanzadas**
- Hilos de conversación colapsables
- Búsqueda dentro de comentarios
- Filtros por fecha/autor
- Exportación de conversaciones

### **Mejoras de Rendimiento**
- Paginación infinita de comentarios
- Cache de comentarios populares
- Compresión de respuestas
- Optimización de consultas anidadas