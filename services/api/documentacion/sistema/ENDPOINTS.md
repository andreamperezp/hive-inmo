# APIA Social Backend - Endpoints Documentation

## 🔐 Autenticación

### POST `/api/v1/auth/register`
**Descripción:** Registro de usuarios diferenciado por roles (persona, empresa, parque_industrial)

**Datos de entrada:**
- **Comunes:** `email`, `password`, `roleKey`, `phone` (opcional)
- **Persona:** `firstName`, `lastName`, `province`, `city`, `industry`, `company`, `industrialSectors`
- **Empresa/Parque:** `businessName`, `representative`, `province`, `locality`, `address`, `industry`, `industrialSectors`, `linkedinUrl`, `websiteUrl`, `employeesCount`, `bio`, `logoFile`, `statuteFile`

**Respuestas:**
- `201` - Usuario creado exitosamente
- `409` - Email ya existe
- `422` - Errores de validación

---

### POST `/api/v1/auth/login`
**Descripción:** Autenticación con email y contraseña

**Datos de entrada:**
```json
{
  "email": "usuario@email.com",
  "password": "MiPassword123!"
}
```

**Respuestas:**
- `200` - Login exitoso con tokens JWT en cookies
- `401` - Credenciales inválidas
- `422` - Datos de entrada inválidos

---

### POST `/api/v1/auth/google`
**Descripción:** Autenticación con Google OAuth

**Datos de entrada:**
```json
{
  "token": "google_oauth_token_aqui"
}
```

**Respuestas:**
- `200` - Login exitoso con Google
- `401` - Token de Google inválido

---

### GET `/api/v1/auth/verify`
**Descripción:** Verificar validez del token de acceso actual

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Token válido con datos de usuario
- `401` - Token inválido o expirado

---

### POST `/api/v1/auth/refresh`
**Descripción:** Renovar tokens usando refresh token en cookies

**Respuestas:**
- `200` - Nuevos tokens generados
- `401` - Refresh token inválido

---

### POST `/api/v1/auth/logout`
**Descripción:** Cerrar sesión y revocar todos los tokens

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Logout exitoso
- `401` - No autenticado

---

### POST `/api/v1/auth/verify-email`
**Descripción:** Verificar email con token enviado por correo

**Datos de entrada:**
```json
{
  "token": "token_de_verificacion_aqui"
}
```

**Respuestas:**
- `200` - Email verificado exitosamente
- `400` - Token inválido o expirado

---

### POST `/api/v1/auth/resend-verification`
**Descripción:** Reenviar email de verificación

**Datos de entrada:**
```json
{
  "token": "token_de_verificacion_vencido_aqui"
}
```

**Respuestas:**
- `200` - Email de verificación reenviado
- `400` - Token inválido

---

## 🔑 Recuperación de Contraseña

### POST `/api/v1/auth/password/forgot`
**Descripción:** Solicitar reset de contraseña

**Datos de entrada:**
```json
{
  "email": "usuario@email.com"
}
```

**Respuestas:**
- `200` - Email de reset enviado
- `404` - Usuario no encontrado

---

### POST `/api/v1/auth/password/reset`
**Descripción:** Confirmar reset de contraseña con token

**Datos de entrada:**
```json
{
  "token": "reset_token_aqui",
  "newPassword": "NuevaPassword123!"
}
```

**Respuestas:**
- `200` - Contraseña actualizada
- `400` - Token inválido o expirado

---

## 👤 Gestión de Perfiles

### GET `/api/v1/profile/me`
**Descripción:** Obtener perfil completo del usuario autenticado

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Datos completos del perfil
- `401` - No autenticado

---

### PUT `/api/v1/profile/me`
**Descripción:** Actualizar perfil completo

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:** Campos específicos según rol del usuario

**Respuestas:**
- `200` - Perfil actualizado
- `422` - Errores de validación

---

### PATCH `/api/v1/profile/me/avatar`
**Descripción:** Cambiar avatar del usuario

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "avatarFile": "data:image/jpeg;base64,..."
}
```

**Respuestas:**
- `200` - Avatar actualizado con nueva URL
- `422` - Archivo inválido

---

### PATCH `/api/v1/profile/me/banner`
**Descripción:** Cambiar banner del usuario

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "bannerFile": "data:image/jpeg;base64,..."
}
```

**Respuestas:**
- `200` - Banner actualizado con nueva URL
- `422` - Archivo inválido

---

### PATCH `/api/v1/profile/me/password`
**Descripción:** Cambiar contraseña

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "currentPassword": "PasswordActual123!",
  "newPassword": "NuevaPassword123!"
}
```

**Respuestas:**
- `200` - Contraseña actualizada
- `401` - Contraseña actual incorrecta
- `422` - Nueva contraseña inválida

---

### PATCH `/api/v1/profile/me/email`
**Descripción:** Cambiar email (requiere verificación)

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "email": "nuevo@email.com"
}
```

**Respuestas:**
- `200` - Email actualizado, verificación enviada
- `409` - Email ya existe
- `422` - Email inválido

---

