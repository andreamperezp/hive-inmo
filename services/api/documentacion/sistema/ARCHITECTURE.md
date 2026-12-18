# APIA Social Backend - Arquitectura

## 🏗️ Visión General

El backend APIA Social es una plataforma robusta y escalable diseñada para conectar el ecosistema industrial argentino a través de una red social especializada.

### 📊 Métricas del Sistema
- **Modelos**: 15+ modelos principales
- **Endpoints**: 80+ endpoints especializados
- **Usuarios**: Personas, Empresas, Parques Industriales
- **Funcionalidades**: Posts, Comentarios, Reacciones, Contactos, Comunidades

---

## 🎯 Principios Arquitectónicos

### 1. **Controller-Service Pattern**
- **Controladores**: Solo manejo HTTP y validaciones
- **Servicios**: Toda la lógica de negocio
- **Separación clara**: Sin lógica mixta

### 2. **Database Manager Centralizado**
- **Modelos centralizados**: Un solo punto de inicialización
- **Asociaciones**: Definidas en el manager
- **Conexión compartida**: Una sola instancia de Sequelize

### 3. **Response Formatters**
- **Consistencia**: Estructura uniforme en todas las respuestas
- **Reutilización**: Formatters específicos por entidad
- **Mantenibilidad**: Cambios centralizados

### 4. **Force Sync en Desarrollo**
- **Desarrollo ágil**: Cambios de modelo instantáneos
- **Producción segura**: Datos preservados
- **Seeders obligatorios**: Datos de prueba consistentes

---

## 📁 Estructura de Directorios

```
apia-social-back/
├── src/
│   ├── app/
│   │   ├── config/
│   │   │   ├── cors.js              # Configuración CORS
│   │   │   ├── tokens.js            # Configuración JWT
│   │   │   └── assets.js            # Configuración de assets
│   │   │
│   │   ├── controllers/             # Solo manejo HTTP
│   │   │   ├── authController.js    # Autenticación y registro
│   │   │   ├── profileController.js # Gestión de perfiles
│   │   │   ├── postController.js    # Posts y contenido
│   │   │   ├── commentController.js # Sistema de comentarios
│   │   │   ├── reactionController.js # Reacciones (likes, etc.)
│   │   │   ├── contactController.js # Red de contactos
│   │   │   ├── communityController.js # Comunidades
│   │   │   ├── shareController.js   # Sistema de compartidos
│   │   │   ├── userController.js    # Búsqueda de usuarios
│   │   │   ├── adminController.js   # Panel administrativo
│   │   │   └── consultancyController.js # Sistema de consultorías
│   │   │
│   │   ├── middlewares/
│   │   │   ├── auth.js              # Autenticación JWT
│   │   │   ├── logger.js            # Logging de requests
│   │   │   ├── uploadToS3.js        # Upload de archivos
│   │   │   └── communityAccess.js   # Control de acceso a comunidades
│   │   │
│   │   ├── routes/
│   │   │   ├── index.js             # Router principal
│   │   │   ├── authRoutes.js        # Rutas de autenticación
│   │   │   ├── profileRoutes.js     # Rutas de perfil
│   │   │   ├── postRoutes.js        # Rutas de posts
│   │   │   ├── commentRoutes.js     # Rutas de comentarios
│   │   │   ├── contactRoutes.js     # Rutas de contactos
│   │   │   ├── communityRoutes.js   # Rutas de comunidades
│   │   │   ├── userRoutes.js        # Rutas de usuarios
│   │   │   ├── adminRoutes.js       # Rutas administrativas
│   │   │   └── feedRoutes.js        # Feed público
│   │   │
│   │   ├── services/                # Lógica de negocio
│   │   │   ├── authService.js       # Autenticación y JWT
│   │   │   ├── profileService.js    # Gestión de perfiles
│   │   │   ├── postService.js       # Lógica de posts
│   │   │   ├── commentService.js    # Lógica de comentarios
│   │   │   ├── reactionService.js   # Lógica de reacciones
│   │   │   ├── contactService.js    # Red de contactos
│   │   │   ├── communityService.js  # Lógica de comunidades
│   │   │   ├── shareService.js      # Sistema de compartidos
│   │   │   ├── adminService.js      # Servicios administrativos
│   │   │   ├── emailService.js      # Envío de emails
│   │   │   └── notificationService.js # Notificaciones
│   │   │
│   │   ├── utils/
│   │   │   ├── errorHandler.js      # Wrapper async/await
│   │   │   └── responseFormatter.js # Formatters centralizados
│   │   │
│   │   ├── validators/              # Validaciones manuales
│   │   │   ├── authValidators.js    # Validaciones de auth
│   │   │   ├── postValidators.js    # Validaciones de posts
│   │   │   ├── profileValidators.js # Validaciones de perfil
│   │   │   ├── communityValidators.js # Validaciones de comunidades
│   │   │   └── baseValidator.js     # Utilidades de validación
│   │   │
│   │   └── mails/                   # Sistema de emails
│   │       ├── templates/           # Plantillas HTML
│   │       ├── components/          # Componentes reutilizables
│   │       ├── styles/              # Estilos CSS
│   │       └── utils/               # Utilidades de email
│   │
│   └── database/
│       ├── models/                  # Modelos Sequelize
│       │   ├── user.js              # Usuario principal
│       │   ├── role.js              # Roles del sistema
│       │   ├── businessProfile.js   # Perfiles de empresa
│       │   ├── post.js              # Posts de usuarios
│       │   ├── comment.js           # Comentarios
│       │   ├── reply.js             # Respuestas a comentarios
│       │   ├── reaction.js          # Reacciones
│       │   ├── replyReaction.js     # Reacciones a replies
│       │   ├── contactRequest.js    # Solicitudes de contacto
│       │   ├── contact.js           # Contactos establecidos
│       │   ├── community.js         # Comunidades
│       │   ├── communityRequest.js  # Solicitudes a comunidades
│       │   ├── communityMember.js   # Miembros de comunidades
│       │   ├── share.js             # Posts compartidos
│       │   ├── refreshToken.js      # Tokens de refresh
│       │   └── userToken.js         # Tokens de verificación
│       │
│       ├── migrations/              # Migraciones (vacío - force sync)
│       ├── seeders/                 # Datos de demostración
│       ├── config.cjs               # Configuración Sequelize
│       ├── connection.js            # Conexión PostgreSQL
│       └── manager.js               # Database Manager
│
├── documentacion/                   # Documentación completa
├── tests/                          # Tests unitarios e integración
├── scripts/                        # Scripts de utilidad
├── server.js                       # Punto de entrada
├── package.json                    # Dependencias
├── CHANGELOG.md                    # Historial de cambios
└── README.md                       # Documentación principal
```

