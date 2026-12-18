# 🏢 APIA - Sistema Completo de Comunidades

## 📋 **Índice**
- [Arquitectura del Sistema](#-arquitectura-del-sistema)
- [Base de Datos](#-base-de-datos)
- [Modelos y Relaciones](#-modelos-y-relaciones)
- [Lógica de Negocio](#-lógica-de-negocio)
- [Endpoints API](#-endpoints-api)
- [Flujos de Usuario](#-flujos-de-usuario)
- [Validaciones y Permisos](#-validaciones-y-permisos)
- [Códigos de Error](#-códigos-de-error)
- [Testing](#-testing)

---

## 🏗️ **Arquitectura del Sistema**

### **Concepto General**
El sistema de comunidades de APIA permite a empresas y parques industriales crear espacios colaborativos donde pueden:
- Conectar con profesionales y otras empresas
- Compartir contenido especializado
- Gestionar miembros y administradores
- Facilitar networking sectorial

### **🔒 Restricción por Plan de Pago**
- **GRATUITO**: ❌ Sin acceso a comunidades
- **BÁSICO**: ✅ Acceso completo a comunidades
- **FULL**: ✅ Acceso completo a comunidades

**Middleware:** `requireCommunityAccess` - Requiere plan BÁSICO o FULL

### **Roles del Sistema**
- **Creador**: Empresa/Parque que crea la comunidad (control total)
- **Administrador**: Usuario promovido por el creador (gestión operativa)
- **Miembro**: Usuario aprobado en la comunidad (participación)
- **Solicitante**: Usuario que pidió unirse (estado pendiente)

### **Flujos Principales**
1. **Creación**: Empresa crea comunidad → Se convierte en creador
2. **Unión**: Usuario solicita → Creador/Admin aprueba → Se convierte en miembro
3. **Invitación**: Creador/Admin invita → Usuario acepta → Se convierte en miembro
4. **Administración**: Creador promueve miembro → Se convierte en administrador

---

## 🗄️ **Base de Datos**

### **T### **Tabla: communities**
```sql
CREATE TABLE communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    bio TEXT,
    sector VARCHAR(100),
    avatar_url TEXT,
    banner_url TEXT,
    creator_id UUID NOT NULL REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_communities_creator_id ON communities(creator_id);
CREATE INDEX idx_communities_sector ON communities(sector);
CREATE INDEX idx_communities_is_active ON communities(is_active);
CREATE INDEX idx_communities_name ON communities USING gin(to_tsvector('spanish', name));
```

### **Tabla: community_requests** (Solicitudes de unión)
```sql
CREATE TABLE community_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    status community_request_status DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(community_id, user_id)
);

-- Enum para estados
CREATE TYPE community_request_status AS ENUM ('pending', 'approved', 'rejected');

-- Índices
CREATE INDEX idx_community_requests_community_id ON community_requests(community_id);
CREATE INDEX idx_community_requests_user_id ON community_requests(user_id);
CREATE INDEX idx_community_requests_status ON community_requests(status);
```

### **Tabla: community_invitations** (Invitaciones)
```sql
CREATE TABLE community_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    inviter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invitee_email VARCHAR(255) NOT NULL,
    token VARCHAR(255) UNIQUE NOT NULL,
    status community_invitation_status DEFAULT 'pending',
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enum para estados
CREATE TYPE community_invitation_status AS ENUM ('pending', 'accepted', 'rejected', 'expired', 'cancelled');

-- Índices
CREATE INDEX idx_community_invitations_community_id ON community_invitations(community_id);
CREATE INDEX idx_community_invitations_invitee_email ON community_invitations(invitee_email);
CREATE INDEX idx_community_invitations_token ON community_invitations(token);
CREATE INDEX idx_community_invitations_status ON community_invitations(status);
CREATE INDEX idx_community_invitations_expires_at ON community_invitations(expires_at);
```

### **Tabla: community_admins** (Administradores)
```sql
CREATE TABLE community_admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status community_admin_status DEFAULT 'accepted',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(community_id, user_id)
);

-- Enum para estados (preparado para futuras invitaciones de admin)
CREATE TYPE community_admin_status AS ENUM ('pending', 'accepted', 'rejected');

-- Índices
CREATE INDEX idx_community_admins_community_id ON community_admins(community_id);
CREATE INDEX idx_community_admins_user_id ON community_admins(user_id);
CREATE INDEX idx_community_admins_status ON community_admins(status);
```

### **Diagrama de Relaciones**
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

---

## 📊 **Modelos y Relaciones**

### **Modelo Community**
```javascript
// models/community.js
const Community = sequelize.define('Community', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            len: [1, 255],
            notEmpty: true
        }
    },
    bio: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 1000]
        }
    },
    sector: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    avatarUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'avatar_url'
    },
    bannerUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'banner_url'
    },
    creatorId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'creator_id'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    }
}, {
    tableName: 'communities',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isActive: true }
    },
    scopes: {
        includeDeleted: {
            where: {}
        }
    }
});
```

### **Modelo CommunityRequest**
```javascript
// models/communityRequest.js
const CommunityRequest = sequelize.define('CommunityRequest', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    communityId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'community_id'
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending'
    }
}, {
    tableName: 'community_requests',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
            unique: true,
            fields: ['community_id', 'user_id']
        }
    ]
});
```

### **Relaciones entre Modelos**
```javascript
// database/manager.js - setupAssociations()

// Community associations
Community.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });
User.hasMany(Community, { foreignKey: 'creatorId', as: 'communities' });

// CommunityRequest associations
CommunityRequest.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
CommunityRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Community.hasMany(CommunityRequest, { foreignKey: 'communityId', as: 'requests' });
User.hasMany(CommunityRequest, { foreignKey: 'userId', as: 'communityRequests' });

// CommunityInvitation associations
CommunityInvitation.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
Community.hasMany(CommunityInvitation, { foreignKey: 'communityId', as: 'invitations' });

// CommunityAdmin associations
CommunityAdmin.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
CommunityAdmin.belongsTo(User, { foreignKey: 'userId', as: 'user' });
CommunityAdmin.belongsTo(User, { foreignKey: 'invitedBy', as: 'inviter' });
Community.hasMany(CommunityAdmin, { foreignKey: 'communityId', as: 'admins' });
User.hasMany(CommunityAdmin, { foreignKey: 'userId', as: 'adminRoles' });

// Post associations (comunidades pueden tener posts)
Post.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
Community.hasMany(Post, { foreignKey: 'communityId', as: 'posts' });
```mmunityAdmin, { foreignKey: 'userId', as: 'adminRoles' });

// Post associations (comunidades pueden tener posts)
Post.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
Community.hasMany(Post, { foreignKey: 'communityId', as: 'posts' });
```

---

## 🧠 **Lógica de Negocio**

### **Reglas de Creación**
- Solo usuarios con rol `empresa` o `parque_industrial` pueden crear comunidades
- El creador automáticamente tiene todos los permisos
- Nombre de comunidad debe ser único (validación a nivel aplicación)
- Avatar y banner son opcionales (se suben a AWS S3)

### **Sistema de Membresía**
```javascript
// Estados posibles de un usuario en una comunidad:
// 1. 'none' - No tiene relación con la comunidad
// 2. 'pending' - Solicitó unirse, esperando aprobación
// 3. 'approved' - Miembro activo de la comunidad
// 4. 'rejected' - Solicitud rechazada
// 5. 'creator' - Creador de la comunidad
// 6. 'admin' - Administrador de la comunidad

// Lógica de verificación:
async getUserMembershipStatus(communityId, userId) {
    // 1. Verificar si es creador
    if (community.creatorId === userId) {
        return { status: 'creator', canLeave: false, canRequest: false };
    }
    
    // 2. Verificar si es admin
    const adminRole = await CommunityAdmin.findOne({
        where: { communityId, userId, status: 'accepted' }
    });
    if (adminRole) {
        return { status: 'admin', canLeave: true, canRequest: false };
    }
    
    // 3. Verificar solicitud de membresía
    const memberRequest = await CommunityRequest.findOne({
        where: { communityId, userId }
    });
    if (memberRequest) {
        return {
            status: memberRequest.status,
            canLeave: memberRequest.status === 'approved',
            canRequest: false,
            requestId: memberRequest.id
        };
    }
    
    // 4. Sin relación
    return { status: 'none', canLeave: false, canRequest: true };
}
```

### **Sistema de Permisos**
```javascript
// Matriz de permisos por acción:
const PERMISSIONS = {
    // Gestión básica
    'update_community': ['creator', 'admin'],
    'delete_community': ['creator'], // Solo creador
    'change_avatar': ['creator', 'admin'],
    'change_banner': ['creator', 'admin'],
    
    // Gestión de miembros
    'approve_requests': ['creator', 'admin'],
    'reject_requests': ['creator', 'admin'],
    'remove_members': ['creator', 'admin'],
    'invite_users': ['creator', 'admin'],
    
    // Gestión de administradores
    'view_admins': ['creator', 'admin'],
    'promote_admin': ['creator'], // Solo creador
    'demote_admin': ['creator'], // Solo creador
    
    // Visualización
    'view_requests': ['creator', 'admin'],
    'view_stats': ['creator', 'admin']
};

// Validación de permisos
async _validateAdminPermissions(communityId, userId) {
    const community = await Community.findByPk(communityId);
    if (!community) {
        throw new Error('Community not found');
    }
    
    // Si es el creador, tiene todos los permisos
    if (community.creatorId === userId) {
        return { role: 'creator', permissions: 'all' };
    }
    
    // Verificar si es admin
    const adminRole = await CommunityAdmin.findOne({
        where: { communityId, userId, status: 'accepted' }
    });
    
    if (adminRole) {
        return { role: 'admin', permissions: PERMISSIONS };
    }
    
    throw new Error('Only community creator or admins can perform this action');
}
```

### **Sistema de Invitaciones**
```javascript
// Flujo de invitaciones:
// 1. Creador/Admin invita usuario por ID
// 2. Se genera token único con expiración (7 días)
// 3. Se envía email con link de aceptación
// 4. Usuario puede aceptar/rechazar desde email o app
// 5. Si acepta, se crea CommunityRequest con status 'approved'

// Validaciones:
// - Usuario no puede estar ya en la comunidad
// - Usuario no puede tener invitación pendiente
// - Token debe ser válido y no expirado
// - Solo un token activo por usuario por comunidad

async createInvitation(communityId, inviterId, inviteeUserId) {
    // Validar permisos
    await this._validateAdminPermissions(communityId, inviterId);
    
    // Validar que usuario no esté ya en comunidad
    const existingRequest = await CommunityRequest.findOne({
        where: { communityId, userId: inviteeUserId }
    });
    if (existingRequest) {
        throw new Error('User is already a member or has a pending request');
    }
    
    // Validar que no tenga invitación pendiente
    const existingInvitation = await CommunityInvitation.findOne({
        where: {
            communityId,
            inviteeEmail: inviteeUser.email,
            status: 'pending',
            expiresAt: { [Op.gt]: new Date() }
        }
    });
    if (existingInvitation) {
        throw new Error('User already has a pending invitation');
    }
    
    // Crear invitación
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días
    
    const invitation = await CommunityInvitation.create({
        communityId,
        inviterId,
        inviteeEmail: inviteeUser.email,
        token,
        expiresAt
    });
    
    // Enviar email
    await emailService.sendCommunityInvitation(
        inviteeUser.email,
        token,
        community.name,
        inviterName
    );
    
    return invitation;
}
```

---

## 🚀 **Endpoints API**

### **Gestión Básica de Comunidades**

#### **POST /communities**
Crear nueva comunidad

**Permisos:** Autenticación + Rol empresa/parque_industrial + Plan BÁSICO o FULL

**Request:**
```json
{
  "name": "Comunidad Tech Argentina",
  "bio": "Comunidad para profesionales de tecnología",
  "sector": "Tecnología",
  "avatarUrl": "data:image/jpeg;base64,/9j/4AAQ...", // Opcional
  "bannerUrl": "data:image/jpeg;base64,/9j/4AAQ..."  // Opcional
}
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "name": "Comunidad Tech Argentina",
  "bio": "Comunidad para profesionales de tecnología",
  "sector": "Tecnología",
  "avatarUrl": "https://bucket.s3.amazonaws.com/communities/avatar.jpg",
  "bannerUrl": "https://bucket.s3.amazonaws.com/communities/banner.jpg",
  "isActive": true,
  "creatorId": "550e8400-e29b-41d4-a716-446655440002",
  "created_at": "2024-01-15T10:30:00Z",
  "creator": {
    "id": "550e8400-e29b-41d4-a716-446655440002",
    "firstName": "Tech Corp SA",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg",
    "role": { "key": "empresa" }
  }
}
```

#### **GET /communities**
Listar todas las comunidades públicas

**Permisos:** Público (sin restricción de plan)

**Query Parameters:**
- `page` (number): Página (default: 1)
- `limit` (number): Límite por página (default: 10, max: 100)
- `sector` (string): Filtrar por sector
- `search` (string): Buscar en nombre/bio

**Response 200:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "name": "Comunidad Tech Argentina",
      "bio": "Comunidad para profesionales de tecnología",
      "sector": "Tecnología",
      "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg",
      "membersCount": 25,
      "creator": {
        "id": "550e8400-e29b-41d4-a716-446655440002",
        "firstName": "Tech Corp SA",
        "role": { "key": "empresa" }
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

#### **GET /communities/:id**
Obtener detalles de una comunidad específica

**Permisos:** Público (sin restricción de plan)

#### **PATCH /communities/:id**
Actualizar datos de la comunidad

**Permisos:** Autenticación + Ser creador o administrador + Plan BÁSICO o FULL

#### **DELETE /communities/:id**
Eliminar comunidad (soft delete)

**Permisos:** Autenticación + Ser creador únicamente + Plan BÁSICO o FULL

### **Gestión de Miembros**

#### **GET /communities/:id/members**
Ver todos los miembros de la comunidad

**Permisos:** Público (sin restricción de plan)

**Response 200:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440002",
      "firstName": "Tech Corp SA",
      "lastName": null,
      "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg",
      "bio": "Empresa de tecnología",
      "province": "Buenos Aires",
      "city": "CABA",
      "industry": "Tecnología",
      "role": "creator",
      "joinedAt": "2024-01-15T10:30:00Z"
    },
    {
      "id": "550e8400-e29b-41d4-a716-446655440003",
      "firstName": "Juan",
      "lastName": "Pérez",
      "avatarUrl": "https://bucket.s3.amazonaws.com/avatar2.jpg",
      "bio": "Desarrollador Full Stack",
      "province": "Buenos Aires",
      "city": "La Plata",
      "industry": "Tecnología",
      "role": "member",
      "joinedAt": "2024-01-20T14:15:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  },
  "membersCount": 25
}
```

#### **GET /communities/:id/membership-status**
Ver mi estado en la comunidad

**Permisos:** Autenticación + Plan BÁSICO o FULL

**Response 200:**
```json
{
  "status": "approved", // "creator", "approved", "pending", "rejected", "none"
  "canLeave": true,
  "canRequest": false,
  "requestId": "550e8400-e29b-41d4-a716-446655440004" // Si existe
}
```

### **Gestión de Administradores**

#### **GET /communities/:id/admins**
Ver todos los administradores de la comunidad

**Permisos:** Autenticación + Ser creador o administrador + Plan BÁSICO o FULL

#### **PATCH /communities/:id/admins/:userId**
Cambiar rol de usuario en la comunidad

**Permisos:** Autenticación + Ser creador únicamente + Plan BÁSICO o FULL

**Request:**
```json
{
  "role": "admin" // o "member"
}
```

**Response 200 (Promover a Admin):**
```json
{
  "message": "User promoted to admin successfully",
  "userId": "550e8400-e29b-41d4-a716-446655440003",
  "newRole": "admin"
}
```

### **Sistema de Solicitudes**

#### **POST /communities/:id/request**
Solicitar unirse a una comunidad

**Permisos:** Autenticación + Plan BÁSICO o FULL

#### **PUT /communities/requests/:requestId**
Aprobar/rechazar solicitud de unión

**Permisos:** Autenticación + Ser creador o administrador + Plan BÁSICO o FULL

### **Sistema de Invitaciones**

#### **POST /communities/:id/invite/:userId**
Invitar usuario a la comunidad

**Permisos:** Autenticación + Ser creador o administrador + Plan BÁSICO o FULL

#### **POST /communities/invitations/:token/accept**
Aceptar invitación

**Permisos:** Autenticación + Plan BÁSICO o FULL

---

## 🔄 **Flujos de Usuario**

### **Flujo 1: Creación de Comunidad**
```mermaid
sequenceDiagram
    participant U as Usuario Empresa
    participant API as API Backend
    participant DB as Database
    participant S3 as AWS S3
    participant Email as Email Service

    U->>API: POST /communities
    API->>API: Validar rol empresa/parque
    API->>S3: Upload avatar/banner (si existe)
    API->>DB: Crear comunidad
    API->>U: Respuesta con comunidad creada
```

### **Flujo 2: Solicitud de Unión**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant C as Creador/Admin

    U->>API: POST /communities/:id/request
    API->>DB: Crear community_request (status: pending)
    API->>Email: Notificar a creador
    API->>U: Confirmación solicitud enviada
    
    C->>API: PUT /requests/:requestId (status: approved)
    API->>DB: Actualizar status a approved
    API->>Email: Notificar aceptación a usuario
    API->>C: Confirmación aprobación
```

### **Flujo 3: Sistema de Invitaciones**
```mermaid
sequenceDiagram
    participant C as Creador/Admin
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant U as Usuario Invitado

    C->>API: POST /communities/:id/invite/:userId
    API->>DB: Crear community_invitation
    API->>Email: Enviar email con token
    API->>C: Confirmación invitación enviada
    
    U->>API: POST /invitations/:token/accept
    API->>DB: Crear community_request (status: approved)
    API->>DB: Marcar invitation como accepted
    API->>U: Confirmación unión a comunidad
```

### **Flujo 4: Gestión de Administradores**
```mermaid
sequenceDiagram
    participant C as Creador
    participant API as API Backend
    participant DB as Database
    participant A as Nuevo Admin

    C->>API: PATCH /communities/:id/admins/:userId (role: admin)
    API->>DB: Verificar que usuario es miembro
    API->>DB: Crear community_admin (status: accepted)
    API->>C: Confirmación promoción
    
    Note over A: Usuario ahora tiene permisos de admin
    
    A->>API: PUT /requests/:requestId (aprobar solicitud)
    API->>DB: Actualizar solicitud
    API->>A: Operación exitosa
```

---

## 🔒 **Validaciones y Permisos**

### **Validaciones de Entrada**

#### **Creación de Comunidad**
```javascript
// validators/communityValidators.js
export const validateCreateCommunity = (req, res, next) => {
    const { name, bio, sector } = req.body;
    const errors = [];

    // Nombre requerido
    if (!name) {
        errors.push('Community name is required');
    } else if (!isValidLength(name, 1, 255)) {
        errors.push('Community name must be between 1 and 255 characters');
    }

    // Bio opcional pero con límite
    if (bio && !isValidLength(bio, 0, 1000)) {
        errors.push('Bio must be between 0 and 1000 characters');
    }

    // Sector opcional pero con límite
    if (sector && !isValidLength(sector, 1, 100)) {
        errors.push('Sector must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
```

#### **Validación de Archivos**
```javascript
// Validación de avatar/banner
export const validateCommunityAvatarUpload = (req, res, next) => {
    const { avatarFile } = req.body;
    const errors = [];

    if (!avatarFile) {
        errors.push('Avatar file is required');
    } else if (typeof avatarFile !== 'string') {
        errors.push('Avatar file must be base64 string');
    } else if (!avatarFile.startsWith('data:image/')) {
        errors.push('Avatar file must be a valid image data URL');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
```

### **Sistema de Autorización**

#### **Middleware de Permisos**
```javascript
// middlewares/communityAuth.js
export const requireCommunityAdmin = async (req, res, next) => {
    try {
        const { id: communityId } = req.params;
        const { userId } = req.user;

        const community = await Community.findByPk(communityId);
        if (!community) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Community not found'
            });
        }

        // Verificar si es creador
        if (community.creatorId === userId) {
            req.userRole = 'creator';
            return next();
        }

        // Verificar si es admin
        const adminRole = await CommunityAdmin.findOne({
            where: { communityId, userId, status: 'accepted' }
        });

        if (adminRole) {
            req.userRole = 'admin';
            return next();
        }

        return res.status(403).json({
            error: 'Forbidden',
            message: 'Only community creator or admins can perform this action'
        });
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authorization check failed'
        });
    }
};

export const requireCommunityCreator = async (req, res, next) => {
    try {
        const { id: communityId } = req.params;
        const { userId } = req.user;

        const community = await Community.findByPk(communityId);
        if (!community) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Community not found'
            });
        }

        if (community.creatorId !== userId) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Only community creator can perform this action'
            });
        }

        req.userRole = 'creator';
        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authorization check failed'
        });
    }
};
```

### **Validación de Plan de Pago**

#### **Middleware de Control de Acceso**
```javascript
// middlewares/planAccess.js
export const requireCommunityAccess = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);
        
        if (!hasFeatureAccess(userPlan, 'communities')) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Community access requires BÁSICO or FULL plan',
                requiredPlan: 'BASICO',
                currentPlan: userPlan
            });
        }
        
        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Plan verification failed'
        });
    }
};
```

#### **Aplicación en Rutas**
```javascript
// routes/communityRoutes.js