### GET `/api/v1/profile/:id`
**Descripción:** Obtener perfil público de otro usuario

**Parámetros:** `id` - UUID del usuario

**Respuestas:**
- `200` - Perfil público del usuario
- `404` - Usuario no encontrado

---

## 💬 Posts y Contenido

### POST `/api/v1/posts`
**Descripción:** Crear nuevo post

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "content": "Contenido del post...",
  "mediaFile": "data:image/jpeg;base64,...",
  "visibility": "public"
}
```

**Respuestas:**
- `201` - Post creado exitosamente
- `422` - Contenido o archivo requerido

---

### GET `/api/v1/posts`
**Descripción:** Obtener feed privado del usuario (posts de contactos)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de posts del feed
- `401` - No autenticado

---

### GET `/api/v1/posts/:id`
**Descripción:** Obtener post específico

**Parámetros:** `id` - UUID del post

**Respuestas:**
- `200` - Datos completos del post
- `404` - Post no encontrado

---

### PATCH `/api/v1/posts/:id`
**Descripción:** Editar post propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "content": "Contenido actualizado...",
  "visibility": "private"
}
```

**Respuestas:**
- `200` - Post actualizado
- `403` - No autorizado (no es el autor)
- `404` - Post no encontrado

---

### DELETE `/api/v1/posts/:id`
**Descripción:** Eliminar post propio (soft delete)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Respuestas:**
- `204` - Post eliminado
- `403` - No autorizado
- `404` - Post no encontrado

---

## 💬 Sistema de Comentarios

### GET `/api/v1/posts/:id/comments`
**Descripción:** Obtener comentarios de un post

**Parámetros:** `id` - UUID del post

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de comentarios
- `404` - Post no encontrado

---

### POST `/api/v1/posts/:id/comments`
**Descripción:** Crear comentario en un post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "content": "Mi comentario..."
}
```

**Respuestas:**
- `201` - Comentario creado
- `404` - Post no encontrado
- `422` - Contenido requerido

---

### PATCH `/api/v1/comments/:id`
**Descripción:** Editar comentario propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del comentario

**Datos de entrada:**
```json
{
  "content": "Comentario editado..."
}
```

**Respuestas:**
- `200` - Comentario actualizado
- `403` - No autorizado
- `404` - Comentario no encontrado

---

### DELETE `/api/v1/comments/:id`
**Descripción:** Eliminar comentario propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del comentario

**Respuestas:**
- `204` - Comentario eliminado
- `403` - No autorizado
- `404` - Comentario no encontrado

---

## 💬 Sistema de Replies

### GET `/api/v1/comments/:id/replies`
**Descripción:** Obtener replies de un comentario

**Parámetros:** `id` - UUID del comentario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de replies
- `404` - Comentario no encontrado

---

### POST `/api/v1/comments/:id/replies`
**Descripción:** Crear reply a un comentario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del comentario

**Datos de entrada:**
```json
{
  "content": "Mi respuesta..."
}
```

**Respuestas:**
- `201` - Reply creado
- `404` - Comentario no encontrado
- `422` - Contenido requerido

---

### PUT `/api/v1/replies/:id`
**Descripción:** Editar reply propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del reply

**Datos de entrada:**
```json
{
  "content": "Reply editado..."
}
```

**Respuestas:**
- `200` - Reply actualizado
- `403` - No autorizado
- `404` - Reply no encontrado

---

### DELETE `/api/v1/replies/:id`
**Descripción:** Eliminar reply propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del reply

**Respuestas:**
- `204` - Reply eliminado
- `403` - No autorizado
- `404` - Reply no encontrado

---

## 😍 Sistema de Reacciones

### GET `/api/v1/posts/:id/reactions`
**Descripción:** Obtener reacciones de un post

**Parámetros:** `id` - UUID del post

**Respuestas:**
- `200` - Lista de reacciones con conteos
- `404` - Post no encontrado

---

### PUT `/api/v1/posts/:id/reactions`
**Descripción:** Agregar/cambiar reacción a un post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "type": "like"
}
```

**Respuestas:**
- `200` - Reacción agregada/actualizada
- `404` - Post no encontrado
- `422` - Tipo de reacción inválido

---

### DELETE `/api/v1/posts/:id/reactions`
**Descripción:** Quitar reacción de un post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Respuestas:**
- `204` - Reacción eliminada
- `404` - Post no encontrado

---

### GET `/api/v1/comments/:id/reactions`
**Descripción:** Obtener reacciones de un comentario

**Parámetros:** `id` - UUID del comentario

**Respuestas:**
- `200` - Lista de reacciones con conteos
- `404` - Comentario no encontrado

---

### PUT `/api/v1/comments/:id/reactions`
**Descripción:** Agregar/cambiar reacción a un comentario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del comentario

**Datos de entrada:**
```json
{
  "type": "love"
}
```

**Respuestas:**
- `200` - Reacción agregada/actualizada
- `404` - Comentario no encontrado

---

### DELETE `/api/v1/comments/:id/reactions`
**Descripción:** Quitar reacción de un comentario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del comentario