---

## 🗄️ Modelo de Datos

### Diagrama ER Principal

```
┌─────────────────┐    1:N    ┌─────────────────┐
│      User       │◄──────────┤      Post       │
├─────────────────┤           ├─────────────────┤
│ id (UUID)       │           │ id (UUID)       │
│ email           │           │ userId (FK)     │
│ passwordHash    │           │ content         │
│ firstName       │           │ mediaUrl        │
│ lastName        │           │ visibility      │
│ phone           │           │ communityId     │
│ avatarUrl       │           └─────────────────┘
│ roleId (FK)     │                    │
└─────────────────┘                    │ 1:N
         │                             ▼
         │ 1:1                ┌─────────────────┐
         ▼                    │    Comment      │
┌─────────────────┐           ├─────────────────┤
│ BusinessProfile │           │ id (UUID)       │
├─────────────────┤           │ postId (FK)     │
│ id (UUID)       │           │ userId (FK)     │
│ userId (FK)     │           │ content         │
│ businessName    │           └─────────────────┘
│ representative  │                    │
│ locality        │                    │ 1:N
│ address         │                    ▼
│ industry        │           ┌─────────────────┐
│ statuteUrl      │           │     Reply       │
└─────────────────┘           ├─────────────────┤
                              │ id (UUID)       │
┌─────────────────┐           │ commentId (FK)  │
│      Role       │           │ userId (FK)     │
├─────────────────┤           │ content         │
│ id (INT)        │           └─────────────────┘
│ key             │
│ name            │           ┌─────────────────┐
│ description     │           │    Reaction     │
└─────────────────┘           ├─────────────────┤
                              │ id (UUID)       │
┌─────────────────┐           │ postId (FK)     │
│   Community     │           │ userId (FK)     │
├─────────────────┤           │ type            │
│ id (UUID)       │           └─────────────────┘
│ name            │
│ description     │           ┌─────────────────┐
│ creatorId (FK)  │           │    Contact      │
│ isPrivate       │           ├─────────────────┤
│ logoUrl         │           │ id (UUID)       │
└─────────────────┘           │ userId (FK)     │
                              │ contactId (FK)  │
                              │ status          │
                              └─────────────────┘
```

