# 💼 hive - Sistema Completo de Consultorías Empresariales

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
El sistema de consultorías de hive permite a empresas y parques industriales ofrecer servicios de consultoría especializada, mientras que personas y otras empresas pueden solicitar estos servicios a través de una plataforma integrada de mensajería.

### **Roles del Sistema**
- **Proveedor**: Empresa/Parque que ofrece consultorías (control total de sus ofertas)
- **Cliente**: Usuario que solicita consultorías (persona/empresa/parque)
- **Participante**: Usuario activo en una consultoría (proveedor + cliente)

### **Flujos Principales**
1. **Creación**: Empresa crea oferta → Queda disponible públicamente
2. **Solicitud**: Usuario solicita → Proveedor responde → Se inicia consultoría
3. **Mensajería**: Ambas partes intercambian mensajes especializados
4. **Gestión**: Estados de progreso hasta completar la consultoría

---

## 🗄️ **Base de Datos**

### **Tabla: consultancy_offers**
```sql
CREATE TABLE consultancy_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100),
    price DECIMAL(12,2),
    currency VARCHAR(3) DEFAULT 'ARS',
    duration VARCHAR(100),
    provider_id UUID NOT NULL REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_consultancy_offers_provider_id ON consultancy_offers(provider_id);
CREATE INDEX idx_consultancy_offers_category ON consultancy_offers(category);
CREATE INDEX idx_consultancy_offers_is_active ON consultancy_offers(is_active);
CREATE INDEX idx_consultancy_offers_price ON consultancy_offers(price);
CREATE INDEX idx_consultancy_offers_title ON consultancy_offers USING gin(to_tsvector('spanish', title));
```

### **Tabla: consultancy_requests**
```sql
CREATE TABLE consultancy_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id UUID NOT NULL REFERENCES consultancy_offers(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    urgency consultancy_urgency DEFAULT 'medium',
    budget DECIMAL(12,2),
    timeline VARCHAR(100),
    status consultancy_request_status DEFAULT 'pending',
    response TEXT,
    proposed_price DECIMAL(12,2),
    estimated_duration VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(offer_id, requester_id)
);

-- Enums
CREATE TYPE consultancy_urgency AS ENUM ('low', 'medium', 'high');
CREATE TYPE consultancy_request_status AS ENUM ('pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled');

-- Índices
CREATE INDEX idx_consultancy_requests_offer_id ON consultancy_requests(offer_id);
CREATE INDEX idx_consultancy_requests_requester_id ON consultancy_requests(requester_id);
CREATE INDEX idx_consultancy_requests_status ON consultancy_requests(status);
CREATE INDEX idx_consultancy_requests_urgency ON consultancy_requests(urgency);
```

### **Tabla: consultancy_messages**
```sql
CREATE TABLE consultancy_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES consultancy_requests(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    message_type consultancy_message_type DEFAULT 'text',
    file_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enum
CREATE TYPE consultancy_message_type AS ENUM ('text', 'file', 'link');

-- Índices
CREATE INDEX idx_consultancy_messages_request_id ON consultancy_messages(request_id);
CREATE INDEX idx_consultancy_messages_sender_id ON consultancy_messages(sender_id);
CREATE INDEX idx_consultancy_messages_created_at ON consultancy_messages(created_at);
```

### **Diagrama de Relaciones**
```
┌─────────────────┐       ┌─────────────────┐
│     users       │       │consultancy_offers│
│                 │       │                 │
│ id (PK)         │◄──────┤ provider_id (FK)│
│ email           │       │ id (PK)         │
│ firstName       │       │ title           │
│ role_id         │       │ description     │
└─────────────────┘       │ category        │
         │                │ price           │
         │                │ is_active       │
         │                └─────────────────┘
         │                         │
         │                         │
         ▼                         ▼
┌─────────────────┐       ┌─────────────────┐
│consultancy_requests│    │consultancy_messages│
│                 │       │                 │
│ id (PK)         │       │ id (PK)         │
│ offer_id (FK)   │◄──────┤ request_id (FK) │
│ requester_id(FK)│       │ sender_id (FK)  │
│ message         │       │ message         │
│ status          │       │ message_type    │
│ urgency         │       │ file_url        │
└─────────────────┘       └─────────────────┘
```

---

## 📊 **Modelos y Relaciones**

