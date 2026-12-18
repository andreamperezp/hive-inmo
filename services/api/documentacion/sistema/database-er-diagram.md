# Diagrama ER - APIA Social Backend

[Ver diagrama ER en Lucidchart](https://lucid.app/lucidchart/b1eb06bf-8e75-47a4-b9d4-d1f198856243/edit?viewport_loc=523%2C3513%2C5479%2C2681%2C0_0&invitationId=inv_5538dfa1-0963-4a8f-9d79-32dd6c7f49e3)

## 📊 Diagrama de Relaciones ASCII

### **Sistema Principal**
```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     roles       │       │     users       │       │business_profiles│
│                 │       │                 │       │                 │
│ id (PK)         │◄──────┤ role_id (FK)    │──────►│ user_id (FK,UK) │
│ key (UK)        │       │ id (PK)         │       │ id (PK)         │
│ name            │       │ email (UK)      │       │ representative  │
│ description     │       │ password_hash   │       │ province        │
└─────────────────┘       │ first_name      │       │ locality        │
                          │ last_name       │       │ address         │
                          │ phone           │       │ industry        │
                          │ avatar_url      │       │ linkedin_url    │
                          │ banner_url      │       │ website_url     │
                          │ bio             │       │ employees_count │
                          │ province        │       │ statute_url     │
                          │ city            │       └─────────────────┘
                          │ industry        │
                          │ company         │
                          │ email_verified  │
                          │ is_active       │
                          │ is_deleted      │
                          └─────────────────┘
                                   │
                                   │
                    ┌──────────────┼──────────────┐
                    │              │              │
                    ▼              ▼              ▼
          ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
          │  user_tokens    │ │ refresh_tokens  │ │     posts       │
          │                 │ │                 │ │                 │
          │ id (PK)         │ │ id (PK)         │ │ id (PK)         │
          │ user_id (FK)    │ │ user_id (FK)    │ │ user_id (FK)    │
          │ token_hash      │ │ token_hash      │ │ community_id(FK)│
          │ type            │ │ jti (UK)        │ │ content         │
          │ expires_at      │ │ expires_at      │ │ media_url       │
          │ used_at         │ │ is_revoked      │ │ visibility      │
          └─────────────────┘ └─────────────────┘ │ is_deleted      │
                                                  └─────────────────┘
```

### **Sistema Social**
```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     posts       │       │    comments     │       │     replies     │
│                 │       │                 │       │                 │
│ id (PK)         │◄──────┤ post_id (FK)    │◄──────┤ comment_id (FK) │
│ user_id (FK)    │       │ share_id (FK)   │       │ id (PK)         │
│ community_id(FK)│       │ id (PK)         │       │ user_id (FK)    │
│ content         │       │ user_id (FK)    │       │ content         │
│ media_url       │       │ content         │       │ is_deleted      │
│ visibility      │       │ is_deleted      │       └─────────────────┘
│ is_deleted      │       └─────────────────┘                │
└─────────────────┘                │                         │
         │                         │                         │
         │                         │                         ▼
         ▼                         ▼               ┌─────────────────┐
┌─────────────────┐       ┌─────────────────┐     │ reply_reactions │
│   reactions     │       │     shares      │     │                 │
│                 │       │                 │     │ id (PK)         │
│ id (PK)         │       │ id (PK)         │     │ reply_id (FK)   │
│ post_id (FK)    │       │ user_id (FK)    │     │ user_id (FK)    │
│ reply_id (FK)   │       │ post_id (FK)    │     │ type            │
│ share_id (FK)   │       │ content         │     │ is_deleted      │
│ user_id (FK)    │       │ visibility      │     └─────────────────┘
│ type            │       │ is_deleted      │
│ is_deleted      │       └─────────────────┘
└─────────────────┘                │
                                   │
                                   ▼
                          ┌─────────────────┐
                          │    comments     │
                          │                 │
                          │ share_id (FK)   │
                          │ (same table)    │
                          └─────────────────┘
```

### **Sistema de Contactos**
```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users       │       │contact_requests │       │    contacts     │
│                 │       │                 │       │                 │
│ id (PK)         │◄──────┤ sender_id (FK)  │       │ id (PK)         │
│ email           │   ┌───┤ receiver_id(FK) │       │ user_id (FK)    │
│ firstName       │   │   │ id (PK)         │       │ contact_id (FK) │
│ lastName        │   │   │ status          │──────►│ connected_at    │
│ avatarUrl       │   │   │ message         │       │ is_deleted      │
│ role_id         │   │   │ is_deleted      │       └─────────────────┘
└─────────────────┘   │   └─────────────────┘
         ▲            │
         └────────────┘
```

### **Sistema de Comunidades**
```
┌─────────────────┐       ┌─────────────────┐
│     users       │       │   communities   │
│                 │       │                 │
│ id (PK)         │◄──────┤ creator_id (FK) │
│ email           │       │ id (PK)         │
│ firstName       │       │ name            │
│ role_id         │       │ bio             │
└─────────────────┘       │ sector          │
         │                │ avatar_url      │
         │                │ banner_url      │
         │                │ is_active       │
         │                └─────────────────┘
         │                         │
         │                         │
         ▼                         ▼
┌─────────────────┐       ┌─────────────────┐
│community_requests│      │community_invitations│
│                 │       │                 │
│ id (PK)         │       │ id (PK)         │
│ community_id(FK)│       │ community_id(FK)│
│ user_id (FK)    │       │ inviter_id (FK) │
│ message         │       │ invitee_email   │
│ status          │       │ token           │
└─────────────────┘       │ status          │
                          │ expires_at      │
                          └─────────────────┘
         │
         │
         ▼
┌─────────────────┐
│ community_admins│
│                 │
│ id (PK)         │
│ community_id(FK)│
│ user_id (FK)    │
│ invited_by (FK) │
│ status          │
└─────────────────┘
```

## 📊 Diagrama de Entidad-Relación Mermaid

```mermaid
erDiagram
    %% Entidades principales
    ROLES {
        int id PK
        string key UK "persona, empresa, parque_industrial, super_admin"
        string name
        text description
        datetime created_at
        datetime updated_at
    }

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string first_name "NULLABLE para empresas"
        string last_name "NULLABLE para empresas"
        string phone "OPCIONAL"
        text avatar_url "OPCIONAL"
        text banner_url "OPCIONAL"
        text bio "OPCIONAL"
        string province "Solo personas"
        string city "Solo personas"
        string industry "Solo personas"
        string company "Solo personas"
        json industrial_sectors "Solo personas"
        boolean email_verified
        boolean is_active
        boolean is_deleted
        int role_id FK
        datetime created_at
        datetime updated_at
    }

    %% Perfiles empresariales unificados
    BUSINESS_PROFILES {
        uuid id PK
        uuid user_id FK,UK
        string representative
        string province
        string locality
        string address
        string industry
        json industrial_sectors
        text linkedin_url
        text website_url
        int employees_count
        text bio
        text statute_url
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    %% Tokens de verificación
    USER_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash
        enum type "email_verification, password_reset"
        datetime expires_at
        datetime used_at
        datetime created_at
        datetime updated_at
    }

    %% Refresh Tokens para JWT
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash
        uuid jti UK "JWT ID único"
        datetime expires_at
        boolean is_revoked
        datetime created_at
        datetime updated_at
    }

    %% Sistema Social - Posts
    POSTS {
        uuid id PK
        uuid user_id FK
        uuid community_id FK "OPCIONAL"
        text content
        text media_url
        enum visibility "public, private, connections"
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    COMMENTS {
        uuid id PK
        uuid post_id FK "NULLABLE"
        uuid share_id FK "NULLABLE"
        uuid user_id FK
        text content
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    REACTIONS {
        uuid id PK
        uuid post_id FK "NULLABLE"
        uuid reply_id FK "NULLABLE"
        uuid share_id FK "NULLABLE"
        uuid user_id FK
        enum type "like, love, laugh, angry, sad"
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    REPLIES {
        uuid id PK
        uuid comment_id FK
        uuid user_id FK
        text content
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    REPLY_REACTIONS {
        uuid id PK
        uuid reply_id FK
        uuid user_id FK
        enum type "like, love, laugh, angry, sad"
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    %% Sistema de Contactos
    CONTACT_REQUESTS {
        uuid id PK
        uuid sender_id FK
        uuid receiver_id FK
        enum status "pending, accepted, rejected"
        text message "OPCIONAL"
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    CONTACTS {
        uuid id PK
        uuid user_id FK
        uuid contact_id FK
        datetime connected_at
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    %% Sistema de Comunidades
    COMMUNITIES {
        uuid id PK
        string name
        string sector
        text bio
        text avatar_url
        text banner_url
        uuid creator_id FK
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    COMMUNITY_REQUESTS {
        uuid id PK
        uuid user_id FK
        uuid community_id FK
        enum status "pending, accepted, rejected"
        text message
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    COMMUNITY_INVITATIONS {
        uuid id PK
        uuid community_id FK
        uuid inviter_id FK
        uuid invited_id FK
        enum status "pending, accepted, rejected"
        text message
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    %% Sistema de Compartir
    SHARES {
        uuid id PK
        uuid user_id FK
        uuid post_id FK
        text content "Comentario del share"
        enum visibility "public, private, connections"
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    %% Relaciones principales
    ROLES ||--o{ USERS : "role_id"
    USERS ||--o| BUSINESS_PROFILES : "user_id"
    USERS ||--o{ USER_TOKENS : "user_id"
    USERS ||--o{ REFRESH_TOKENS : "user_id"

    %% Relaciones Sistema Social
    USERS ||--o{ POSTS : "user_id"
    USERS ||--o{ COMMENTS : "user_id"
    USERS ||--o{ REACTIONS : "user_id"
    USERS ||--o{ REPLIES : "user_id"
    USERS ||--o{ REPLY_REACTIONS : "user_id"

    POSTS ||--o{ COMMENTS : "post_id"
    POSTS ||--o{ REACTIONS : "post_id"
    SHARES ||--o{ COMMENTS : "share_id"
    SHARES ||--o{ REACTIONS : "share_id"
    COMMENTS ||--o{ REPLIES : "comment_id"
    REPLIES ||--o{ REACTIONS : "reply_id"

    %% Relaciones Sistema de Contactos
    USERS ||--o{ CONTACT_REQUESTS : "sender_id"
    USERS ||--o{ CONTACT_REQUESTS : "receiver_id"
    USERS ||--o{ CONTACTS : "user_id"
    USERS ||--o{ CONTACTS : "contact_id"

    %% Relaciones Sistema de Comunidades
    USERS ||--o{ COMMUNITIES : "creator_id"
    USERS ||--o{ COMMUNITY_REQUESTS : "user_id"
    USERS ||--o{ COMMUNITY_INVITATIONS : "inviter_id"
    USERS ||--o{ COMMUNITY_INVITATIONS : "invited_id"
    COMMUNITIES ||--o{ COMMUNITY_REQUESTS : "community_id"
    COMMUNITIES ||--o{ COMMUNITY_INVITATIONS : "community_id"
    COMMUNITIES ||--o{ POSTS : "community_id"

    %% Relaciones Sistema de Compartir
    USERS ||--o{ SHARES : "user_id"
    POSTS ||--o{ SHARES : "post_id"
```

## 🔗 Descripción de Relaciones

### **Relaciones Principales**

1. **ROLES → USERS** (1:N)

   - Un rol puede tener múltiples usuarios
   - Cada usuario tiene exactamente un rol

2. **USERS → BUSINESS_PROFILES** (1:0..1)

   - Un usuario puede tener un perfil empresarial (opcional)
   - Solo usuarios con rol "empresa" o "parque_industrial"
   - Perfil unificado para ambos tipos de negocio

3. **USERS → USER_TOKENS** (1:N)

   - Un usuario puede tener múltiples tokens
   - Para verificación de email y reset de contraseña

4. **USERS → REFRESH_TOKENS** (1:N)
   - Un usuario puede tener múltiples refresh tokens
   - Para manejo de sesiones JWT con renovación automática

### **Relaciones Sistema Social**

5. **USERS → POSTS** (1:N)

   - Un usuario puede crear múltiples posts
   - Cada post pertenece a un usuario (autor)

6. **POSTS → COMMENTS** (1:N)

   - Un post puede tener múltiples comentarios
   - Cada comentario pertenece a un post

7. **POSTS → REACTIONS** (1:N)

   - Un post puede tener múltiples reacciones
   - Índice compuesto: (post_id, user_id) para performance

8. **COMMENTS → REPLIES** (1:N)

   - Un comentario puede tener múltiples respuestas
   - Cada respuesta pertenece a un comentario

9. **REPLIES → REPLY_REACTIONS** (1:N)
   - Una respuesta puede tener múltiples reacciones
   - Constraint único: (reply_id, user_id) - un usuario solo puede reaccionar una vez por respuesta

### **Relaciones Sistema de Contactos**

10. **USERS → CONTACT_REQUESTS** (1:N como sender)
    - Un usuario puede enviar múltiples solicitudes de contacto
    - Cada solicitud tiene un remitente (sender)

11. **USERS → CONTACT_REQUESTS** (1:N como receiver)
    - Un usuario puede recibir múltiples solicitudes de contacto
    - Cada solicitud tiene un destinatario (receiver)

12. **USERS → CONTACTS** (1:N bidireccional)
    - Relación bidireccional: cuando se acepta una solicitud se crean 2 registros
    - Un usuario puede tener múltiples contactos
    - Cada contacto es una conexión confirmada

### **Relaciones Sistema de Comunidades**

13. **USERS → COMMUNITIES** (1:N como creator)
    - Un usuario puede crear múltiples comunidades
    - Cada comunidad tiene un creador

14. **USERS → COMMUNITY_REQUESTS** (1:N)
    - Un usuario puede solicitar unirse a múltiples comunidades
    - Cada solicitud pertenece a un usuario

15. **COMMUNITIES → COMMUNITY_REQUESTS** (1:N)
    - Una comunidad puede recibir múltiples solicitudes
    - Cada solicitud es para una comunidad específica

16. **USERS → COMMUNITY_INVITATIONS** (1:N como inviter)
    - Un usuario puede invitar a otros a múltiples comunidades
    - Cada invitación tiene un usuario que invita

17. **USERS → COMMUNITY_INVITATIONS** (1:N como invited)
    - Un usuario puede ser invitado a múltiples comunidades
    - Cada invitación tiene un usuario invitado

18. **COMMUNITIES → COMMUNITY_INVITATIONS** (1:N)
    - Una comunidad puede tener múltiples invitaciones
    - Cada invitación es para una comunidad específica

19. **COMMUNITIES → POSTS** (1:N opcional)
    - Una comunidad puede tener múltiples posts
    - Los posts pueden ser independientes (community_id = null)

### **Relaciones Sistema de Compartir**

20. **USERS → SHARES** (1:N)
    - Un usuario puede compartir múltiples posts
    - Cada compartir pertenece a un usuario

21. **POSTS → SHARES** (1:N)
    - Un post puede ser compartido múltiples veces
    - Cada compartir referencia a un post específico

22. **SHARES → COMMENTS** (1:N)
    - Un share puede tener múltiples comentarios
    - Los comentarios pueden ser de posts o shares

23. **SHARES → REACTIONS** (1:N)
    - Un share puede tener múltiples reacciones
    - Las reacciones pueden ser de posts, replies o shares

## 📋 Características del Modelo

### **Estrategia de Perfiles Actualizada**

- **Personas**: Datos directamente en tabla `users` (sin tabla separada)
- **Empresas/Parques**: Perfil unificado en `business_profiles`
- **Campos opcionales**: `phone`, `avatar_url`, `banner_url` opcionales
- **Campo eliminado**: `dni` removido completamente
- **Nombres flexibles**: `first_name` y `last_name` nullable para empresas
- **Soft delete**: Campo `is_deleted` en `users` y `business_profiles`

### **Datos de Personas en Users**

Los usuarios con rol "persona" almacenan sus datos específicos directamente en la tabla `users`:

- `province` - Provincia
- `city` - Ciudad
- `industry` - Industria
- `company` - Empresa donde trabaja
- `industrial_sectors` - Sectores industriales (JSON)

### **Sistema Social**

- **Soft Delete**: Todos los posts, comentarios y reacciones usan soft delete
- **Visibilidad**: Posts pueden ser públicos, privados o solo para conexiones
- **Reacciones**: 5 tipos disponibles (like, love, laugh, angry, sad)
- **Jerarquía**: Posts → Comments → Replies → Reply Reactions
- **Índices optimizados**:
  - `reactions`: (post_id, user_id) para performance
  - `reply_reactions`: unique (reply_id, user_id) para constraint
- **Default Scopes**: Excluyen automáticamente registros eliminados

### **Sistema de Contactos**

- **Solicitudes**: Estados pending, accepted, rejected
- **Relación bidireccional**: Al aceptar solicitud se crean 2 registros en `contacts`
- **Prevención duplicados**: Constraint único (sender_id, receiver_id)
- **Mensaje opcional**: Campo `message` en solicitudes
- **Soft delete**: Preserva historial de conexiones
- **Índices optimizados**:
  - `contact_requests`: (sender_id, receiver_id, status)
  - `contacts`: (user_id, contact_id) para búsquedas rápidas
- **Validaciones**: No auto-solicitudes, no solicitudes duplicadas

### **Seguridad**

- **UUIDs**: Identificadores únicos para usuarios y contenido
- **Contraseñas hasheadas**: bcrypt con 12 rounds
- **Tokens seguros**: Hash de tokens con expiración
- **Refresh Tokens**: JWT ID único (jti) con revocación
- **Emails únicos**: Validación de unicidad
- **Autorización**: Solo autores pueden editar/eliminar su contenido
- **Avatar seguro**: URLs almacenadas, archivos en S3
- **Token rotation**: Refresh tokens hasheados y con expiración

### **Timestamps**

- Todas las tablas tienen `created_at` y `updated_at`
- Formato underscored para compatibilidad

## 🎯 Tipos de Usuario

| Rol                 | Descripción        | Datos de Perfil          |
| ------------------- | ------------------ | ------------------------ |
| `persona`           | Usuario individual | Datos en tabla `users`   |
| `empresa`           | Entidad comercial  | `business_profiles`      |
| `parque_industrial` | Parque industrial  | `business_profiles`      |
| `super_admin`       | Administrador      | Datos básicos en `users` |

## ⚠️ Cambios Importantes

### **Modelo Simplificado**

1. **Sin DNI**: Campo `dni` eliminado completamente
2. **Teléfono opcional**: Campo `phone` ahora permite NULL
3. **Avatar integrado**: Campo `avatar_url` en tabla `users`
4. **Banner agregado**: Campo `banner_url` en tabla `users`
5. **Perfiles simplificados**: Removido `business_name` y `logo_url` de `business_profiles`
6. **Nombres flexibles**: `first_name` y `last_name` nullable para empresas

### **Autenticación Mejorada**

6. **Refresh Tokens**: Tabla dedicada para manejo de sesiones JWT
7. **JWT ID único**: Campo `jti` para identificar tokens únicamente
8. **Revocación de tokens**: Campo `is_revoked` para invalidar tokens
9. **Índices de performance**: En `user_id`, `jti` y `expires_at`

### **Sistema de Contactos Agregado**

10. **Tabla contact_requests**: Gestión de solicitudes de conexión
11. **Tabla contacts**: Almacena conexiones confirmadas bidireccionales
12. **Estados de solicitud**: pending, accepted, rejected
13. **Relación bidireccional**: Dos registros por conexión aceptada
14. **Validaciones**: Previene auto-solicitudes y duplicados

### **Sistema de Comunidades Agregado**

15. **Tabla communities**: Comunidades por sector industrial
16. **Tabla community_requests**: Solicitudes para unirse a comunidades
17. **Tabla community_invitations**: Invitaciones a comunidades
18. **Posts en comunidades**: Campo `community_id` opcional en posts
19. **Gestión completa**: Crear, solicitar, invitar, aceptar/rechazar

### **Sistema de Compartir Agregado**

20. **Tabla shares**: Compartir posts con comentario opcional
21. **Visibilidad**: Los shares tienen su propia configuración de visibilidad
22. **Comentarios en shares**: Los shares pueden recibir comentarios
23. **Reacciones en shares**: Los shares pueden recibir reacciones
24. **Soft delete**: Preserva historial de compartidos
25. **Múltiples shares**: Un usuario puede compartir el mismo post múltiples veces

### **Validaciones Actualizadas**

15. **Registro personas**: Solo requiere `email`, `password`, `firstName`, `lastName`, `roleKey`
16. **Registro empresas**: Requiere `businessName`, `representative`, `province`, `locality`, `address`, `industry`
17. **Contactos**: Validación UUID, prevención auto-solicitudes, estados válidos
12. **Validaciones personalizadas**: Sin dependencia de express-validator
13. **Archivos opcionales**: `logoFile` y `statuteFile` en base64 para empresas

### **Sistema Social**

13. **Soft Delete**: Nada se elimina físicamente, solo se marca como eliminado
14. **Índices optimizados**:
    - `reactions`: (post_id, user_id) para performance (no único)
    - `reply_reactions`: unique (reply_id, user_id) para constraint
15. **Jerarquía de contenido**: Posts pueden tener comentarios, comentarios pueden tener respuestas
16. **Visibilidad**: Los posts privados solo son visibles para el autor
17. **Paginación**: Todos los listados soportan paginación para scroll infinito
18. **Default Scopes**: Automáticamente excluyen registros con `is_deleted: true`

### **Gestión de Archivos**

19. **AWS S3**: Almacenamiento de avatars, banners, logos y documentos
20. **Base64 upload**: Archivos se envían como base64 y se suben a S3
21. **URLs públicas**: URLs almacenadas con ACL public-read
22. **Tipos permitidos**: JPG, PNG, WEBP (imágenes), PDF (documentos)
23. **Límite de tamaño**: 100MB máximo por archivo

## 📊 Índices y Performance

### **Índices Principales**

- **users**: `email` (unique), `role_id`, `is_deleted`, `email_verified`
- **business_profiles**: `user_id` (unique), `is_deleted`
- **user_tokens**: `user_id`, `type`, `expires_at`
- **refresh_tokens**: `user_id`, `jti` (unique), `expires_at`, `is_revoked`
- **posts**: `user_id`, `community_id`, `visibility`, `is_deleted`, `created_at`
- **comments**: `post_id`, `user_id`, `is_deleted`
- **reactions**: `(post_id, user_id)` composite, `is_deleted`
- **replies**: `comment_id`, `user_id`, `is_deleted`
- **reply_reactions**: `(reply_id, user_id)` unique composite, `is_deleted`
- **contact_requests**: `(sender_id, receiver_id)` unique composite, `status`
- **contacts**: `(user_id, contact_id)`, `is_deleted`
- **communities**: `creator_id`, `sector`, `is_active`, `name`
- **community_requests**: `user_id`, `community_id`, `status`
- **community_invitations**: `community_id`, `inviter_id`, `invited_id`, `status`
- **shares**: `user_id`, `post_id`, `is_deleted`, `created_at`

### **Default Scopes**

Todas las tablas del sistema social tienen default scope que excluye registros eliminados:

```sql
WHERE is_deleted = false
```

### **Constraints Únicos**

- **users.email**: Previene emails duplicados
- **business_profiles.user_id**: Un usuario, un perfil empresarial
- **refresh_tokens.jti**: JWT ID único para cada token
- **reply_reactions.(reply_id, user_id)**: Un usuario, una reacción por respuesta

## 🔄 Flujos de Datos

### **Registro de Usuario**

```
1. Datos básicos → Validación → Tabla users
2. Si es empresa/parque → Crear business_profile
3. Generar token verificación → Enviar email
4. Usuario verifica → Activar cuenta
5. Avatar/Logo → Upload S3 → Actualizar avatar_url/logo_url
```

### **Autenticación JWT**

```
1. Login → Generar access + refresh token → Guardar refresh en BD
2. Refresh → Validar token → Generar nuevos tokens → Revocar anterior
3. Logout → Revocar refresh token → Limpiar cookies
4. Expiración → Auto-refresh en frontend con refresh token
```

### **Gestión de Perfil**

```
1. Obtener perfil → Combinar datos users + business_profile
2. Actualizar → Validar → Actualizar tablas correspondientes
3. Cambiar avatar → Upload S3 → Actualizar avatar_url
4. Cambiar contraseña → Verificar actual → Hash nueva
```

### **Sistema Social**

```
1. Crear post → Validar → Guardar con soft delete
2. Comentar → Validar → Asociar a post
3. Responder comentario → Validar → Asociar a comment
4. Reaccionar → Validar → Crear/actualizar (índice optimizado)
5. Reaccionar respuesta → Validar → Crear/actualizar reply_reaction
6. Feed → Filtrar por visibilidad → Paginar → Incluir reacciones
7. Soft Delete → Marcar is_deleted → Excluir de queries por default
8. Buscar usuarios → Filtrar por rol/término → Paginar
```

## 📊 Métricas del Modelo

### **Tablas Principales**: 13

- **Core**: `roles`, `users`, `business_profiles`, `user_tokens`, `refresh_tokens`
- **Social**: `posts`, `comments`, `reactions`, `replies`, `reply_reactions`, `shares`
- **Contactos**: `contact_requests`, `contacts`
- **Comunidades**: `communities`, `community_requests`, `community_invitations`

### **Relaciones**: 21

- 4 relaciones principales (roles, perfiles, tokens, refresh)
- 9 relaciones del sistema social
- 4 relaciones del sistema de contactos
- 6 relaciones del sistema de comunidades
- 2 relaciones del sistema de compartir

### **Constraints Únicos**: 6

- `users.email`
- `business_profiles.user_id`
- `refresh_tokens.jti`
- `reactions.(post_id, user_id)` - permite múltiples reacciones del mismo usuario
- `reply_reactions.(reply_id, user_id)` - única reacción por usuario por respuesta
- Shares permiten múltiples compartidos del mismo post por el mismo usuario
- `contact_requests.(sender_id, receiver_id)` - previene solicitudes duplicadas

### **Soft Delete**: 12 tablas

- **Core**: `users`, `business_profiles`
- **Social**: `posts`, `comments`, `reactions`, `replies`, `shares`
- **Contactos**: `contact_requests`, `contacts`
- **Comunidades**: `community_requests`, `community_invitations`