### Entidades Principales

#### **1. User - Usuario Principal**
```javascript
{
  id: UUID,
  email: String (unique),
  passwordHash: String,
  firstName: String,
  lastName: String,
  phone: String,
  avatarUrl: String,
  bannerUrl: String,
  bio: String,
  province: String,
  city: String,
  industry: String,
  company: String,
  roleId: Integer (FK),
  emailVerified: Boolean,
  isActive: Boolean,
  isDeleted: Boolean
}
```

#### **2. Post - Contenido Social**
```javascript
{
  id: UUID,
  userId: UUID (FK),
  communityId: UUID (FK, nullable),
  content: Text,
  mediaUrl: String,
  visibility: Enum ['public', 'private', 'connections'],
  isDeleted: Boolean
}
```

#### **3. Community - Comunidades**
```javascript
{
  id: UUID,
  name: String,
  description: Text,
  creatorId: UUID (FK),
  isPrivate: Boolean,
  logoUrl: String,
  isDeleted: Boolean
}
```

---

## 🔧 Componentes Principales

### 1. **Database Manager** (`database/manager.js`)

```javascript
class DatabaseManager {
    constructor() {
        const env = process.env.NODE_ENV || 'development';
        const dbConfig = config[env];
        
        this.sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
        this.models = {};
        this.initializeModels();
        this.setupAssociations();
    }

    initializeModels() {
        // Inicializar todos los modelos
        this.models.User = UserModel(this.sequelize, Sequelize.DataTypes);
        this.models.Post = PostModel(this.sequelize);
        this.models.Comment = CommentModel(this.sequelize);
        // ... otros modelos
    }

    setupAssociations() {
        const { User, Post, Comment, Reaction, Community } = this.models;
        
        // User associations
        User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
        User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });
        User.hasMany(Post, { foreignKey: 'userId', as: 'posts' });
        
        // Post associations
        Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });
        Post.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        Post.hasMany(Comment, { foreignKey: 'postId', as: 'comments' });
        Post.hasMany(Reaction, { foreignKey: 'postId', as: 'reactions' });
        
        // Comment associations
        Comment.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
        Comment.belongsTo(User, { foreignKey: 'userId', as: 'author' });
        Comment.hasMany(Reply, { foreignKey: 'commentId', as: 'replies' });
        
        // Community associations
        Community.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });
        Community.hasMany(Post, { foreignKey: 'communityId', as: 'posts' });
    }
}

export default new DatabaseManager();
```

### 2. **Response Formatters** (`utils/responseFormatter.js`)

```javascript
// Formatter para usuarios en contactos
export const formatContactUserResponse = (user) => {
    if (user.get) {
        const plainUser = user.get({ plain: true });
        return {
            id: plainUser.id,
            firstName: plainUser.firstName,
            lastName: plainUser.lastName,
            avatarUrl: plainUser.avatarUrl,
            bannerUrl: plainUser.bannerUrl,
            bio: plainUser.bio,
            province: plainUser.province,
            city: plainUser.city,
            industry: plainUser.industry,
            company: plainUser.company,
            phone: plainUser.phone,
            emailVerified: plainUser.emailVerified,
            role: plainUser.role || { key: 'persona' }
        };
    }
    
    // Para objetos planos (SQL raw)
    return {
        id: user.id,
        firstName: user.firstName || user.first_name,
        lastName: user.lastName || user.last_name,
        avatarUrl: user.avatarUrl || user.avatar_url,
        // ... otros campos con fallback snake_case
    };
};

// Formatter para posts
export const formatPostResponse = (post, user, reactions = [], userReaction = null, comments = []) => {
    const reactionCounts = reactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

    return {
        id: post.id,
        userId: post.userId,
        communityId: post.communityId,
        content: post.content,
        mediaUrl: post.mediaUrl,
        visibility: post.visibility,
        isDeleted: post.isDeleted,
        created_at: post.created_at || post.createdAt,
        updated_at: post.updated_at || post.updatedAt,
        author: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            avatarUrl: user.avatarUrl
        },
        reactions: reactions,
        type: 'post',
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        comments: comments || []
    };
};
```

### 3. **Authentication Service** (`services/authService.js`)