// Crear comunidad - Requiere BÁSICO+
router.post('/communities', 
    authenticateToken, 
    requireRole(['empresa', 'parque_industrial']),
    requireCommunityAccess,  // ← Middleware de plan
    validateCreateCommunity,
    communityController.createCommunity
);

// Solicitar unirse - Requiere BÁSICO+
router.post('/communities/:id/request', 
    authenticateToken,
    requireCommunityAccess,  // ← Middleware de plan
    validateUUIDParam('id'),
    communityController.requestJoinCommunity
);
```

### **Validaciones de Lógica de Negocio**

#### **Prevención de Duplicados**
```javascript
// En communityService.js
async requestJoinCommunity(communityId, userId, message = null) {
    // Verificar que no sea el creador
    if (community.creatorId === userId) {
        throw new Error('Cannot request to join your own community');
    }

    // Verificar que no tenga solicitud existente
    const existingRequest = await CommunityRequest.findOne({
        where: { communityId, userId }
    });
    if (existingRequest) {
        throw new Error('Request already exists');
    }

    // Verificar que no sea ya administrador
    const existingAdmin = await CommunityAdmin.findOne({
        where: { communityId, userId, status: 'accepted' }
    });
    if (existingAdmin) {
        throw new Error('User is already an admin of this community');
    }

    // Crear solicitud
    const request = await CommunityRequest.create({
        communityId,
        userId,
        message
    });

    return request;
}
```

---

## ❌ **Códigos de Error**

### **400 Bad Request**
```json
{
  "error": "Bad Request",
  "message": "Invalid ID format"
}
```

### **401 Unauthorized**
```json
{
  "error": "Unauthorized",
  "message": "Authentication required"
}
```

### **403 Forbidden**
```json
{
  "error": "Forbidden",
  "message": "Only community creator or admins can perform this action"
}
```

### **403 Forbidden - Plan de Pago**
```json
{
  "error": "Forbidden",
  "message": "Community access requires BÁSICO or FULL plan",
  "requiredPlan": "BASICO",
  "currentPlan": "GRATUITO"
}
```

### **404 Not Found**
```json
{
  "error": "Not Found",
  "message": "Community not found"
}
```

### **409 Conflict**
```json
{
  "error": "Conflict",
  "message": "Request already exists"
}
```

### **422 Validation Error**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "Community name is required",
    "Bio must be between 0 and 1000 characters"
  ]
}
```