### **Modelo ConsultancyOffer**
```javascript
// models/consultancyOffer.js
const ConsultancyOffer = sequelize.define('ConsultancyOffer', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            len: [1, 255],
            notEmpty: true
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            len: [1, 2000]
        }
    },
    category: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    price: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
        validate: {
            min: 0
        }
    },
    currency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        defaultValue: 'ARS',
        validate: {
            isIn: [['ARS', 'USD', 'EUR']]
        }
    },
    duration: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    providerId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'provider_id'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    }
}, {
    tableName: 'consultancy_offers',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isActive: true }
    },
    scopes: {
        includeInactive: {
            where: {}
        }
    }
});
```

### **Modelo ConsultancyRequest**
```javascript
// models/consultancyRequest.js
const ConsultancyRequest = sequelize.define('ConsultancyRequest', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    offerId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'offer_id'
    },
    requesterId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'requester_id'
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            len: [1, 1000]
        }
    },
    urgency: {
        type: DataTypes.ENUM('low', 'medium', 'high'),
        allowNull: false,
        defaultValue: 'medium'
    },
    budget: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
        validate: {
            min: 0
        }
    },
    timeline: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    status: {
        type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending'
    },
    response: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [1, 1000]
        }
    },
    proposedPrice: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
        field: 'proposed_price',
        validate: {
            min: 0
        }
    },
    estimatedDuration: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'estimated_duration',
        validate: {
            len: [1, 100]
        }
    }
}, {
    tableName: 'consultancy_requests',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
            unique: true,
            fields: ['offer_id', 'requester_id']
        }
    ]
});
```

### **Relaciones entre Modelos**
```javascript
// database/manager.js - setupAssociations()

// ConsultancyOffer associations
ConsultancyOffer.belongsTo(User, { foreignKey: 'providerId', as: 'provider' });
User.hasMany(ConsultancyOffer, { foreignKey: 'providerId', as: 'consultancyOffers' });

// ConsultancyRequest associations
ConsultancyRequest.belongsTo(ConsultancyOffer, { foreignKey: 'offerId', as: 'offer' });
ConsultancyRequest.belongsTo(User, { foreignKey: 'requesterId', as: 'requester' });
ConsultancyOffer.hasMany(ConsultancyRequest, { foreignKey: 'offerId', as: 'requests' });
User.hasMany(ConsultancyRequest, { foreignKey: 'requesterId', as: 'consultancyRequests' });

// ConsultancyMessage associations
ConsultancyMessage.belongsTo(ConsultancyRequest, { foreignKey: 'requestId', as: 'request' });
ConsultancyMessage.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
ConsultancyRequest.hasMany(ConsultancyMessage, { foreignKey: 'requestId', as: 'messages' });
User.hasMany(ConsultancyMessage, { foreignKey: 'senderId', as: 'consultancyMessages' });
```

---

## 🧠 **Lógica de Negocio**

### **Reglas de Creación de Ofertas**
- Solo usuarios con rol `empresa` o `parque_industrial` pueden crear ofertas
- El proveedor automáticamente tiene control total sobre sus ofertas
- Título y descripción son obligatorios
- Precio y duración son opcionales pero recomendados
- Categoría ayuda en la búsqueda y filtrado

### **Sistema de Solicitudes**
```javascript
// Estados posibles de una solicitud:
// 1. 'pending' - Solicitud enviada, esperando respuesta del proveedor
// 2. 'accepted' - Proveedor aceptó, se habilita mensajería
// 3. 'rejected' - Proveedor rechazó la solicitud
// 4. 'in_progress' - Consultoría en desarrollo activo
// 5. 'completed' - Consultoría finalizada exitosamente
// 6. 'cancelled' - Cancelada por cualquiera de las partes

// Lógica de verificación de permisos:
async validateConsultancyAccess(requestId, userId) {
    const request = await ConsultancyRequest.findByPk(requestId, {
        include: [{ model: ConsultancyOffer, as: 'offer' }]
    });
    
    if (!request) {
        throw new Error('Consultancy request not found');
    }
    
    // Verificar si es el solicitante
    if (request.requesterId === userId) {
        return { role: 'requester', canMessage: request.status === 'accepted' };
    }
    
    // Verificar si es el proveedor
    if (request.offer.providerId === userId) {
        return { role: 'provider', canMessage: request.status === 'accepted' };
    }
    
    throw new Error('Not authorized to access this consultancy');
}
```