```javascript
class AuthService {
    /**
     * Registro de usuarios con roles específicos
     */
    async register(userData) {
        const { email, password, roleKey = 'persona' } = userData;
        
        // Validar que el email no exista
        const existingUser = await User.findOne({ where: { email: email.toLowerCase().trim() } });
        if (existingUser) {
            throw new Error('Email already exists');
        }

        // Obtener rol
        const role = await Role.findOne({ where: { key: roleKey } });
        if (!role) {
            throw new Error('Invalid role');
        }

        const transaction = await databaseManager.sequelize.transaction();
        
        try {
            // Crear usuario
            const user = await User.create({
                email: email.toLowerCase().trim(),
                passwordHash: password, // Hook lo hashea automáticamente
                firstName: userData.firstName,
                lastName: userData.lastName,
                phone: userData.phone,
                roleId: role.id
            }, { transaction });

            // Crear perfil de negocio si es empresa o parque
            if (['empresa', 'parque_industrial'].includes(roleKey)) {
                await BusinessProfile.create({
                    userId: user.id,
                    businessName: userData.businessName,
                    representative: userData.representative,
                    locality: userData.locality,
                    address: userData.address,
                    industry: userData.industry
                }, { transaction });
            }

            // Generar tokens
            const { accessToken, refreshToken } = await this.generateTokenPair(user);

            await transaction.commit();
            
            return {
                user: formatUserResponse(user, role),
                tokens: { accessToken, refreshToken }
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Login con JWT y refresh tokens
     */
    async login(credentials, res) {
        const { email, password } = credentials;
        
        const user = await User.scope('withPassword').findOne({
            where: { email: email.toLowerCase().trim() },
            include: [{ model: Role, as: 'role' }]
        });

        if (!user || !await user.checkPassword(password)) {
            throw new Error('Invalid credentials');
        }

        // Generar tokens
        const { accessToken, refreshToken } = await this.generateTokenPair(user);
        
        // Configurar cookies
        this.setAuthCookies(res, accessToken, refreshToken);
        
        return {
            user: formatUserResponse(user, user.role),
            tokens: { accessToken, refreshToken }
        };
    }

    /**
     * Refresh tokens con rotación
     */
    async refreshTokens(oldRefreshToken) {
        const decoded = jwt.verify(oldRefreshToken, TOKEN_CONFIG.REFRESH_TOKEN_SECRET);
        
        const storedToken = await RefreshToken.findOne({
            where: { jti: decoded.jti, isRevoked: false },
            include: [{ model: User, as: 'user' }]
        });

        if (!storedToken || !await storedToken.validateToken(oldRefreshToken)) {
            throw new Error('Invalid refresh token');
        }

        // Revocar token viejo
        await storedToken.update({ isRevoked: true });
        
        // Generar nuevo par
        const { accessToken, refreshToken } = await this.generateTokenPair(storedToken.user);
        
        return { accessToken, refreshToken, user: storedToken.user };
    }
}
```

---

## 🔄 Flujo de Datos

### 1. **Autenticación y Registro**

```mermaid
graph TD
    A[Cliente envía credenciales] --> B[Validar entrada]
    B --> C[Verificar email único]
    C --> D{¿Email existe?}
    D -->|Sí| E[Error 409: Email exists]
    D -->|No| F[Hash password]
    F --> G[Crear usuario]
    G --> H[Crear perfil negocio si aplica]
    H --> I[Generar JWT tokens]
    I --> J[Configurar cookies]
    J --> K[Respuesta exitosa]
```

### 2. **Creación de Posts**

```mermaid
graph TD
    A[Usuario crea post] --> B[Validar contenido]
    B --> C[Upload media a S3]
    C --> D[Crear post en BD]
    D --> E[Formatear respuesta]
    E --> F[Retornar post creado]
```

### 3. **Sistema de Contactos**

```mermaid
graph TD
    A[Enviar solicitud] --> B[Validar usuarios]
    B --> C[Verificar no duplicado]
    C --> D[Crear ContactRequest]
    D --> E[Notificar destinatario]
    E --> F[Respuesta exitosa]
    
    G[Aceptar solicitud] --> H[Validar ownership]
    H --> I[Crear Contact bidireccional]
    I --> J[Actualizar request status]
    J --> K[Notificar remitente]
```

---

## ⚡ Optimizaciones de Performance

### 1. **Database Manager Centralizado**
```javascript
// Una sola instancia de Sequelize compartida
export default new DatabaseManager();

// Uso en services
import dbManager from '../../database/manager.js';
const { User, Post, Comment } = dbManager.models;
```