### **Errores Específicos del Dominio**
```javascript
// utils/errorHandler.js - Manejo específico de comunidades
export const globalErrorHandler = (err, req, res, next) => {
    // Errores específicos de comunidades
    if (err.message === 'Only companies and industrial parks can create communities') {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Only companies and industrial parks can create communities'
        });
    }

    if (err.message === 'Community access requires BÁSICO or FULL plan') {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Community access requires BÁSICO or FULL plan',
            requiredPlan: 'BASICO'
        });
    }

    if (err.message === 'Cannot request to join your own community') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Cannot request to join your own community'
        });
    }

    if (err.message === 'Request already exists') {
        return res.status(409).json({
            error: 'Conflict',
            message: 'Request already exists'
        });
    }

    if (err.message === 'User must be a community member first') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'User must be a community member first'
        });
    }

    if (err.message === 'Invalid or expired invitation') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid or expired invitation'
        });
    }

    // Error genérico
    res.status(500).json({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred'
    });
};
```

---

## 🧪 **Testing**

### **Tests de Integración**

#### **Creación de Comunidad**
```javascript
// tests/integration/communities.test.js
describe('POST /communities', () => {
    it('should create community successfully for empresa role', async () => {
        const userData = {
            name: 'Test Community',
            bio: 'Test description',
            sector: 'Technology'
        };

        const response = await request(app)
            .post('/api/v1/communities')
            .set('Authorization', `Bearer ${empresaToken}`)
            .send(userData)
            .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.name).toBe(userData.name);
        expect(response.body.creatorId).toBe(empresaUserId);
    });

    it('should reject creation for persona role', async () => {
        const userData = {
            name: 'Test Community',
            bio: 'Test description'
        };

        const response = await request(app)
            .post('/api/v1/communities')
            .set('Authorization', `Bearer ${personaToken}`)
            .send(userData)
            .expect(403);

        expect(response.body.message).toBe('Only companies and industrial parks can create communities');
    });

    it('should reject creation for GRATUITO plan', async () => {
        const userData = {
            name: 'Test Community',
            bio: 'Test description'
        };

        const response = await request(app)
            .post('/api/v1/communities')
            .set('Authorization', `Bearer ${empresaGratuitoToken}`)
            .send(userData)
            .expect(403);

        expect(response.body.message).toBe('Community access requires BÁSICO or FULL plan');
        expect(response.body.requiredPlan).toBe('BASICO');
        expect(response.body.currentPlan).toBe('GRATUITO');
    });
});
```