### **Sistema de Mensajería Especializada**
```javascript
// Reglas de mensajería:
// - Solo disponible en solicitudes 'accepted' o 'in_progress'
// - Ambas partes pueden enviar mensajes
// - Soporte para texto, archivos y links
// - Historial completo mantenido
// - Notificaciones automáticas por email

async sendConsultancyMessage(requestId, senderId, messageData) {
    // Validar acceso
    const access = await this.validateConsultancyAccess(requestId, senderId);
    if (!access.canMessage) {
        throw new Error('Messaging not available for this consultancy status');
    }
    
    // Crear mensaje
    const message = await ConsultancyMessage.create({
        requestId,
        senderId,
        message: messageData.message,
        messageType: messageData.messageType || 'text',
        fileUrl: messageData.fileUrl
    });
    
    // Notificar a la otra parte
    await this.notifyConsultancyMessage(requestId, senderId, message);
    
    return message;
}
```

### **Sistema de Notificaciones**
```javascript
// Notificaciones automáticas:
// - Nueva solicitud de consultoría → Email al proveedor
// - Solicitud aceptada/rechazada → Email al solicitante
// - Nuevo mensaje → Email a la otra parte
// - Cambio de estado → Email a ambas partes

async notifyConsultancyRequest(request) {
    const [offer, requester] = await Promise.all([
        ConsultancyOffer.findByPk(request.offerId, {
            include: [{ model: User, as: 'provider' }]
        }),
        User.findByPk(request.requesterId)
    ]);
    
    // Email al proveedor
    await emailService.sendConsultancyRequest(
        offer.provider.email,
        {
            consultancyTitle: offer.title,
            requesterName: `${requester.firstName} ${requester.lastName || ''}`.trim(),
            message: request.message,
            urgency: request.urgency,
            budget: request.budget
        }
    );
}
```

---

## 🚀 **Endpoints API**

### **Gestión de Ofertas**

#### **POST /consultancy/offers**
Crear nueva oferta de consultoría

**Permisos:** Autenticación + Rol empresa/parque_industrial

**Request:**
```json
{
  "title": "Consultoría en Transformación Digital",
  "description": "Asesoramiento integral en procesos de digitalización empresarial",
  "category": "Tecnología",
  "price": 150000,
  "currency": "ARS",
  "duration": "2-4 semanas"
}
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Consultoría en Transformación Digital",
  "description": "Asesoramiento integral en procesos de digitalización empresarial",
  "category": "Tecnología",
  "price": 150000,
  "currency": "ARS",
  "duration": "2-4 semanas",
  "isActive": true,
  "providerId": "550e8400-e29b-41d4-a716-446655440002",
  "created_at": "2024-01-15T10:30:00Z",
  "provider": {
    "id": "550e8400-e29b-41d4-a716-446655440002",
    "firstName": "Tech Solutions SA",
    "avatarUrl": "https://bucket.s3.amazonaws.com/avatar.jpg",
    "role": { "key": "empresa" }
  }
}
```

#### **GET /consultancy/offers**
Listar ofertas disponibles con filtros avanzados

**Permisos:** Público

**Query Parameters:**
- `page` (number): Página (default: 1)
- `limit` (number): Límite por página (default: 10, max: 100)
- `category` (string): Filtrar por categoría
- `search` (string): Buscar en título/descripción
- `minPrice` (number): Precio mínimo
- `maxPrice` (number): Precio máximo
- `providerId` (UUID): Ofertas de proveedor específico

#### **GET /consultancy/offers/:id**
Obtener detalles completos de una oferta

**Permisos:** Público

#### **PATCH /consultancy/offers/:id**
Actualizar oferta propia

**Permisos:** Autenticación + Ser el proveedor

#### **DELETE /consultancy/offers/:id**
Desactivar oferta propia

**Permisos:** Autenticación + Ser el proveedor

### **Gestión de Solicitudes**

#### **POST /consultancy/requests**
Solicitar una consultoría

**Permisos:** Autenticación

**Request:**
```json
{
  "offerId": "550e8400-e29b-41d4-a716-446655440001",
  "message": "Necesito asesoramiento para digitalizar los procesos de mi empresa manufacturera. Tenemos 50 empleados y queremos implementar un ERP.",
  "urgency": "medium",
  "budget": 150000,
  "timeline": "1 mes"
}
```

#### **GET /consultancy/requests/sent**
Ver solicitudes enviadas

**Permisos:** Autenticación

**Query Parameters:**
- `page`, `limit`: Paginación
- `status`: Filtrar por estado

#### **GET /consultancy/requests/received**
Ver solicitudes recibidas (para proveedores)

**Permisos:** Autenticación + Rol empresa/parque_industrial