### 2. **Promise.all para Operaciones Paralelas**
```javascript
// Optimización en services
const [post, user, reactions] = await Promise.all([
    Post.create(data),
    User.findByPk(userId),
    Reaction.findAll({ where: { postId } })
]);
```

### 3. **Queries Optimizadas con Attributes**
```javascript
// Solo traer campos necesarios
const users = await User.findAll({
    attributes: ['id', 'firstName', 'lastName', 'avatarUrl'],
    include: [{
        model: Role,
        as: 'role',
        attributes: ['key', 'name']
    }]
});
```

### 4. **Timestamps en snake_case**
```javascript
// OBLIGATORIO: Usar snake_case en queries
order: [['created_at', 'DESC']]
where: { created_at: { [Op.gte]: startDate } }

// Configuración de modelos
{
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
}
```

---

## 🔒 Seguridad

### 1. **JWT con Refresh Tokens**
```javascript
// Tokens de corta duración
ACCESS_TOKEN_EXPIRES_IN: '15m'
REFRESH_TOKEN_EXPIRES_IN: '7d'

// Rotación automática
await storedToken.update({ isRevoked: true });
const newTokens = await this.generateTokenPair(user);
```

### 2. **Password Hashing**
```javascript
// Hooks automáticos en modelo User
hooks: {
    beforeCreate: async (user) => {
        if (user.passwordHash) {
            user.passwordHash = await bcrypt.hash(user.passwordHash, 12);
        }
    }
}
```

### 3. **Validaciones Manuales**
```javascript
// Validaciones específicas por endpoint
export const validateUserRegistration = (req, res, next) => {
    const { email, password, roleKey } = req.body;
    const errors = [];

    if (!isValidEmail(email)) {
        errors.push('Invalid email format');
    }
    
    if (!isValidPassword(password)) {
        errors.push('Password must be at least 8 characters with uppercase, number and special character');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    
    next();
};
```

---

## 🚀 Escalabilidad

### Horizontal
- **Load Balancer**: Múltiples instancias del backend
- **Database**: PostgreSQL con read replicas
- **Cache**: Redis para sesiones y queries frecuentes
- **CDN**: CloudFront para assets estáticos

### Vertical
- **CPU**: Optimizado para I/O intensivo
- **Memoria**: 4GB mínimo, 8GB recomendado
- **Almacenamiento**: SSD para base de datos
- **Conexiones**: Pool de 20 conexiones máximo

### Límites Actuales
- **Usuarios**: Ilimitados
- **Posts**: Ilimitados por usuario
- **Archivos**: 100MB máximo por upload
- **Conexiones**: 1000 contactos máximo por usuario

---

## 📊 Métricas del Sistema

### Capacidad Estimada
- **Usuarios activos**: 10,000+ simultáneos
- **Posts diarios**: 50,000+
- **Interacciones**: 500,000+ diarias
- **Storage**: 1TB+ para media files

### Performance Benchmarks
- **Login**: < 500ms
- **Crear post**: < 1 segundo
- **Feed loading**: < 800ms
- **Búsqueda usuarios**: < 300ms

---

## 🔄 Integración con Microservicios

### 1. **Chat & Notifications Microservice**
```javascript
// Notificaciones en tiempo real
await notificationService.sendNotification({
    userId: targetUserId,
    type: 'contact_request',
    data: { fromUser: currentUser }
});
```

### 2. **Ads Microservice**
```javascript
// Validación de clientes para anuncios
app.get('/api/v1/users/:id/validate', (req, res) => {
    // Endpoint para validar usuarios desde ads microservice
});
```

---

## 📈 Roadmap Técnico

### Fase Actual ✅
- [x] Sistema de usuarios completo
- [x] Posts y comentarios
- [x] Red de contactos
- [x] Comunidades básicas
- [x] Sistema de reacciones
- [x] Autenticación JWT
- [x] Sistema de emails
- [x] Panel administrativo

### Próximas Fases
- [ ] Sistema de notificaciones push
- [ ] Chat en tiempo real
- [ ] Búsqueda avanzada con Elasticsearch
- [ ] Analytics y métricas
- [ ] API GraphQL
- [ ] Microservicios adicionales

Esta arquitectura garantiza escalabilidad, mantenibilidad y performance óptima para la plataforma social industrial APIA.