#### **Sistema de Solicitudes**
```javascript
describe('Community Requests Flow', () => {
    it('should handle complete request flow', async () => {
        // 1. Usuario solicita unirse
        const requestResponse = await request(app)
            .post(`/api/v1/communities/${communityId}/request`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ message: 'I want to join' })
            .expect(201);

        const requestId = requestResponse.body.id;

        // 2. Creador aprueba solicitud
        const approveResponse = await request(app)
            .put(`/api/v1/communities/requests/${requestId}`)
            .set('Authorization', `Bearer ${creatorToken}`)
            .send({ status: 'approved' })
            .expect(200);

        expect(approveResponse.body.status).toBe('approved');

        // 3. Verificar que usuario es ahora miembro
        const statusResponse = await request(app)
            .get(`/api/v1/communities/${communityId}/membership-status`)
            .set('Authorization', `Bearer ${userToken}`)
            .expect(200);

        expect(statusResponse.body.status).toBe('approved');
    });
});
```

### **Tests Unitarios**

#### **Validaciones de Negocio**
```javascript
// tests/unit/communityService.test.js
describe('CommunityService', () => {
    describe('requestJoinCommunity', () => {
        it('should prevent creator from requesting to join own community', async () => {
            await expect(
                communityService.requestJoinCommunity(communityId, creatorId, 'test message')
            ).rejects.toThrow('Cannot request to join your own community');
        });

        it('should prevent duplicate requests', async () => {
            // Crear primera solicitud
            await communityService.requestJoinCommunity(communityId, userId, 'first request');

            // Intentar crear segunda solicitud
            await expect(
                communityService.requestJoinCommunity(communityId, userId, 'second request')
            ).rejects.toThrow('Request already exists');
        });
    });

    describe('changeUserRole', () => {
        it('should promote member to admin', async () => {
            // Primero hacer al usuario miembro
            await CommunityRequest.create({
                communityId,
                userId,
                status: 'approved'
            });

            const result = await communityService.changeUserRole(
                communityId,
                userId,
                'admin',
                creatorId
            );

            expect(result.newRole).toBe('admin');
            expect(result.message).toBe('User promoted to admin successfully');
        });

        it('should prevent promoting non-member to admin', async () => {
            await expect(
                communityService.changeUserRole(communityId, userId, 'admin', creatorId)
            ).rejects.toThrow('User must be a community member first');
        });
    });
});
```