#### **PATCH /consultancy/requests/:id**
Responder a solicitud (aceptar/rechazar/actualizar estado)

**Permisos:** Autenticación + Ser el proveedor de la oferta

**Request:**
```json
{
  "status": "accepted",
  "response": "Perfecto, podemos ayudarte con la digitalización. Te contacto por privado para coordinar una reunión inicial.",
  "proposedPrice": 140000,
  "estimatedDuration": "3 semanas"
}
```

### **Sistema de Mensajería**

#### **GET /consultancy/requests/:id/messages**
Obtener mensajes de una consultoría

**Permisos:** Autenticación + Ser parte de la consultoría

#### **POST /consultancy/requests/:id/messages**
Enviar mensaje en una consultoría

**Permisos:** Autenticación + Ser parte de la consultoría

**Request:**
```json
{
  "message": "Perfecto, nos vemos el miércoles. Te envío el link de la reunión por aquí.",
  "messageType": "text"
}
```

---

## 🔄 **Flujos de Usuario**

### **Flujo 1: Creación y Publicación de Oferta**
```mermaid
sequenceDiagram
    participant E as Empresa
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service

    E->>API: POST /consultancy/offers
    API->>API: Validar rol empresa/parque
    API->>DB: Crear oferta
    API->>E: Respuesta con oferta creada
    Note over E: Oferta disponible públicamente
```

### **Flujo 2: Solicitud de Consultoría**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant P as Proveedor

    U->>API: POST /consultancy/requests
    API->>DB: Crear solicitud (status: pending)
    API->>Email: Notificar a proveedor
    API->>U: Confirmación solicitud enviada
    
    P->>API: PATCH /requests/:id (status: accepted)
    API->>DB: Actualizar status y respuesta
    API->>Email: Notificar aceptación a usuario
    API->>P: Confirmación aceptación
    
    Note over U,P: Mensajería habilitada
```

### **Flujo 3: Mensajería de Consultoría**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as API Backend
    participant DB as Database
    participant Email as Email Service
    participant P as Proveedor

    U->>API: POST /requests/:id/messages
    API->>DB: Guardar mensaje
    API->>Email: Notificar a proveedor
    API->>U: Confirmación mensaje enviado
    
    P->>API: POST /requests/:id/messages
    API->>DB: Guardar respuesta
    API->>Email: Notificar a usuario
    API->>P: Confirmación respuesta enviada
    
    Note over U,P: Conversación continua hasta completar
```

---

## ✅ **Validaciones y Permisos**

### **Validaciones de Entrada**

#### **Creación de Oferta**
```javascript
// validators/consultancyValidators.js
export const validateCreateOffer = (req, res, next) => {
    const { title, description, category, price, duration } = req.body;
    const errors = [];

    // Título obligatorio
    if (!title) {
        errors.push('Title is required');
    } else if (!isValidLength(title, 1, 255)) {
        errors.push('Title must be between 1 and 255 characters');
    }

    // Descripción obligatoria
    if (!description) {
        errors.push('Description is required');
    } else if (!isValidLength(description, 1, 2000)) {
        errors.push('Description must be between 1 and 2000 characters');
    }

    // Validaciones opcionales
    if (category && !isValidLength(category, 1, 100)) {
        errors.push('Category must be between 1 and 100 characters');
    }

    if (price !== undefined) {
        const numPrice = parseFloat(price);
        if (isNaN(numPrice) || numPrice < 0) {
            errors.push('Price must be a positive number');
        }
    }

    if (duration && !isValidLength(duration, 1, 100)) {
        errors.push('Duration must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
```

