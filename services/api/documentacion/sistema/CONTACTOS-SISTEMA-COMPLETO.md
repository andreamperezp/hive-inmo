# 🤝 APIA - Sistema Completo de Red de Contactos

## 📋 **Índice**
- [Arquitectura del Sistema](#-arquitectura-del-sistema)
- [Base de Datos](#-base-de-datos)
- [Modelos y Relaciones](#-modelos-y-relaciones)
- [Lógica de Negocio](#-lógica-de-negocio)
- [Endpoints API](#-endpoints-api)
- [Algoritmo de Sugerencias](#-algoritmo-de-sugerencias)
- [Flujos de Usuario](#-flujos-de-usuario)
- [Validaciones y Permisos](#-validaciones-y-permisos)
- [Códigos de Error](#-códigos-de-error)
- [Testing](#-testing)

---

## 🏗️ **Arquitectura del Sistema**

### **Concepto General**
El sistema de Red de Contactos de APIA permite a los usuarios construir su red profesional mediante:
- Envío y recepción de solicitudes de contacto
- Gestión de conexiones establecidas
- Descubrimiento de usuarios relevantes
- Sugerencias inteligentes basadas en sectores industriales

### **Estados de Conexión**
- **none**: Sin relación entre usuarios
- **pending_sent**: Solicitud enviada, esperando respuesta
- **pending_received**: Solicitud recibida, esperando decisión
- **connected**: Contactos confirmados mutuamente
- **rejected**: Solicitud rechazada

### **Flujos Principales**
1. **Descubrimiento**: Usuario busca/recibe sugerencias → Ve perfil
2. **Solicitud**: Usuario envía solicitud → Receptor recibe notificación
3. **Decisión**: Receptor acepta/rechaza → Se establece/termina conexión
4. **Gestión**: Usuarios pueden eliminar contactos existentes

---

## 🗄️ **Base de Datos**

### **Tabla: contact_requests** (Solicitudes)
```sql
CREATE TABLE contact_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status contact_request_status DEFAULT 'pending',
    message TEXT,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(sender_id, receiver_id)
);

-- Enum para estados
CREATE TYPE contact_request_status AS ENUM ('pending', 'accepted', 'rejected');

-- Índices
CREATE INDEX idx_contact_requests_sender_id ON contact_requests(sender_id);
CREATE INDEX idx_contact_requests_receiver_id ON contact_requests(receiver_id);
CREATE INDEX idx_contact_requests_status ON contact_requests(status);
CREATE INDEX idx_contact_requests_is_deleted ON contact_requests(is_deleted);

-- Constraint para prevenir auto-solicitudes
ALTER TABLE contact_requests ADD CONSTRAINT check_no_self_request 
CHECK (sender_id != receiver_id);
```

### **Tabla: contacts** (Conexiones Establecidas)
```sql
CREATE TABLE contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    connected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(user_id, contact_id)
);

-- Índices
CREATE INDEX idx_contacts_user_id ON contacts(user_id);
CREATE INDEX idx_contacts_contact_id ON contacts(contact_id);
CREATE INDEX idx_contacts_is_deleted ON contacts(is_deleted);
CREATE INDEX idx_contacts_connected_at ON contacts(connected_at);

-- Constraint para prevenir auto-contactos
ALTER TABLE contacts ADD CONSTRAINT check_no_self_contact 
CHECK (user_id != contact_id);
```

### **Diagrama de Relaciones**
```
┌─────────────────┐       ┌─────────────────┐
│     users       │       │ contact_requests│
│                 │       │                 │
│ id (PK)         │◄──────┤ sender_id (FK)  │
│ email           │       │ receiver_id(FK) │◄─┐
│ firstName       │       │ id (PK)         │  │
│ lastName        │       │ status          │  │
│ industrial_     │       │ message         │  │
│ sectors (JSONB) │       │ is_deleted      │  │
│ role_id         │       └─────────────────┘  │
└─────────────────┘                            │
         │                                     │
         │                                     │
         ▼                                     │
┌─────────────────┐                            │
│   contacts      │                            │
│                 │                            │
│ id (PK)         │                            │
│ user_id (FK)    │◄───────────────────────────┘
│ contact_id (FK) │◄───────────────────────────┐
│ connected_at    │                            │
│ is_deleted      │                            │
└─────────────────┘                            │
                                               │
┌─────────────────┐                            │
│business_profiles│                            │
│                 │                            │
│ id (PK)         │                            │
│ user_id (FK)    │◄───────────────────────────┘
│ industrial_     │
│ sectors (JSONB) │
└─────────────────┘
```

---

## 📊 **Modelos y Relaciones**

### **Modelo ContactRequest**
```javascript
// models/contactRequest.js
const ContactRequest = sequelize.define('ContactRequest', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    senderId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'sender_id',
        validate: {
            notEqualToReceiver(value) {
                if (value === this.receiverId) {
                    throw new Error('Cannot send contact request to yourself');
                }
            }
        }
    },
    receiverId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'receiver_id'
    },
    status: {
        type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
        allowNull: false,
        defaultValue: 'pending'
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'contact_requests',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    },
    scopes: {
        includeDeleted: {
            where: {}
        }
    },
    indexes: [
        {
            unique: true,
            fields: ['sender_id', 'receiver_id']
        }
    ]
});
```

### **Modelo Contact**
```javascript
// models/contact.js
const Contact = sequelize.define('Contact', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
        validate: {
            notEqualToContact(value) {
                if (value === this.contactId) {
                    throw new Error('Cannot create contact with yourself');
                }
            }
        }
    },
    contactId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'contact_id'
    },
    connectedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'connected_at'
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'contacts',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    },
    indexes: [
        {
            unique: true,
            fields: ['user_id', 'contact_id']
        }
    ]
});
```

### **Relaciones entre Modelos**
```javascript
// database/manager.js - setupAssociations()

// ContactRequest associations
ContactRequest.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
ContactRequest.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
User.hasMany(ContactRequest, { foreignKey: 'senderId', as: 'sentRequests' });
User.hasMany(ContactRequest, { foreignKey: 'receiverId', as: 'receivedRequests' });

// Contact associations
Contact.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Contact.belongsTo(User, { foreignKey: 'contactId', as: 'contact' });
User.hasMany(Contact, { foreignKey: 'userId', as: 'contacts' });

// Self-referencing many-to-many through contacts
User.belongsToMany(User, {
    through: Contact,
    as: 'connectedUsers',
    foreignKey: 'userId',
    otherKey: 'contactId'
});
```

---

## 🧠 **Lógica de Negocio**

### **Estados de Solicitud**
```javascript
// Estados posibles de una solicitud:
const REQUEST_STATES = {
    PENDING: 'pending',    // Enviada, esperando respuesta
    ACCEPTED: 'accepted',  // Aceptada, se crean contactos
    REJECTED: 'rejected'   // Rechazada, no se crean contactos
};

// Transiciones válidas:
const VALID_TRANSITIONS = {
    pending: ['accepted', 'rejected'],
    accepted: [], // Estado final
    rejected: []  // Estado final
};
```

### **Lógica de Conexiones Bidireccionales**
```javascript
// Cuando se acepta una solicitud, se crean 2 registros en contacts:
async acceptContactRequest(requestId, userId) {
    const request = await ContactRequest.findByPk(requestId, {
        include: ['sender', 'receiver']
    });

    // Validaciones
    if (!request) throw new Error('Contact request not found');
    if (request.receiverId !== userId) throw new Error('Not authorized');
    if (request.status !== 'pending') throw new Error('Request already processed');

    const transaction = await sequelize.transaction();
    
    try {
        // 1. Actualizar solicitud
        await request.update({ status: 'accepted' }, { transaction });

        // 2. Crear contactos bidireccionales
        await Contact.bulkCreate([
            {
                userId: request.senderId,
                contactId: request.receiverId,
                connectedAt: new Date()
            },
            {
                userId: request.receiverId,
                contactId: request.senderId,
                connectedAt: new Date()
            }
        ], { transaction });

        // 3. Enviar notificación al emisor
        await emailService.sendContactAccepted(
            request.sender.email,
            request.receiver.firstName
        );

        await transaction.commit();
        return request;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}
```

### **Sistema de Estado de Conexión**
```javascript
// Determinar estado entre dos usuarios:
async getConnectionStatus(userId, targetUserId) {
    // 1. Verificar si ya son contactos
    const existingContact = await Contact.findOne({
        where: { userId, contactId: targetUserId }
    });
    
    if (existingContact) {
        return {
            status: 'connected',
            connectedAt: existingContact.connectedAt
        };
    }

    // 2. Verificar solicitudes pendientes
    const [sentRequest, receivedRequest] = await Promise.all([
        ContactRequest.findOne({
            where: { senderId: userId, receiverId: targetUserId, status: 'pending' }
        }),
        ContactRequest.findOne({
            where: { senderId: targetUserId, receiverId: userId, status: 'pending' }
        })
    ]);

    if (sentRequest) {
        return {
            status: 'pending',
            type: 'sent',
            requestId: sentRequest.id
        };
    }

    if (receivedRequest) {
        return {
            status: 'pending',
            type: 'received',
            requestId: receivedRequest.id
        };
    }

    // 3. Sin relación
    return { status: 'none' };
}
```

### **Algoritmo de Sugerencias**
```javascript
// Lógica de sugerencias basada en sectores industriales:
async getContactSuggestions(userId, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;

    // 1. Obtener sectores del usuario actual
    const currentUser = await User.findByPk(userId, {
        attributes: ['industrialSectors'],
        include: [{
            model: BusinessProfile,
            as: 'businessProfile',
            attributes: ['industrialSectors'],
            required: false
        }]
    });

    const userSectors = currentUser.industrialSectors || 
                       currentUser.businessProfile?.industrialSectors || 
                       [];

    if (userSectors.length === 0) {
        return { data: [], pagination: this._buildPagination(page, limit, 0) };
    }

    // 2. Obtener IDs a excluir (contactos existentes + solicitudes)
    const [existingContacts, existingRequests] = await Promise.all([
        Contact.findAll({
            where: { userId },
            attributes: ['contactId']
        }),
        ContactRequest.findAll({
            where: {
                [Op.or]: [
                    { senderId: userId },
                    { receiverId: userId }
                ]
            },
            attributes: ['senderId', 'receiverId']
        })
    ]);

    const excludeIds = [
        userId,
        ...existingContacts.map(c => c.contactId),
        ...existingRequests.flatMap(r => [r.senderId, r.receiverId])
    ];

    // 3. Buscar usuarios con sectores similares
    const query = `
        SELECT DISTINCT u.id, u.first_name, u.last_name, u.avatar_url, 
               u.bio, u.province, u.city, u.industry, u.company, 
               u.phone, u.email_verified, r.key as role_key,
               bp.representative
        FROM users u
        INNER JOIN roles r ON u.role_id = r.id
        LEFT JOIN business_profiles bp ON u.id = bp.user_id
        WHERE u.id NOT IN (:excludeIds)
          AND u.is_active = true
          AND u.email_verified = true
          AND (
            u.industrial_sectors::jsonb ?| :userSectors
            OR bp.industrial_sectors::jsonb ?| :userSectors
          )
        ORDER BY u.created_at DESC
        LIMIT :limit OFFSET :offset
    `;

    const [users, totalCount] = await Promise.all([
        sequelize.query(query, {
            replacements: { excludeIds, userSectors, limit, offset },
            type: QueryTypes.SELECT
        }),
        sequelize.query(query.replace('SELECT DISTINCT u.id, ...', 'SELECT COUNT(DISTINCT u.id)'), {
            replacements: { excludeIds, userSectors },
            type: QueryTypes.SELECT
        })
    ]);

    return {
        data: users.map(formatContactUserResponse),
        pagination: this._buildPagination(page, limit, totalCount[0].count)
    };
}
```

---

## 🚀 **Endpoints API**

### **Gestión de Solicitudes**

#### **POST /contacts/requests**
Enviar solicitud de contacto

**Permisos:** Autenticación

**Request:**
```json
{
  "receiverId": "550e8400-e29b-41d4-a716-446655440001",
  "message": "Me gustaría conectar contigo para colaborar en proyectos tecnológicos"
}
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440010",
  "senderId": "550e8400-e29b-41d4-a716-446655440000",
  "receiverId": "550e8400-e29b-41d4-a716-446655440001",
  "status": "pending",
  "message": "Me gustaría conectar contigo para colaborar en proyectos tecnológicos",
  "createdAt": "2025-01-25T10:00:00Z",
  "sender": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "firstName": "Juan",
    "lastName": "Pérez",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/juan.jpg",
    "role": { "key": "persona" }
  },
  "receiver": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "firstName": "María",
    "lastName": "García",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/maria.jpg",
    "role": { "key": "empresa" }
  }
}
```

#### **GET /contacts/requests/received**
Ver solicitudes recibidas

**Permisos:** Autenticación

**Query Parameters:**
- `status` (string): pending/accepted/rejected
- `page` (number): Página (default: 1)
- `limit` (number): Límite (default: 10, max: 100)

**Response 200:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "senderId": "550e8400-e29b-41d4-a716-446655440001",
      "receiverId": "550e8400-e29b-41d4-a716-446655440000",
      "status": "pending",
      "message": "Me gustaría conectar contigo",
      "createdAt": "2025-01-25T10:00:00Z",
      "sender": {
        "id": "550e8400-e29b-41d4-a716-446655440001",
        "firstName": "María",
        "lastName": "García",
        "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/maria.jpg",
        "bio": "CEO de TechCorp",
        "province": "Buenos Aires",
        "city": "CABA",
        "industry": "Tecnología",
        "role": { "key": "empresa" }
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "pages": 1
  }
}
```

#### **GET /contacts/requests/sent**
Ver solicitudes enviadas

**Permisos:** Autenticación

**Query Parameters:** Mismos que `/received`

#### **PATCH /contacts/requests/:id**
Aceptar/rechazar solicitud

**Permisos:** Autenticación + Ser receptor

**Request:**
```json
{
  "status": "accepted" // o "rejected"
}
```

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440010",
  "senderId": "550e8400-e29b-41d4-a716-446655440001",
  "receiverId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "accepted",
  "message": "Me gustaría conectar contigo",
  "createdAt": "2025-01-25T10:00:00Z",
  "updatedAt": "2025-01-25T10:15:00Z",
  "sender": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "firstName": "María",
    "lastName": "García",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/maria.jpg",
    "role": { "key": "empresa" }
  }
}
```

#### **DELETE /contacts/requests/:id**
Cancelar solicitud enviada

**Permisos:** Autenticación + Ser emisor

**Response 200:**
```json
{
  "message": "Contact request cancelled successfully"
}
```

### **Gestión de Contactos**

#### **GET /contacts**
Listar contactos confirmados

**Permisos:** Autenticación

**Query Parameters:**
- `page`, `limit`

**Response 200:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "userId": "550e8400-e29b-41d4-a716-446655440000",
      "contactId": "550e8400-e29b-41d4-a716-446655440001",
      "connectedAt": "2025-01-25T10:15:00Z",
      "contact": {
        "id": "550e8400-e29b-41d4-a716-446655440001",
        "firstName": "María",
        "lastName": "García",
        "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/maria.jpg",
        "bio": "CEO de TechCorp, especializada en soluciones empresariales",
        "province": "Buenos Aires",
        "city": "CABA",
        "industry": "Tecnología",
        "company": "TechCorp SA",
        "phone": "+5491123456789",
        "emailVerified": true,
        "role": { "key": "empresa" }
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 15,
    "pages": 2
  }
}
```

#### **DELETE /contacts/:id**
Eliminar contacto

**Permisos:** Autenticación + Ser propietario de la conexión

**Response 200:**
```json
{
  "message": "Contact removed successfully"
}
```

### **Descubrimiento y Estado**

#### **GET /contacts/status/:userId**
Verificar estado de conexión

**Permisos:** Autenticación

**Response 200 - Conectados:**
```json
{
  "status": "connected",
  "connectedAt": "2025-01-25T10:15:00Z"
}
```

**Response 200 - Solicitud enviada:**
```json
{
  "status": "pending",
  "type": "sent",
  "requestId": "550e8400-e29b-41d4-a716-446655440010"
}
```

**Response 200 - Solicitud recibida:**
```json
{
  "status": "pending",
  "type": "received",
  "requestId": "550e8400-e29b-41d4-a716-446655440011"
}
```

**Response 200 - Sin relación:**
```json
{
  "status": "none"
}
```

#### **GET /contacts/suggestions**
Sugerencias inteligentes de contactos

**Permisos:** Autenticación

**Query Parameters:**
- `page`, `limit`

**Response 200:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440002",
      "firstName": "Carlos",
      "lastName": "López",
      "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/carlos.jpg",
      "bio": "Ingeniero en sistemas especializado en IA",
      "province": "Buenos Aires",
      "city": "CABA",
      "industry": "Tecnología",
      "company": "AI Solutions",
      "phone": "+5491987654321",
      "emailVerified": true,
      "role": { "key": "persona" },
      "industrialSectors": ["Tecnología", "Inteligencia Artificial"]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

#### **GET /contacts/available**
Usuarios disponibles para conectar

**Permisos:** Autenticación

**Query Parameters:** Mismos que `/suggestions`

**Response:** Misma estructura que `/suggestions` pero sin filtro de sectores

---

## 🔍 **Algoritmo de Sugerencias**

### **Lógica de Filtrado Inteligente**

El sistema implementa un algoritmo de sugerencias que prioriza usuarios con intereses profesionales similares:

#### **1. Extracción de Sectores Industriales**
```javascript
// Para usuarios tipo 'persona'
const userSectors = user.industrialSectors || [];

// Para usuarios tipo 'empresa' o 'parque_industrial'  
const businessSectors = user.businessProfile?.industrialSectors || [];

// Sectores combinados
const allSectors = [...userSectors, ...businessSectors];
```

#### **2. Consulta SQL Optimizada**
```sql
-- Búsqueda con operador JSONB overlap (?|)
SELECT DISTINCT u.id, u.first_name, u.last_name, u.avatar_url, 
       u.bio, u.province, u.city, u.industry, u.company, 
       u.phone, u.email_verified, r.key as role_key,
       bp.representative
FROM users u
INNER JOIN roles r ON u.role_id = r.id
LEFT JOIN business_profiles bp ON u.id = bp.user_id
WHERE u.id NOT IN (:excludeIds)
  AND u.is_active = true
  AND u.email_verified = true
  AND (
    -- Sectores en tabla users (personas)
    u.industrial_sectors::jsonb ?| :userSectors
    OR 
    -- Sectores en business_profiles (empresas/parques)
    bp.industrial_sectors::jsonb ?| :userSectors
  )
ORDER BY u.created_at DESC
LIMIT :limit OFFSET :offset;
```

#### **3. Exclusiones Automáticas**
- Usuario actual
- Contactos ya establecidos
- Solicitudes pendientes (enviadas y recibidas)
- Usuarios inactivos (`is_active = false`)
- Usuarios sin email verificado (`email_verified = false`)

#### **4. Diferencias entre Endpoints**

| Endpoint | Filtro por Sectores | Exclusiones | Uso |
|----------|-------------------|-------------|-----|
| `/suggestions` | ✅ Sectores similares | ✅ Completas | Descubrimiento inteligente |
| `/available` | ❌ Sin filtro | ✅ Básicas | Exploración general |

### **Estructura de Sectores Industriales**

#### **En Base de Datos:**
```sql
-- Tabla users (para personas)
industrial_sectors JSONB -- ["Tecnología", "Finanzas", "Salud"]

-- Tabla business_profiles (para empresas/parques)
industrial_sectors JSONB -- ["Manufactura", "Logística", "Energía"]
```

#### **Operador PostgreSQL ?|:**
- **Función**: Verifica si algún elemento del array coincide
- **Ejemplo**: `["A", "B"] ?| ["B", "C"]` → `true` (coincide "B")
- **Performance**: Índice GIN optimizado para JSONB

---

## 🔄 **Flujos de Usuario**

### **Flujo 1: Envío de Solicitud**
```mermaid
sequenceDiagram
    participant A as Usuario A
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant B as Usuario B

    A->>API: POST /contacts/requests
    API->>DB: Verificar no existe solicitud
    API->>DB: Crear contact_request (status: pending)
    API->>Email: Notificar a Usuario B
    API->>A: Confirmación solicitud enviada
    
    Email->>B: Email de notificación
```

### **Flujo 2: Aceptación de Solicitud**
```mermaid
sequenceDiagram
    participant B as Usuario B (Receptor)
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant A as Usuario A (Emisor)

    B->>API: PATCH /contacts/requests/:id (status: accepted)
    API->>DB: Actualizar request status = accepted
    API->>DB: Crear 2 registros en contacts (bidireccional)
    API->>Email: Notificar aceptación a Usuario A
    API->>B: Confirmación conexión establecida
    
    Email->>A: Email de confirmación
```

### **Flujo 3: Descubrimiento de Contactos**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as API Backend
    participant DB as Database

    U->>API: GET /contacts/suggestions
    API->>DB: Obtener sectores industriales del usuario
    API->>DB: Buscar usuarios con sectores similares
    API->>DB: Excluir contactos existentes y solicitudes
    API->>U: Lista de sugerencias personalizadas
    
    U->>API: GET /contacts/status/:userId
    API->>DB: Verificar estado de conexión
    API->>U: Estado actual (none/pending/connected)
```

### **Flujo 4: Gestión de Contactos**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as API Backend
    participant DB as Database

    U->>API: GET /contacts
    API->>DB: Obtener contactos confirmados
    API->>U: Lista de contactos con detalles
    
    U->>API: DELETE /contacts/:id
    API->>DB: Soft delete en ambos registros bidireccionales
    API->>U: Confirmación eliminación
```

---

## 🔒 **Validaciones y Permisos**

### **Validaciones de Entrada**

#### **Solicitud de Contacto**
```javascript
// validators/contactValidators.js
export const validateContactRequest = (req, res, next) => {
    const { receiverId, message } = req.body;
    const errors = [];

    // Receptor requerido
    if (!receiverId) {
        errors.push('Receiver ID is required');
    } else if (!isValidUUID(receiverId)) {
        errors.push('Invalid receiver ID format');
    }

    // Mensaje opcional con límite
    if (message && !isValidLength(message, 0, 500)) {
        errors.push('Message must be between 0 and 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
```

#### **Actualización de Estado**
```javascript
export const validateUpdateRequest = (req, res, next) => {
    const { status } = req.body;
    const validStatuses = ['accepted', 'rejected'];
    const errors = [];

    if (!status) {
        errors.push('Status is required');
    } else if (!validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
```

### **Validaciones de Lógica de Negocio**

#### **Prevención de Auto-Solicitudes**
```javascript
// En contactService.js
async sendContactRequest(senderId, receiverId, message) {
    // Validar que no sea a sí mismo
    if (senderId === receiverId) {
        throw new Error('Cannot send contact request to yourself');
    }

    // Verificar que no exista solicitud previa
    const existingRequest = await ContactRequest.findOne({
        where: {
            [Op.or]: [
                { senderId, receiverId },
                { senderId: receiverId, receiverId: senderId }
            ]
        }
    });

    if (existingRequest) {
        throw new Error('Contact request already exists');
    }

    // Verificar que no sean ya contactos
    const existingContact = await Contact.findOne({
        where: { userId: senderId, contactId: receiverId }
    });

    if (existingContact) {
        throw new Error('Users are already connected');
    }

    // Crear solicitud
    const request = await ContactRequest.create({
        senderId,
        receiverId,
        message
    });

    return request;
}
```

#### **Autorización de Operaciones**
```javascript
// Middleware de autorización
export const requireRequestOwnership = (type) => {
    return async (req, res, next) => {
        try {
            const { id } = req.params;
            const { userId } = req.user;

            const request = await ContactRequest.findByPk(id);
            if (!request) {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Contact request not found'
                });
            }

            // Verificar permisos según tipo de operación
            let authorized = false;
            if (type === 'update' && request.receiverId === userId) {
                authorized = true; // Solo receptor puede aceptar/rechazar
            } else if (type === 'cancel' && request.senderId === userId) {
                authorized = true; // Solo emisor puede cancelar
            }

            if (!authorized) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: `Not authorized to ${type} this request`
                });
            }

            req.contactRequest = request;
            next();
        } catch (error) {
            return res.status(500).json({
                error: 'Internal Server Error',
                message: 'Authorization check failed'
            });
        }
    };
};
```

### **Validaciones de Estado**
```javascript
// Verificar que la solicitud esté en estado válido
async updateContactRequest(requestId, status, userId) {
    const request = await ContactRequest.findByPk(requestId);

    if (!request) {
        throw new Error('Contact request not found');
    }

    if (request.receiverId !== userId) {
        throw new Error('Not authorized to update this request');
    }

    if (request.status !== 'pending') {
        throw new Error('Request already processed');
    }

    // Actualizar estado
    const updatedRequest = await request.update({ status });

    // Si se acepta, crear contactos bidireccionales
    if (status === 'accepted') {
        await this._createBidirectionalContacts(request.senderId, request.receiverId);
    }

    return updatedRequest;
}
```

---

## ❌ **Códigos de Error**

### **400 Bad Request**
```json
{
  "error": "Bad Request",
  "message": "Cannot send contact request to yourself"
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
  "message": "Not authorized to update this request"
}
```

### **404 Not Found**
```json
{
  "error": "Not Found",
  "message": "Contact request not found"
}
```

### **409 Conflict**
```json
{
  "error": "Conflict",
  "message": "Contact request already exists"
}
```

### **422 Validation Error**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "Receiver ID is required",
    "Message must be between 0 and 500 characters"
  ]
}
```

### **Errores Específicos del Dominio**
```javascript
// utils/errorHandler.js - Manejo específico de contactos
export const globalErrorHandler = (err, req, res, next) => {
    // Errores específicos de contactos
    if (err.message === 'Cannot send contact request to yourself') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Cannot send contact request to yourself'
        });
    }

    if (err.message === 'Contact request already exists') {
        return res.status(409).json({
            error: 'Conflict',
            message: 'Contact request already exists'
        });
    }

    if (err.message === 'Users are already connected') {
        return res.status(409).json({
            error: 'Conflict',
            message: 'Users are already connected'
        });
    }

    if (err.message === 'Request already processed') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Request already processed'
        });
    }

    if (err.message === 'Not authorized to update this request') {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Not authorized to update this request'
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

#### **Flujo Completo de Solicitud**
```javascript
// tests/integration/contacts.test.js
describe('Contact Request Flow', () => {
    it('should handle complete contact request flow', async () => {
        // 1. Enviar solicitud
        const requestResponse = await request(app)
            .post('/api/v1/contacts/requests')
            .set('Authorization', `Bearer ${userAToken}`)
            .send({
                receiverId: userBId,
                message: 'Let\'s connect!'
            })
            .expect(201);

        const requestId = requestResponse.body.id;
        expect(requestResponse.body.status).toBe('pending');

        // 2. Verificar estado
        const statusResponse = await request(app)
            .get(`/api/v1/contacts/status/${userBId}`)
            .set('Authorization', `Bearer ${userAToken}`)
            .expect(200);

        expect(statusResponse.body.status).toBe('pending');
        expect(statusResponse.body.type).toBe('sent');

        // 3. Aceptar solicitud
        const acceptResponse = await request(app)
            .patch(`/api/v1/contacts/requests/${requestId}`)
            .set('Authorization', `Bearer ${userBToken}`)
            .send({ status: 'accepted' })
            .expect(200);

        expect(acceptResponse.body.status).toBe('accepted');

        // 4. Verificar conexión establecida
        const finalStatusResponse = await request(app)
            .get(`/api/v1/contacts/status/${userBId}`)
            .set('Authorization', `Bearer ${userAToken}`)
            .expect(200);

        expect(finalStatusResponse.body.status).toBe('connected');

        // 5. Verificar contactos bidireccionales
        const [contactsA, contactsB] = await Promise.all([
            request(app)
                .get('/api/v1/contacts')
                .set('Authorization', `Bearer ${userAToken}`)
                .expect(200),
            request(app)
                .get('/api/v1/contacts')
                .set('Authorization', `Bearer ${userBToken}`)
                .expect(200)
        ]);

        expect(contactsA.body.data).toHaveLength(1);
        expect(contactsB.body.data).toHaveLength(1);
    });
});
```

#### **Sistema de Sugerencias**
```javascript
describe('Contact Suggestions', () => {
    it('should return users with similar industrial sectors', async () => {
        // Configurar usuarios con sectores similares
        await User.update(
            { industrialSectors: ['Tecnología', 'Finanzas'] },
            { where: { id: userAId } }
        );

        await User.update(
            { industrialSectors: ['Tecnología', 'Salud'] },
            { where: { id: userBId } }
        );

        await User.update(
            { industrialSectors: ['Agricultura', 'Ganadería'] },
            { where: { id: userCId } }
        );

        const response = await request(app)
            .get('/api/v1/contacts/suggestions')
            .set('Authorization', `Bearer ${userAToken}`)
            .expect(200);

        // Debe incluir userB (sector común: Tecnología)
        // No debe incluir userC (sin sectores comunes)
        const userIds = response.body.data.map(u => u.id);
        expect(userIds).toContain(userBId);
        expect(userIds).not.toContain(userCId);
    });

    it('should exclude existing contacts and pending requests', async () => {
        // Crear contacto existente
        await Contact.create({
            userId: userAId,
            contactId: userBId
        });

        // Crear solicitud pendiente
        await ContactRequest.create({
            senderId: userAId,
            receiverId: userCId,
            status: 'pending'
        });

        const response = await request(app)
            .get('/api/v1/contacts/suggestions')
            .set('Authorization', `Bearer ${userAToken}`)
            .expect(200);

        const userIds = response.body.data.map(u => u.id);
        expect(userIds).not.toContain(userBId); // Contacto existente
        expect(userIds).not.toContain(userCId); // Solicitud pendiente
    });
});
```

### **Tests Unitarios**

#### **Validaciones de Negocio**
```javascript
// tests/unit/contactService.test.js
describe('ContactService', () => {
    describe('sendContactRequest', () => {
        it('should prevent self contact requests', async () => {
            await expect(
                contactService.sendContactRequest(userId, userId, 'test message')
            ).rejects.toThrow('Cannot send contact request to yourself');
        });

        it('should prevent duplicate requests', async () => {
            // Crear primera solicitud
            await contactService.sendContactRequest(userAId, userBId, 'first request');

            // Intentar crear segunda solicitud
            await expect(
                contactService.sendContactRequest(userAId, userBId, 'second request')
            ).rejects.toThrow('Contact request already exists');
        });

        it('should prevent requests to existing contacts', async () => {
            // Crear contacto existente
            await Contact.create({
                userId: userAId,
                contactId: userBId
            });

            await expect(
                contactService.sendContactRequest(userAId, userBId, 'test message')
            ).rejects.toThrow('Users are already connected');
        });
    });

    describe('getConnectionStatus', () => {
        it('should return connected status for existing contacts', async () => {
            const connectedAt = new Date();
            await Contact.create({
                userId: userAId,
                contactId: userBId,
                connectedAt
            });

            const status = await contactService.getConnectionStatus(userAId, userBId);

            expect(status.status).toBe('connected');
            expect(status.connectedAt).toEqual(connectedAt);
        });

        it('should return pending sent status', async () => {
            const request = await ContactRequest.create({
                senderId: userAId,
                receiverId: userBId,
                status: 'pending'
            });

            const status = await contactService.getConnectionStatus(userAId, userBId);

            expect(status.status).toBe('pending');
            expect(status.type).toBe('sent');
            expect(status.requestId).toBe(request.id);
        });
    });
});
```

### **Tests de Performance**

#### **Sugerencias con Gran Volumen**
```javascript
describe('Performance Tests', () => {
    it('should handle large user base efficiently', async () => {
        // Crear 10,000 usuarios con sectores variados
        const users = Array.from({ length: 10000 }, (_, i) => ({
            id: `user-${i}`,
            email: `user${i}@example.com`,
            firstName: `User${i}`,
            industrialSectors: ['Tecnología', 'Finanzas'][i % 2]
        }));

        await User.bulkCreate(users);

        const startTime = Date.now();
        const response = await request(app)
            .get('/api/v1/contacts/suggestions?limit=20')
            .set('Authorization', `Bearer ${userToken}`)
            .expect(200);
        const endTime = Date.now();

        expect(endTime - startTime).toBeLessThan(2000); // Menos de 2 segundos
        expect(response.body.data).toHaveLength(20);
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema**
- **Tasa de aceptación**: Solicitudes aceptadas vs enviadas
- **Tiempo de respuesta**: Tiempo promedio entre envío y respuesta
- **Conexiones activas**: Contactos que interactúan regularmente
- **Efectividad de sugerencias**: Solicitudes enviadas desde sugerencias
- **Crecimiento de red**: Nuevas conexiones por usuario por mes

### **Logs de Auditoría**
```javascript
// utils/contactAuditLogger.js
export const logContactAction = (action, userId, targetUserId, details = {}) => {
    const logEntry = {
        timestamp: new Date().toISOString(),
        action,
        userId,
        targetUserId,
        details,
        type: 'CONTACT_AUDIT'
    };
    
    console.log(JSON.stringify(logEntry));
    
    // En producción, enviar a servicio de logs
    if (process.env.NODE_ENV === 'production') {
        // sendToLogService(logEntry);
    }
};

// Uso en services
await logContactAction('REQUEST_SENT', senderId, receiverId, {
    message: message?.substring(0, 100),
    requestId: request.id
});

await logContactAction('REQUEST_ACCEPTED', receiverId, senderId, {
    requestId: request.id,
    connectionEstablished: true
});
```

### **Métricas de Sugerencias**
```javascript
// utils/suggestionMetrics.js
export const trackSuggestionMetrics = async (userId, suggestions, actions = {}) => {
    const metrics = {
        timestamp: new Date().toISOString(),
        userId,
        suggestionsShown: suggestions.length,
        sectorsMatched: suggestions.map(s => s.industrialSectors).flat(),
        requestsSent: actions.requestsSent || 0,
        profilesViewed: actions.profilesViewed || 0,
        type: 'SUGGESTION_METRICS'
    };
    
    console.log(JSON.stringify(metrics));
};
```

---

## 🚀 **Roadmap y Mejoras Futuras**

### **Fase 2: Funcionalidades Avanzadas**
- **Recomendaciones ML**: Machine Learning para sugerencias más precisas
- **Contactos mutuos**: "Conocidos en común" entre usuarios
- **Etiquetas de contactos**: Categorización personalizada de contactos
- **Historial de interacciones**: Tracking de mensajes y colaboraciones
- **Importación de contactos**: Desde LinkedIn, Google Contacts

### **Fase 3: Networking Avanzado**
- **Eventos de networking**: Conexiones basadas en eventos
- **Grupos de interés**: Micro-comunidades por temas específicos
- **Endorsements**: Sistema de recomendaciones profesionales
- **Análisis de red**: Visualización de conexiones y influencia
- **Matching inteligente**: Algoritmos de compatibilidad profesional

### **Optimizaciones Técnicas**
- **Cache de sugerencias**: Redis para mejorar performance
- **Índices especializados**: Optimización de queries JSONB
- **Notificaciones push**: Real-time para solicitudes
- **Batch processing**: Procesamiento masivo de sugerencias
- **GraphQL**: API más eficiente para consultas complejas

---

**Total del Sistema:** 2 tablas, 9 endpoints, 5 estados de conexión, algoritmo de sugerencias inteligente y sistema completo de networking profesional.