**Respuestas:**
- `204` - Reacción eliminada
- `404` - Comentario no encontrado

---

### GET `/api/v1/replies/:id/reactions`
**Descripción:** Obtener reacciones de un reply

**Parámetros:** `id` - UUID del reply

**Respuestas:**
- `200` - Lista de reacciones con conteos
- `404` - Reply no encontrado

---

### PUT `/api/v1/replies/:id/reactions`
**Descripción:** Agregar/cambiar reacción a un reply

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del reply

**Datos de entrada:**
```json
{
  "type": "laugh"
}
```

**Respuestas:**
- `200` - Reacción agregada/actualizada
- `404` - Reply no encontrado

---

### DELETE `/api/v1/replies/:id/reactions`
**Descripción:** Quitar reacción de un reply

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del reply

**Respuestas:**
- `204` - Reacción eliminada
- `404` - Reply no encontrado

---

## 🔄 Sistema de Shares

### POST `/api/v1/posts/:id/share`
**Descripción:** Compartir un post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "content": "Mi comentario al compartir...",
  "visibility": "public"
}
```

**Respuestas:**
- `201` - Post compartido exitosamente
- `404` - Post no encontrado

---

### POST `/api/v1/shares/:id/share`
**Descripción:** Compartir un share (re-share)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del share

**Datos de entrada:**
```json
{
  "content": "Mi comentario al re-compartir...",
  "visibility": "connections"
}
```

**Respuestas:**
- `201` - Share compartido exitosamente
- `404` - Share no encontrado

---

### GET `/api/v1/users/:id/shares`
**Descripción:** Obtener shares de un usuario específico

**Parámetros:** `id` - UUID del usuario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de shares del usuario
- `404` - Usuario no encontrado

---

### GET `/api/v1/profile/me/shares`
**Descripción:** Obtener mis shares (perfil propio)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de mis shares
- `401` - No autenticado

---

### GET `/api/v1/shares/:id`
**Descripción:** Obtener share específico

**Parámetros:** `id` - UUID del share

**Respuestas:**
- `200` - Datos completos del share
- `404` - Share no encontrado

---

### PATCH `/api/v1/shares/:id`
**Descripción:** Actualizar share propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del share

**Datos de entrada:**
```json
{
  "content": "Contenido actualizado...",
  "visibility": "private"
}
```

**Respuestas:**
- `200` - Share actualizado
- `403` - No autorizado
- `404` - Share no encontrado

---

### DELETE `/api/v1/shares/:id`
**Descripción:** Eliminar share propio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del share

**Respuestas:**
- `204` - Share eliminado
- `403` - No autorizado
- `404` - Share no encontrado

---

### GET `/api/v1/shares/:id/reactions`
**Descripción:** Obtener reacciones de un share

**Parámetros:** `id` - UUID del share

**Respuestas:**
- `200` - Lista de reacciones con conteos
- `404` - Share no encontrado

---

### PUT `/api/v1/shares/:id/reactions`
**Descripción:** Agregar/cambiar reacción a un share

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del share

**Datos de entrada:**
```json
{
  "type": "angry"
}
```

**Respuestas:**
- `200` - Reacción agregada/actualizada
- `404` - Share no encontrado

---

### DELETE `/api/v1/shares/:id/reactions`
**Descripción:** Quitar reacción de un share

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del share

**Respuestas:**
- `204` - Reacción eliminada
- `404` - Share no encontrado

---

## 🏢 Sistema de Comunidades

### POST `/api/v1/communities`
**Descripción:** Crear nueva comunidad

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "name": "Comunidad de Tecnología",
  "sector": "Tecnología",
  "bio": "Descripción de la comunidad...",
  "avatarFile": "data:image/jpeg;base64,...",
  "bannerFile": "data:image/jpeg;base64,..."
}
```

**Respuestas:**
- `201` - Comunidad creada exitosamente
- `422` - Errores de validación

---

### GET `/api/v1/communities`
**Descripción:** Obtener todas las comunidades (público)

**Query params:** `page`, `limit`, `sector`

**Respuestas:**
- `200` - Lista paginada de comunidades

---

### GET `/api/v1/communities/my-memberships`
**Descripción:** Obtener mis membresías de comunidades

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de comunidades donde soy miembro
- `401` - No autenticado

---

### GET `/api/v1/communities/search`
**Descripción:** Buscar comunidades

**Query params:** `q`, `sector`, `page`, `limit`

**Respuestas:**
- `200` - Resultados de búsqueda de comunidades

---

### GET `/api/v1/communities/:id`
**Descripción:** Obtener comunidad específica

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `200` - Datos completos de la comunidad
- `404` - Comunidad no encontrada

---

### PATCH `/api/v1/communities/:id`
**Descripción:** Actualizar comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Datos de entrada:**
```json
{
  "name": "Nuevo nombre",
  "bio": "Nueva descripción..."
}
```

**Respuestas:**
- `200` - Comunidad actualizada
- `403` - No autorizado (no es el creador)
- `404` - Comunidad no encontrada

---