#### **Solicitud de Consultoría**
```javascript
export const validateCreateRequest = (req, res, next) => {
    const { offerId, message, urgency, budget, timeline } = req.body;
    const errors = [];

    // Oferta ID obligatorio
    if (!offerId) {
        errors.push('Offer ID is required');
    } else if (!isValidUUID(offerId)) {
        errors.push('Invalid offer ID format');
    }

    // Mensaje obligatorio
    if (!message) {
        errors.push('Message is required');
    } else if (!isValidLength(message, 1, 1000)) {
        errors.push('Message must be between 1 and 1000 characters');
    }

    // Urgencia opcional pero validada
    if (urgency && !['low', 'medium', 'high'].includes(urgency)) {
        errors.push('Urgency must be low, medium, or high');
    }

    // Budget opcional pero debe ser positivo
    if (budget !== undefined) {
        const numBudget = parseFloat(budget);
        if (isNaN(numBudget) || numBudget < 0) {
            errors.push('Budget must be a positive number');
        }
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
// middlewares/consultancyAuth.js
export const requireConsultancyProvider = async (req, res, next) => {
    try {
        const { userId } = req.user;
        const user = await User.findByPk(userId, {
            include: [{ model: Role, as: 'role' }]
        });

        if (!user || !['empresa', 'parque_industrial'].includes(user.role.key)) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Only companies and industrial parks can create consultancy offers'
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authorization check failed'
        });
    }
};

export const requireConsultancyAccess = async (req, res, next) => {
    try {
        const { id: requestId } = req.params;
        const { userId } = req.user;

        const request = await ConsultancyRequest.findByPk(requestId, {
            include: [{ model: ConsultancyOffer, as: 'offer' }]
        });

        if (!request) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Consultancy request not found'
            });
        }

        // Verificar si es participante
        const isRequester = request.requesterId === userId;
        const isProvider = request.offer.providerId === userId;

        if (!isRequester && !isProvider) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Not authorized to access this consultancy'
            });
        }

        req.consultancyRole = isProvider ? 'provider' : 'requester';
        req.consultancyRequest = request;
        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authorization check failed'
        });
    }
};
```

---

## ❌ **Códigos de Error**

### **400 Bad Request**
```json
{
  "error": "Bad Request",
  "message": "Cannot request your own consultancy offer"
}
```

### **403 Forbidden**
```json
{
  "error": "Forbidden",
  "message": "Only companies and industrial parks can create consultancy offers"
}
```

### **404 Not Found**
```json
{
  "error": "Not Found",
  "message": "Consultancy offer not found"
}
```

### **409 Conflict**
```json
{
  "error": "Conflict",
  "message": "You already have a pending request for this offer"
}
```

### **422 Validation Error**
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    "Title is required",
    "Price must be a positive number",
    "Message must be between 1 and 1000 characters"
  ]
}
```

### **Errores Específicos del Dominio**
```javascript
// utils/errorHandler.js - Manejo específico de consultorías
if (err.message === 'Cannot request your own consultancy offer') {
    return res.status(400).json({
        error: 'Bad Request',
        message: err.message
    });
}

if (err.message === 'You already have a pending request for this offer') {
    return res.status(409).json({
        error: 'Conflict',
        message: err.message
    });
}