### **Tests de Performance**

#### **Carga de Miembros**
```javascript
describe('Performance Tests', () => {
    it('should handle large member lists efficiently', async () => {
        // Crear 1000 miembros
        const members = Array.from({ length: 1000 }, (_, i) => ({
            id: `user-${i}`,
            communityId,
            userId: `user-${i}`,
            status: 'approved'
        }));

        await CommunityRequest.bulkCreate(members);

        const startTime = Date.now();
        const response = await request(app)
            .get(`/api/v1/communities/${communityId}/members?limit=50`)
            .expect(200);
        const endTime = Date.now();

        expect(endTime - startTime).toBeLessThan(1000); // Menos de 1 segundo
        expect(response.body.data).toHaveLength(50);
        expect(response.body.membersCount).toBe(1001); // 1000 + creador
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema**
- **Comunidades activas**: Número de comunidades con `isActive: true`
- **Tasa de aprobación**: Solicitudes aprobadas vs rechazadas
- **Engagement**: Posts por comunidad, comentarios por post
- **Crecimiento**: Nuevas comunidades por mes
- **Retención**: Miembros activos vs miembros totales

### **Logs de Auditoría**
```javascript
// utils/auditLogger.js
export const logCommunityAction = (action, userId, communityId, details = {}) => {
    const logEntry = {
        timestamp: new Date().toISOString(),
        action,
        userId,
        communityId,
        details,
        type: 'COMMUNITY_AUDIT'
    };
    
    console.log(JSON.stringify(logEntry));
    
    // En producción, enviar a servicio de logs
    if (process.env.NODE_ENV === 'production') {
        // sendToLogService(logEntry);
    }
};