### PUT `/api/v1/communities/:id/avatar`
**Descripción:** Cambiar avatar de comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Datos de entrada:**
```json
{
  "avatarFile": "data:image/jpeg;base64,..."
}
```

**Respuestas:**
- `200` - Avatar actualizado
- `403` - No autorizado
- `404` - Comunidad no encontrada

---

### PUT `/api/v1/communities/:id/banner`
**Descripción:** Cambiar banner de comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Datos de entrada:**
```json
{
  "bannerFile": "data:image/jpeg;base64,..."
}
```

**Respuestas:**
- `200` - Banner actualizado
- `403` - No autorizado
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/:id/stats`
**Descripción:** Obtener estadísticas de la comunidad

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `200` - Estadísticas de la comunidad
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/:id/posts`
**Descripción:** Obtener posts de la comunidad

**Parámetros:** `id` - UUID de la comunidad

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de posts de la comunidad
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/:id/members`
**Descripción:** Obtener miembros de la comunidad

**Parámetros:** `id` - UUID de la comunidad

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de miembros
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/:id/admins`
**Descripción:** Obtener administradores de la comunidad (solo creador/admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `200` - Lista de administradores
- `403` - No autorizado
- `404` - Comunidad no encontrada

---

### PATCH `/api/v1/communities/:id/admins/:userId`
**Descripción:** Cambiar rol de usuario en comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad, `userId` - UUID del usuario

**Datos de entrada:**
```json
{
  "role": "admin"
}
```

**Respuestas:**
- `200` - Rol actualizado
- `403` - No autorizado
- `404` - Comunidad o usuario no encontrado

---

### GET `/api/v1/communities/:id/membership-status`
**Descripción:** Obtener estado de membresía en la comunidad

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `200` - Estado de membresía del usuario
- `401` - No autenticado
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/:id/search-users`
**Descripción:** Buscar usuarios para invitar a la comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Query params:** `q`, `page`, `limit`

**Respuestas:**
- `200` - Lista de usuarios disponibles para invitar
- `403` - No autorizado
- `404` - Comunidad no encontrada

---

### DELETE `/api/v1/communities/:id/members/me`
**Descripción:** Salir de la comunidad

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `204` - Salida exitosa de la comunidad
- `404` - Comunidad no encontrada

---

### DELETE `/api/v1/communities/:id/members/:userId`
**Descripción:** Remover miembro de la comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad, `userId` - UUID del usuario

**Respuestas:**
- `204` - Miembro removido
- `403` - No autorizado
- `404` - Comunidad o usuario no encontrado

---

### POST `/api/v1/communities/:id/request`
**Descripción:** Solicitar unirse a la comunidad

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Datos de entrada:**
```json
{
  "message": "Mensaje opcional de solicitud..."
}
```

**Respuestas:**
- `201` - Solicitud enviada
- `400` - Ya es miembro o ya tiene solicitud pendiente
- `404` - Comunidad no encontrada

---

### GET `/api/v1/communities/requests/received`
**Descripción:** Obtener solicitudes recibidas en mis comunidades (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de solicitudes recibidas
- `401` - No autenticado

---

### PUT `/api/v1/communities/requests/:requestId`
**Descripción:** Manejar solicitud de unión (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `requestId` - UUID de la solicitud

**Datos de entrada:**
```json
{
  "status": "approved"
}
```

**Respuestas:**
- `200` - Solicitud procesada
- `403` - No autorizado
- `404` - Solicitud no encontrada

---

### POST `/api/v1/communities/:id/invite/:userId`
**Descripción:** Crear invitación a la comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad, `userId` - UUID del usuario

**Respuestas:**
- `201` - Invitación enviada
- `400` - Usuario ya es miembro
- `403` - No autorizado
- `404` - Comunidad o usuario no encontrado

---

### GET `/api/v1/communities/invitations/pending`
**Descripción:** Obtener mis invitaciones pendientes

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de invitaciones pendientes
- `401` - No autenticado

---

### GET `/api/v1/communities/invitations/sent`
**Descripción:** Obtener invitaciones que envié (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de invitaciones enviadas
- `401` - No autenticado

---

### GET `/api/v1/communities/requests/sent`
**Descripción:** Obtener mis solicitudes enviadas

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de solicitudes enviadas
- `401` - No autenticado

---

### DELETE `/api/v1/communities/requests/:requestId`
**Descripción:** Cancelar mi solicitud de unión

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `requestId` - UUID de la solicitud

**Respuestas:**
- `204` - Solicitud cancelada
- `403` - No autorizado
- `404` - Solicitud no encontrada

---

### POST `/api/v1/communities/invitations/:token/accept`
**Descripción:** Aceptar invitación por token (desde email)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `token` - Token de la invitación

**Respuestas:**
- `200` - Invitación aceptada
- `400` - Token inválido o expirado

---

### PUT `/api/v1/communities/invitations/:invitationId/accept`
**Descripción:** Aceptar invitación por ID (desde app)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `invitationId` - UUID de la invitación

**Respuestas:**
- `200` - Invitación aceptada
- `404` - Invitación no encontrada

---

### POST `/api/v1/communities/invitations/:token/reject`
**Descripción:** Rechazar invitación por token (desde email)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `token` - Token de la invitación

**Respuestas:**
- `200` - Invitación rechazada
- `400` - Token inválido o expirado

---

### DELETE `/api/v1/communities/invitations/:invitationId/reject`
**Descripción:** Rechazar invitación por ID (desde app)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `invitationId` - UUID de la invitación

**Respuestas:**
- `204` - Invitación rechazada
- `404` - Invitación no encontrada

---

### DELETE `/api/v1/communities/invitations/:invitationId`
**Descripción:** Cancelar invitación (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `invitationId` - UUID de la invitación

**Respuestas:**
- `204` - Invitación cancelada
- `403` - No autorizado
- `404` - Invitación no encontrada

---

### DELETE `/api/v1/communities/:id`
**Descripción:** Eliminar comunidad (solo creador)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la comunidad

**Respuestas:**
- `204` - Comunidad eliminada
- `403` - No autorizado
- `404` - Comunidad no encontrada

---

## 🤝 Sistema de Contactos

### POST `/api/v1/contacts/requests/:id`
**Descripción:** Enviar solicitud de contacto

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario destinatario

**Datos de entrada:**
```json
{
  "message": "Mensaje opcional de solicitud..."
}
```

**Respuestas:**
- `201` - Solicitud enviada
- `400` - Ya son contactos o ya existe solicitud
- `404` - Usuario no encontrado

---

### GET `/api/v1/contacts/requests/received`
**Descripción:** Obtener solicitudes de contacto recibidas

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `status`

**Respuestas:**
- `200` - Lista paginada de solicitudes recibidas
- `401` - No autenticado

---

### GET `/api/v1/contacts/requests/sent`
**Descripción:** Obtener solicitudes de contacto enviadas

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `status`

**Respuestas:**
- `200` - Lista paginada de solicitudes enviadas
- `401` - No autenticado

---

### PATCH `/api/v1/contacts/requests/:id`
**Descripción:** Actualizar estado de solicitud de contacto

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la solicitud

**Datos de entrada:**
```json
{
  "status": "accepted"
}
```

**Respuestas:**
- `200` - Solicitud procesada
- `403` - No autorizado
- `404` - Solicitud no encontrada

---

### DELETE `/api/v1/contacts/requests/:id`
**Descripción:** Cancelar solicitud de contacto

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la solicitud

**Respuestas:**
- `204` - Solicitud cancelada
- `403` - No autorizado
- `404` - Solicitud no encontrada

---

### GET `/api/v1/contacts`
**Descripción:** Obtener lista de contactos

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de contactos
- `401` - No autenticado

---

### DELETE `/api/v1/contacts/:id`
**Descripción:** Remover contacto

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del contacto

**Respuestas:**
- `204` - Contacto removido
- `404` - Contacto no encontrado

---

### GET `/api/v1/contacts/status/:userId`
**Descripción:** Obtener estado de conexión con un usuario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `userId` - UUID del usuario

**Respuestas:**
- `200` - Estado de conexión
- `404` - Usuario no encontrado

---

### GET `/api/v1/contacts/suggestions`
**Descripción:** Obtener sugerencias de contactos

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de sugerencias de contactos
- `401` - No autenticado

---

### GET `/api/v1/contacts/available`
**Descripción:** Obtener usuarios disponibles para conectar

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista de usuarios disponibles
- `401` - No autenticado

---

### GET `/api/v1/contacts/discover`
**Descripción:** Descubrir usuarios (sugerencias + disponibles)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista combinada de usuarios para descubrir
- `401` - No autenticado

---

## 👥 Usuarios y Actividad

### GET `/api/v1/users`
**Descripción:** Buscar usuarios

**Query params:** `search`, `role`, `industry`, `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de usuarios

---

### GET `/api/v1/users/get-users-chat`
**Descripción:** Obtener usuarios para chat

**Respuestas:**
- `200` - Lista de usuarios para chat

---

### GET `/api/v1/users/get-admins-chat`
**Descripción:** Obtener administradores para chat

**Respuestas:**
- `200` - Lista de administradores

---

### GET `/api/v1/users/:id/posts`
**Descripción:** Obtener posts de usuario específico

**Parámetros:** `id` - UUID del usuario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de posts del usuario
- `404` - Usuario no encontrado

---

### GET `/api/v1/users/:id/comments`
**Descripción:** Obtener comentarios de usuario específico

**Parámetros:** `id` - UUID del usuario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de comentarios del usuario
- `404` - Usuario no encontrado

---

### GET `/api/v1/users/:id/reactions`
**Descripción:** Obtener reacciones de usuario específico

**Parámetros:** `id` - UUID del usuario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de reacciones del usuario
- `404` - Usuario no encontrado

---

### GET `/api/v1/users/:id/profile`
**Descripción:** Obtener perfil público de usuario

**Parámetros:** `id` - UUID del usuario

**Respuestas:**
- `200` - Perfil público del usuario
- `404` - Usuario no encontrado

---

## 📰 Feed Público

### GET `/api/v1/feed`
**Descripción:** Obtener feed público (sin autenticación)

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de posts públicos

---

### GET `/api/v1/feed/:id`
**Descripción:** Obtener feed de usuario específico

**Parámetros:** `id` - UUID del usuario

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de posts del usuario
- `404` - Usuario no encontrado

---

## 📞 Sistema de Consultoría

### POST `/api/v1/consultancy`
**Descripción:** Crear nueva solicitud de consultoría

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan@email.com",
  "phone": "+5491123456789",
  "industry": "Tecnología",
  "company": "Mi Empresa SA",
  "consultationType": "Facturacion electronica",
  "message": "Necesito ayuda con...",
  "contactByPhone": true
}
```

**Respuestas:**
- `201` - Solicitud de consultoría creada
- `422` - Errores de validación

---

### GET `/api/v1/consultancy`
**Descripción:** Obtener todas las consultorias (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de consultorias
- `403` - No autorizado (no es super admin)

---

### GET `/api/v1/consultancy/:id`
**Descripción:** Obtener consultoría por ID (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID de la consultoría

**Respuestas:**
- `200` - Datos de la consultoría
- `403` - No autorizado
- `404` - Consultoría no encontrada

---

## 💳 Sistema de Pagos

### POST `/api/v1/payments/transfer`
**Descripción:** Crear pago por transferencia bancaria

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "paymentType": "subscription",
  "referenceId": "650e8400-e29b-41d4-a716-446655440200",
  "amount": 5000,
  "currency": "ARS"
}
```