if (err.message === 'Messaging not available for this consultancy status') {
    return res.status(400).json({
        error: 'Bad Request',
        message: err.message
    });
}
```

---

## 🧪 **Testing**

### **Tests de Integración**

#### **Creación de Ofertas**
```javascript
// tests/integration/consultancy.test.js
describe('POST /consultancy/offers', () => {
    it('should create consultancy offer successfully for empresa role', async () => {
        const offerData = {
            title: 'Test Consultancy',
            description: 'Test description for consultancy',
            category: 'Technology',
            price: 100000,
            duration: '2 weeks'
        };

        const response = await request(app)
            .post('/api/v1/consultancy/offers')
            .set('Authorization', `Bearer ${empresaToken}`)
            .send(offerData)
            .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.title).toBe(offerData.title);
        expect(response.body.providerId).toBe(empresaUserId);
    });

    it('should reject creation for persona role', async () => {
        const offerData = {
            title: 'Test Consultancy',
            description: 'Test description'
        };

        const response = await request(app)
            .post('/api/v1/consultancy/offers')
            .set('Authorization', `Bearer ${personaToken}`)
            .send(offerData)
            .expect(403);

        expect(response.body.message).toBe('Only companies and industrial parks can create consultancy offers');
    });
});
```

#### **Sistema de Solicitudes**
```javascript
describe('Consultancy Request Flow', () => {
    it('should handle complete request flow', async () => {
        // 1. Usuario solicita consultoría
        const requestResponse = await request(app)
            .post('/api/v1/consultancy/requests')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
                offerId: consultancyOfferId,
                message: 'I need help with digital transformation',
                urgency: 'high',
                budget: 150000
            })
            .expect(201);

        const requestId = requestResponse.body.id;

        // 2. Proveedor acepta solicitud
        const acceptResponse = await request(app)
            .patch(`/api/v1/consultancy/requests/${requestId}`)
            .set('Authorization', `Bearer ${providerToken}`)
            .send({
                status: 'accepted',
                response: 'I can help you with that',
                proposedPrice: 140000
            })
            .expect(200);

        expect(acceptResponse.body.status).toBe('accepted');

        // 3. Verificar que mensajería está habilitada
        const messageResponse = await request(app)
            .post(`/api/v1/consultancy/requests/${requestId}/messages`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({
                message: 'Great! When can we start?',
                messageType: 'text'
            })
            .expect(201);

        expect(messageResponse.body.message).toBe('Great! When can we start?');
    });
});
```

### **Tests Unitarios**

#### **Validaciones de Negocio**
```javascript
// tests/unit/consultancyService.test.js
describe('ConsultancyService', () => {
    describe('createRequest', () => {
        it('should prevent requesting own offer', async () => {
            await expect(
                consultancyService.createRequest(offerId, providerId, {
                    message: 'test message'
                })
            ).rejects.toThrow('Cannot request your own consultancy offer');
        });

        it('should prevent duplicate requests', async () => {
            // Crear primera solicitud
            await consultancyService.createRequest(offerId, userId, {
                message: 'first request'
            });

            // Intentar crear segunda solicitud
            await expect(
                consultancyService.createRequest(offerId, userId, {
                    message: 'second request'
                })
            ).rejects.toThrow('You already have a pending request for this offer');
        });
    });

    describe('sendMessage', () => {
        it('should allow messaging in accepted consultancy', async () => {
            // Crear solicitud aceptada
            const request = await ConsultancyRequest.create({
                offerId,
                requesterId: userId,
                message: 'test',
                status: 'accepted'
            });

            const message = await consultancyService.sendMessage(
                request.id,
                userId,
                { message: 'Hello', messageType: 'text' }
            );

            expect(message.message).toBe('Hello');
            expect(message.senderId).toBe(userId);
        });

        it('should prevent messaging in pending consultancy', async () => {
            const request = await ConsultancyRequest.create({
                offerId,
                requesterId: userId,
                message: 'test',
                status: 'pending'
            });

            await expect(
                consultancyService.sendMessage(request.id, userId, {
                    message: 'Hello'
                })
            ).rejects.toThrow('Messaging not available for this consultancy status');
        });
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema**
- **Ofertas activas**: Número de ofertas disponibles por categoría
- **Tasa de conversión**: Solicitudes aceptadas vs enviadas
- **Tiempo de respuesta**: Tiempo promedio de respuesta del proveedor
- **Engagement**: Mensajes intercambiados por consultoría
- **Satisfacción**: Rating de consultas completadas (futuro)
- **Categorías populares**: Sectores con más demanda

### **Logs de Auditoría**
```javascript
// utils/consultancyLogger.js
export const logConsultancyAction = (action, userId, details = {}) => {
    const logEntry = {
        timestamp: new Date().toISOString(),
        action,
        userId,
        details,
        type: 'CONSULTANCY_AUDIT'
    };
    
    console.log(JSON.stringify(logEntry));
};

// Uso en services
await logConsultancyAction('OFFER_CREATED', userId, {
    offerId: offer.id,
    title: offer.title,
    category: offer.category
});

await logConsultancyAction('REQUEST_SENT', userId, {
    requestId: request.id,
    offerId: request.offerId,
    urgency: request.urgency
});

await logConsultancyAction('MESSAGE_SENT', userId, {
    requestId: message.requestId,
    messageType: message.messageType
});
```

---

## 🚀 **Roadmap y Mejoras Futuras**

### **Fase 2: Funcionalidades Avanzadas**
- **Sistema de rating**: Calificaciones de proveedores y clientes
- **Pagos integrados**: Procesamiento de pagos dentro de la plataforma
- **Contratos digitales**: Generación automática de contratos
- **Videollamadas**: Integración con servicios de videoconferencia
- **Calendario**: Programación de sesiones de consultoría

### **Fase 3: Escalabilidad**
- **Búsqueda avanzada**: Elasticsearch para búsqueda de ofertas
- **Recomendaciones IA**: Sugerencias personalizadas de consultorías
- **Analytics avanzados**: Dashboard de métricas para proveedores
- **API externa**: Integración con sistemas de terceros

### **Optimizaciones Técnicas**
- **Cache de ofertas**: Redis para ofertas populares
- **Notificaciones push**: Notificaciones en tiempo real
- **Archivos adjuntos**: Soporte para documentos en mensajería
- **Plantillas de ofertas**: Templates predefinidos por categoría

---

**Total del Sistema:** 3 tablas principales, 12+ endpoints, sistema completo de mensajería especializada, validaciones robustas y flujos de negocio optimizados para consultoría empresarial B2B.