// Uso en services
await logCommunityAction('COMMUNITY_CREATED', userId, community.id, {
    name: community.name,
    sector: community.sector
});

await logCommunityAction('MEMBER_APPROVED', adminId, communityId, {
    approvedUserId: request.userId,
    requestId: request.id
});
```

---

## 🚀 **Roadmap y Mejoras Futuras**

### **Fase 2: Funcionalidades Avanzadas**
- **Moderación de contenido**: Sistema de reportes y moderación
- **Eventos**: Creación y gestión de eventos de comunidad
- **Categorías**: Organización de posts por categorías
- **Notificaciones push**: Notificaciones en tiempo real
- **Analytics**: Dashboard de métricas para creadores

### **Fase 3: Escalabilidad**
- **Búsqueda avanzada**: Elasticsearch para búsqueda de contenido
- **Cache distribuido**: Redis para mejorar performance
- **CDN**: Distribución de imágenes y archivos
- **Microservicios**: Separación de funcionalidades en servicios independientes

### **Optimizaciones Técnicas**
- **Índices de base de datos**: Optimización de queries frecuentes
- **Paginación cursor-based**: Para listas muy grandes
- **Compresión de imágenes**: Optimización automática de uploads
- **Rate limiting granular**: Límites específicos por tipo de operación

---

**Total del Sistema:** 4 tablas, 25 endpoints, 6 roles/estados, sistema completo de permisos y validaciones para gestión integral de comunidades empresariales.

## 🔗 **DOCUMENTACIÓN RELACIONADA**

- **[Permisos por Rol y Plan](../APIA-PERMISOS-DOCUMENTO.txt)** - Matriz completa de permisos
- **[Control de Acceso por Planes](./PLANES-CONTROL-ACCESO.md)** - Implementación técnica de middlewares
- **[Sistema de Roles](./ROLES-SISTEMA-COMPLETO.md)** - Roles y permisos por tipo de usuario

**🎯 SISTEMA DE COMUNIDADES - COMPLETAMENTE OPERATIVO CON CONTROL DE PLANES DE PAGO**