**Respuestas:**
- `201` - Pago creado, esperando comprobante
- `400` - Ya existe pago pendiente para esta referencia
- `422` - Errores de validación

---

### POST `/api/v1/payments/:id/proof`
**Descripción:** Subir comprobante de transferencia

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del pago

**Datos de entrada:**
```json
{
  "proofFile": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD..."
}
```

**Respuestas:**
- `200` - Comprobante subido exitosamente
- `400` - El pago no está pendiente
- `404` - Pago no encontrado o no autorizado

---

### GET `/api/v1/payments/me`
**Descripción:** Obtener historial de pagos del usuario

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de pagos del usuario
- `401` - No autenticado

---

### POST `/api/v1/payments/ads`
**Descripción:** Crear pago para anuncio (integración con microservicio ADS)

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "adId": "950e8400-e29b-41d4-a716-446655440500",
  "amount": 2500,
  "adData": {
    "title": "Anuncio de Producto",
    "duration": 7,
    "category": "industrial"
  }
}
```

**Respuestas:**
- `201` - Pago de anuncio creado
- `422` - Errores de validación

---

### GET `/api/v1/payments/ads/:adId`
**Descripción:** Obtener estado de pago de un anuncio

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `adId` - UUID del anuncio

**Respuestas:**
- `200` - Estado del pago del anuncio

---

### GET `/api/v1/admin/payments/pending`
**Descripción:** Listar pagos pendientes de aprobación (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada de pagos pendientes
- `403` - No autorizado (no es super admin)

---

### PATCH `/api/v1/admin/payments/:id/approve`
**Descripción:** Aprobar pago pendiente (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del pago

**Respuestas:**
- `200` - Pago aprobado exitosamente
- `400` - El pago no está pendiente
- `403` - No autorizado
- `404` - Pago no encontrado

---

### PATCH `/api/v1/admin/payments/:id/reject`
**Descripción:** Rechazar pago pendiente (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del pago

**Datos de entrada:**
```json
{
  "reason": "Comprobante ilegible, por favor subir imagen más clara"
}
```

**Respuestas:**
- `200` - Pago rechazado
- `400` - El pago no está pendiente
- `403` - No autorizado
- `422` - Motivo de rechazo requerido

---

### POST `/api/v1/payments/webhook`
**Descripción:** Recibir notificaciones de plataformas de pago externas

**Headers:** `x-signature` - Firma del webhook

**Datos de entrada:**
```json
{
  "id": "12345678",
  "type": "payment.approved",
  "data": {
    "id": "ext-payment-123"
  }
}
```

**Respuestas:**
- `200` - Webhook procesado exitosamente
- `401` - Firma de webhook inválida

---

## 💵 Sistema de Suscripciones

### GET `/api/v1/plans`
**Descripción:** Listar planes de suscripción activos (público)

**Respuestas:**
- `200` - Lista de planes disponibles

---

### GET `/api/v1/plans/:id`
**Descripción:** Obtener detalle de un plan específico

**Parámetros:** `id` - UUID del plan

**Respuestas:**
- `200` - Detalles del plan
- `404` - Plan no encontrado

---

### POST `/api/v1/subscriptions`
**Descripción:** Crear nueva suscripción (inicia proceso de pago)

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "planId": "550e8400-e29b-41d4-a716-446655440100"
}
```

**Respuestas:**
- `201` - Suscripción creada, esperando pago
- `400` - Usuario ya tiene suscripción activa
- `422` - Errores de validación

---

### GET `/api/v1/subscriptions/me`
**Descripción:** Obtener suscripción activa del usuario

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Datos de la suscripción activa
- `404` - No tiene suscripción activa

---

### GET `/api/v1/subscriptions/me/history`
**Descripción:** Obtener historial de suscripciones del usuario

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`

**Respuestas:**
- `200` - Lista paginada del historial de suscripciones
- `401` - No autenticado

---

### PATCH `/api/v1/subscriptions/me/cancel`
**Descripción:** Cancelar auto-renovación de suscripción

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Auto-renovación cancelada
- `400` - No tiene suscripción activa

---

### POST `/api/v1/admin/plans`
**Descripción:** Crear nuevo plan de suscripción (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "name": "Plan Premium",
  "key": "premium",
  "price": 15000,
  "currency": "ARS",
  "durationDays": 30,
  "features": {
    "maxAds": 20,
    "adDuration": 60,
    "priority": "high",
    "analytics": true
  }
}
```

**Respuestas:**
- `201` - Plan creado exitosamente
- `400` - Clave de plan ya existe
- `403` - No autorizado

---

### GET `/api/v1/admin/plans`
**Descripción:** Listar todos los planes (incluye inactivos, solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `includeInactive`

**Respuestas:**
- `200` - Lista completa de planes
- `403` - No autorizado

---

### PATCH `/api/v1/admin/plans/:id`
**Descripción:** Actualizar plan existente (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del plan

**Respuestas:**
- `200` - Plan actualizado
- `403` - No autorizado
- `404` - Plan no encontrado

---

### DELETE `/api/v1/admin/plans/:id`
**Descripción:** Desactivar plan (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del plan

**Respuestas:**
- `200` - Plan desactivado
- `403` - No autorizado
- `404` - Plan no encontrado

---

## 🛡️ Panel de Administración

### GET `/api/v1/admin/users`
**Descripción:** Obtener todos los usuarios (solo super admin)

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `role`, `status`, `search`

**Respuestas:**
- `200` - Lista paginada de usuarios
- `403` - No autorizado

---

### GET `/api/v1/admin/users/stats`
**Descripción:** Obtener estadísticas de usuarios

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Estadísticas de usuarios
- `403` - No autorizado

---

### GET `/api/v1/admin/users/approval`
**Descripción:** Obtener usuarios para aprobación

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `status`

**Respuestas:**
- `200` - Lista de usuarios pendientes de aprobación
- `403` - No autorizado

---

### GET `/api/v1/admin/users/:id`
**Descripción:** Obtener detalles de usuario específico

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Respuestas:**
- `200` - Detalles completos del usuario
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### PATCH `/api/v1/admin/users/:id/status`
**Descripción:** Cambiar estado de usuario (activo/inactivo)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Datos de entrada:**
```json
{
  "isActive": false
}
```

**Respuestas:**
- `200` - Estado actualizado
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### DELETE `/api/v1/admin/users/:id`
**Descripción:** Eliminar usuario (soft delete)

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Respuestas:**
- `204` - Usuario eliminado
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### PATCH `/api/v1/admin/users/:id/role`
**Descripción:** Cambiar rol de usuario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Datos de entrada:**
```json
{
  "roleKey": "empresa"
}
```

**Respuestas:**
- `200` - Rol actualizado
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### PATCH `/api/v1/admin/users/:id`
**Descripción:** Actualizar perfil de usuario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Datos de entrada:** Campos del perfil a actualizar

**Respuestas:**
- `200` - Perfil actualizado
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### POST `/api/v1/admin/users/:id/logout`
**Descripción:** Forzar logout de usuario

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Respuestas:**
- `200` - Logout forzado exitoso
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### POST `/api/v1/admin/users/:id/warning`
**Descripción:** Enviar notificación de advertencia

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del usuario

**Datos de entrada:**
```json
{
  "message": "Mensaje de advertencia...",
  "severity": "medium"
}
```

**Respuestas:**
- `200` - Advertencia enviada
- `403` - No autorizado
- `404` - Usuario no encontrado

---

### GET `/api/v1/admin/posts`
**Descripción:** Obtener todos los posts

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `status`, `visibility`

**Respuestas:**
- `200` - Lista paginada de posts
- `403` - No autorizado

---

### GET `/api/v1/admin/posts/stats`
**Descripción:** Obtener estadísticas de contenido

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Estadísticas de posts y contenido
- `403` - No autorizado

---

### GET `/api/v1/admin/posts/approval`
**Descripción:** Obtener posts para aprobación

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `status`

**Respuestas:**
- `200` - Lista de posts pendientes de aprobación
- `403` - No autorizado

---

### GET `/api/v1/admin/posts/:id`
**Descripción:** Obtener detalles de post específico

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Respuestas:**
- `200` - Detalles completos del post
- `403` - No autorizado
- `404` - Post no encontrado

---

### DELETE `/api/v1/admin/posts/:id`
**Descripción:** Eliminar post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "reason": "Motivo de eliminación..."
}
```

**Respuestas:**
- `204` - Post eliminado
- `403` - No autorizado
- `404` - Post no encontrado

---

### POST `/api/v1/admin/posts/:id/moderate`
**Descripción:** Moderar post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "action": "hide",
  "reason": "Contenido inapropiado..."
}
```

**Respuestas:**
- `200` - Post moderado
- `403` - No autorizado
- `404` - Post no encontrado

---

### PATCH `/api/v1/admin/posts/:id/approval`
**Descripción:** Actualizar estado de aprobación de post

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `id` - UUID del post

**Datos de entrada:**
```json
{
  "approvalStatus": "approved"
}
```

**Respuestas:**
- `200` - Estado de aprobación actualizado
- `403` - No autorizado
- `404` - Post no encontrado

---

### GET `/api/v1/admin/moderation/history`
**Descripción:** Obtener historial de moderación

**Headers:** `Authorization: Bearer {token}`

**Query params:** `page`, `limit`, `action`, `targetType`

**Respuestas:**
- `200` - Lista paginada del historial de moderación
- `403` - No autorizado

---

### GET `/api/v1/admin/dashboard`
**Descripción:** Obtener datos del dashboard administrativo

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Datos del dashboard con métricas generales
- `403` - No autorizado

---

### GET `/api/v1/admin/reports/activity`
**Descripción:** Obtener reporte de actividad

**Headers:** `Authorization: Bearer {token}`

**Query params:** `period`, `startDate`, `endDate`

**Respuestas:**
- `200` - Reporte de actividad del período
- `403` - No autorizado

---

### GET `/api/v1/admin/export/:type`
**Descripción:** Exportar datos

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `type` - Tipo de exportación (users, posts, etc.)

**Respuestas:**
- `200` - Archivo de exportación
- `403` - No autorizado

---

## 🔍 Sistema de Búsqueda

### GET `/api/v1/search`
**Descripción:** Búsqueda global en la plataforma

**Query params:** `q`, `type`, `page`, `limit`

**Respuestas:**
- `200` - Resultados de búsqueda (usuarios, posts, comunidades)
- `422` - Parámetros de búsqueda inválidos

---

### GET `/api/v1/search/suggestions`
**Descripción:** Obtener sugerencias de búsqueda

**Query params:** `q`

**Respuestas:**
- `200` - Lista de sugerencias de búsqueda
- `422` - Parámetros inválidos

---

## 🔗 URL Preview

### POST `/api/v1/url-preview`
**Descripción:** Obtener preview de URL para posts

**Headers:** `Authorization: Bearer {token}`

**Datos de entrada:**
```json
{
  "url": "https://example.com/article"
}
```

**Respuestas:**
- `200` - Datos del preview (título, descripción, imagen)
- `400` - URL inválida
- `401` - No autenticado

---

## 📊 Sistema

### GET `/api/v1/health`
**Descripción:** Health check del sistema

**Respuestas:**
- `200` - Sistema funcionando correctamente

---

## 🔧 Debug (Solo Desarrollo)

### GET `/api/v1/debug/*`
**Descripción:** Endpoints de debug para desarrollo

**Nota:** Solo disponibles en entorno de desarrollo

---

## 📝 Notas Importantes

### Autenticación
- Todos los endpoints marcados con `Authorization: Bearer {token}` requieren autenticación
- Los tokens JWT se manejan automáticamente via cookies httpOnly
- Los refresh tokens se rotan automáticamente por seguridad

### Paginación
- Parámetros estándar: `page` (default: 1), `limit` (default: 10, max: 100)
- Respuesta incluye metadata de paginación

### Códigos de Estado HTTP
- `200` - Éxito
- `201` - Recurso creado
- `204` - Éxito sin contenido
- `400` - Solicitud malformada
- `401` - No autenticado
- `403` - Sin permisos
- `404` - Recurso no encontrado
- `409` - Conflicto (ej: email duplicado)
- `422` - Error de validación
- `429` - Demasiadas solicitudes
- `500` - Error interno del servidor

### Tipos de Reacción
- `like`, `love`, `laugh`, `angry`, `sad`

### Visibilidad de Posts
- `public` - Visible para todos
- `private` - Solo visible para el autor
- `connections` - Visible para contactos del autor

### Roles de Usuario
- `persona` - Usuario individual
- `empresa` - Empresa comercial
- `parque_industrial` - Parque industrial
- `super_admin` - Administrador del sistema

### Tipos de Consultoría
- `Facturacion electronica`
- `Contabilidad`
- `Recursos Humanos`
- `Impuestos`
- `Legal`
- `Otros`

### Tipos de Búsqueda
- `users` - Búsqueda de usuarios
- `posts` - Búsqueda de posts
- `communities` - Búsqueda de comunidades
- `all` - Búsqueda global (default)

### Estados de Suscripción
- `pending` - Esperando pago
- `active` - Activa y válida
- `expired` - Expirada
- `cancelled` - Cancelada por usuario

### Estados de Pago
- `pending` - Esperando comprobante o aprobación
- `approved` - Aprobado por admin
- `rejected` - Rechazado por admin

### Tipos de Pago
- `subscription` - Pago de suscripción
- `ad_creation` - Pago de anuncio