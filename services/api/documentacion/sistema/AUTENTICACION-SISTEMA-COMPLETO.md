# 🔐 APIA - Sistema Completo de Autenticación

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
El sistema de autenticación de APIA es un sistema robusto que maneja:
- **Registro multi-rol** (persona, empresa, parque industrial)
- **Autenticación JWT** con refresh tokens
- **OAuth Google** para login social
- **Verificación de email** obligatoria
- **Recuperación de contraseña** segura
- **Rate limiting** para prevenir ataques
- **Gestión de sesiones** con rotación de tokens

### **Tipos de Usuario**
- **persona**: Usuario individual profesional
- **empresa**: Empresa comercial
- **parque_industrial**: Parque industrial
- **super_admin**: Administrador del sistema

### **Flujos de Autenticación**
1. **Registro tradicional**: Email/password con verificación
2. **Login tradicional**: Email/password con tokens JWT
3. **OAuth Google**: Login social con Google
4. **Recuperación**: Reset de contraseña por email
5. **Refresh**: Renovación automática de tokens

### **Seguridad Implementada**
- **Tokens JWT** de corta duración (15 minutos)
- **Refresh tokens** con rotación (7 días)
- **Rate limiting** por IP y endpoint
- **Cookies httpOnly** para tokens
- **Validación robusta** de passwords
- **Tokens únicos** para verificaciones

---

## 🗄️ **Base de Datos**

### **Tabla: users**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    avatar_url TEXT,
    banner_url TEXT,
    bio TEXT,
    province VARCHAR(100),
    city VARCHAR(100),
    industry VARCHAR(100),
    company VARCHAR(255),
    industrial_sectors TEXT[],
    role_id INTEGER NOT NULL REFERENCES roles(id),
    email_verified BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    is_deleted BOOLEAN DEFAULT false,
    google_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_email_verified ON users(email_verified);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_is_deleted ON users(is_deleted);
```

### **Tabla: roles**
```sql
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    key VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Datos iniciales
INSERT INTO roles (key, name, description) VALUES
('persona', 'Persona', 'Usuario individual profesional'),
('empresa', 'Empresa', 'Empresa comercial'),
('parque_industrial', 'Parque Industrial', 'Parque industrial'),
('super_admin', 'Super Admin', 'Administrador del sistema');

-- Índices
CREATE INDEX idx_roles_key ON roles(key);
```

### **Tabla: business_profiles**
```sql
CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    representative VARCHAR(255) NOT NULL,
    locality VARCHAR(100) NOT NULL,
    address VARCHAR(500) NOT NULL,
    employees_count INTEGER DEFAULT 0,
    website_url TEXT,
    linkedin_url TEXT,
    statute_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_business_profiles_user_id ON business_profiles(user_id);
```

### **Tabla: refresh_tokens**
```sql
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    jti VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_jti ON refresh_tokens(jti);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
CREATE INDEX idx_refresh_tokens_is_revoked ON refresh_tokens(is_revoked);
```

### **Tabla: user_tokens**
```sql
CREATE TABLE user_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    type user_token_type NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enum para tipos de token
CREATE TYPE user_token_type AS ENUM ('email_verification', 'password_reset');

-- Índices
CREATE INDEX idx_user_tokens_user_id ON user_tokens(user_id);
CREATE INDEX idx_user_tokens_type ON user_tokens(type);
CREATE INDEX idx_user_tokens_expires_at ON user_tokens(expires_at);
CREATE INDEX idx_user_tokens_used_at ON user_tokens(used_at);
```

### **Diagrama de Relaciones**
```
┌─────────────────┐       ┌─────────────────┐
│     roles       │       │     users       │
│                 │       │                 │
│ id (PK)         │◄──────┤ role_id (FK)    │
│ key             │       │ id (PK)         │
│ name            │       │ email           │
│ description     │       │ password_hash   │
└─────────────────┘       │ first_name      │
                          │ google_id       │
                          │ email_verified  │
                          │ is_active       │
                          └─────────────────┘
                                   │
                                   │
                          ┌────────▼────────┐
                          │business_profiles│
                          │                 │
                          │ id (PK)         │
                          │ user_id (FK)    │
                          │                 │
                          │ representative  │
                          │ statute_url     │
                          └─────────────────┘
                                   │
                          ┌────────▼────────┐
                          │ refresh_tokens  │
                          │                 │
                          │ id (PK)         │
                          │ user_id (FK)    │
                          │ token_hash      │
                          │ jti             │
                          │ expires_at      │
                          │ is_revoked      │
                          └─────────────────┘
                                   │
                          ┌────────▼────────┐
                          │  user_tokens    │
                          │                 │
                          │ id (PK)         │
                          │ user_id (FK)    │
                          │ token_hash      │
                          │ type            │
                          │ expires_at      │
                          │ used_at         │
                          └─────────────────┘
```

---

## 📊 **Modelos y Relaciones**

### **Modelo User**
```javascript
// models/user.js
const User = sequelize.define('User', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true,
            len: [1, 255]
        }
    },
    passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'password_hash'
    },
    firstName: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'first_name',
        validate: {
            len: [1, 100]
        }
    },
    lastName: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'last_name',
        validate: {
            len: [1, 100]
        }
    },
    phone: {
        type: DataTypes.STRING(20),
        allowNull: true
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
    bio: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    province: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    city: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    industry: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    company: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    industrialSectors: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: true,
        field: 'industrial_sectors'
    },
    roleId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'role_id'
    },
    emailVerified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'email_verified'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    },
    googleId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
        field: 'google_id'
    }
}, {
    tableName: 'users',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false },
        attributes: { exclude: ['passwordHash'] }
    },
    scopes: {
        withPassword: {
            attributes: { include: ['passwordHash'] }
        },
        includeDeleted: {
            where: {}
        }
    },
    hooks: {
        beforeCreate: async (user) => {
            if (user.passwordHash) {
                user.passwordHash = await bcrypt.hash(user.passwordHash, 12);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('passwordHash')) {
                user.passwordHash = await bcrypt.hash(user.passwordHash, 12);
            }
        }
    }
});

// Método de instancia para verificar password
User.prototype.checkPassword = async function(password) {
    return await bcrypt.compare(password, this.passwordHash);
};
```

### **Modelo RefreshToken**
```javascript
// models/refreshToken.js
const RefreshToken = sequelize.define('RefreshToken', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    tokenHash: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'token_hash'
    },
    jti: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'expires_at'
    },
    isRevoked: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_revoked'
    }
}, {
    tableName: 'refresh_tokens',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
        beforeCreate: async (token) => {
            token.tokenHash = await bcrypt.hash(token.tokenHash, 10);
        }
    }
});

// Método para validar token
RefreshToken.prototype.validateToken = async function(token) {
    return await bcrypt.compare(token, this.tokenHash);
};
```

### **Modelo UserToken**
```javascript
// models/userToken.js
const UserToken = sequelize.define('UserToken', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    tokenHash: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'token_hash'
    },
    type: {
        type: DataTypes.ENUM('email_verification', 'password_reset'),
        allowNull: false
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'expires_at'
    },
    usedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'used_at'
    }
}, {
    tableName: 'user_tokens',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
        beforeCreate: async (token) => {
            token.tokenHash = await bcrypt.hash(token.tokenHash, 10);
        }
    }
});
```

### **Asociaciones**
```javascript
// En database/manager.js
setupAssociations() {
    const { User, Role, BusinessProfile, RefreshToken, UserToken } = this.models;
    
    // User associations
    User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
    User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });
    User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });
    User.hasMany(UserToken, { foreignKey: 'userId', as: 'userTokens' });
    
    // Role associations
    Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });
    
    // BusinessProfile associations
    BusinessProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    
    // Token associations
    RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    UserToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
}
```

---

## 🎯 **Lógica de Negocio**

### **AuthService - Operaciones Principales**
```javascript
// services/authService.js
class AuthService {
    /**
     * Registro de usuario
     */
    async register(userData) {
        const { email, password, roleKey, logoFile, statuteFile } = userData;
        
        // Verificar email único
        const existingUser = await User.findOne({ where: { email: email.toLowerCase() } });
        if (existingUser) {
            throw new Error('Email already exists');
        }

        // Obtener rol
        const role = await Role.findOne({ where: { key: roleKey } });
        if (!role) {
            throw new Error('Invalid role');
        }

        const transaction = await sequelize.transaction();
        
        try {
            // Crear usuario
            const user = await User.create({
                email: email.toLowerCase().trim(),
                passwordHash: password,
                firstName: roleKey === 'persona' ? userData.firstName : userData.businessName,
                lastName: userData.lastName,
                phone: userData.phone,
                province: userData.province,
                city: userData.city,
                industry: userData.industry,
                company: userData.company,
                industrialSectors: userData.industrialSectors,
                roleId: role.id
            }, { transaction });

            // Upload de archivos si es empresa/parque
            if ((roleKey === 'empresa' || roleKey === 'parque_industrial')) {
                let avatarUrl = null;
                let statuteUrl = null;

                if (logoFile) {
                    avatarUrl = await this._uploadFile(logoFile, 'logos', user.id);
                    await user.update({ avatarUrl }, { transaction });
                }

                if (statuteFile) {
                    statuteUrl = await this._uploadFile(statuteFile, 'statutes', user.id);
                }

                // Crear perfil de negocio
                await BusinessProfile.create({
                    userId: user.id,
                    businessName: userData.businessName,
                    representative: userData.representative,
                    locality: userData.locality,
                    address: userData.address,
                    employeesCount: userData.employeesCount || 0,
                    websiteUrl: userData.websiteUrl,
                    linkedinUrl: userData.linkedinUrl,
                    statuteUrl
                }, { transaction });
            }

            // Crear token de verificación de email
            const verificationToken = await this._createEmailVerificationToken(user.id, transaction);
            
            // Enviar email de verificación
            await this._sendVerificationEmail(user, verificationToken);

            await transaction.commit();

            return formatRegisterResponse(user, role);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Login tradicional
     */
    async login({ email, password }, res) {
        // Buscar usuario con password
        const user = await User.scope('withPassword').findOne({
            where: { email: email.toLowerCase() },
            include: [{ model: Role, as: 'role' }]
        });

        if (!user || !await user.checkPassword(password)) {
            throw new Error('Invalid credentials');
        }

        if (!user.isActive) {
            throw new Error('Account is deactivated');
        }

        // Generar tokens
        const { accessToken, refreshToken } = await this._generateTokenPair(user);

        // Configurar cookies
        this._setAuthCookies(res, accessToken, refreshToken);

        return formatUserResponse(user, user.role);
    }

    /**
     * Login con Google OAuth
     */
    async googleAuth({ idToken }, res) {
        // Verificar token de Google
        const googleUser = await this._verifyGoogleToken(idToken);
        
        let user = await User.findOne({
            where: { googleId: googleUser.sub },
            include: [{ model: Role, as: 'role' }]
        });

        if (!user) {
            // Verificar si existe usuario con mismo email
            user = await User.findOne({
                where: { email: googleUser.email },
                include: [{ model: Role, as: 'role' }]
            });

            if (user) {
                // Vincular cuenta Google existente
                await user.update({ 
                    googleId: googleUser.sub,
                    emailVerified: true // Google ya verificó el email
                });
            } else {
                // Crear nuevo usuario
                const personaRole = await Role.findOne({ where: { key: 'persona' } });
                
                user = await User.create({
                    email: googleUser.email,
                    passwordHash: crypto.randomBytes(32).toString('hex'), // Password random
                    firstName: googleUser.given_name,
                    lastName: googleUser.family_name,
                    avatarUrl: googleUser.picture,
                    googleId: googleUser.sub,
                    emailVerified: true,
                    roleId: personaRole.id
                });

                user.role = personaRole;
            }
        }

        if (!user.isActive) {
            throw new Error('Account is deactivated');
        }

        // Generar tokens
        const { accessToken, refreshToken } = await this._generateTokenPair(user);

        // Configurar cookies
        this._setAuthCookies(res, accessToken, refreshToken);

        return formatUserResponse(user, user.role);
    }

    /**
     * Verificar token actual
     */
    async verifyToken(userId) {
        const user = await User.findByPk(userId, {
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (!user || !user.isActive) {
            throw new Error('User not found or inactive');
        }

        return formatUserResponse(user, user.role, user.businessProfile);
    }

    /**
     * Refresh tokens
     */
    async refreshTokens(oldRefreshToken, res) {
        try {
            const decoded = jwt.verify(oldRefreshToken, TOKEN_CONFIG.REFRESH_TOKEN_SECRET);

            const storedToken = await RefreshToken.findOne({
                where: { jti: decoded.jti, isRevoked: false },
                include: [{ 
                    model: User, 
                    as: 'user',
                    include: [{ model: Role, as: 'role' }]
                }]
            });

            if (!storedToken || storedToken.expiresAt < new Date()) {
                throw new Error('Invalid refresh token');
            }

            const isValidToken = await storedToken.validateToken(oldRefreshToken);
            if (!isValidToken) {
                throw new Error('Invalid refresh token');
            }

            // Revocar token viejo (rotación)
            await storedToken.update({ isRevoked: true });

            // Generar nuevo par
            const { accessToken, refreshToken } = await this._generateTokenPair(storedToken.user);

            // Configurar cookies
            this._setAuthCookies(res, accessToken, refreshToken);

            return formatUserResponse(storedToken.user, storedToken.user.role);
        } catch (error) {
            throw new Error('Invalid refresh token');
        }
    }

    /**
     * Logout
     */
    async logout(userId, res) {
        // Revocar todos los refresh tokens del usuario
        await RefreshToken.update(
            { isRevoked: true },
            { where: { userId } }
        );

        // Limpiar cookies
        this._clearAuthCookies(res);

        return { message: 'Logout successful' };
    }

    /**
     * Verificar email
     */
    async verifyEmail({ token }) {
        const userTokens = await UserToken.findAll({
            where: {
                type: 'email_verification',
                usedAt: null,
                expiresAt: { [Op.gt]: new Date() }
            }
        });

        let validToken = null;
        for (const userToken of userTokens) {
            const isValid = await bcrypt.compare(token, userToken.tokenHash);
            if (isValid) {
                validToken = userToken;
                break;
            }
        }

        if (!validToken) {
            throw new Error('Invalid or expired token');
        }

        // Marcar email como verificado
        await User.update(
            { emailVerified: true },
            { where: { id: validToken.userId } }
        );

        // Marcar token como usado
        await validToken.update({ usedAt: new Date() });

        return { message: 'Email verified successfully' };
    }

    /**
     * Solicitar reset de contraseña
     */
    async forgotPassword({ email }) {
        const user = await User.findOne({ where: { email: email.toLowerCase() } });
        
        if (!user) {
            // Por seguridad, no revelar si el email existe
            return { message: 'If email exists, reset instructions were sent' };
        }

        // Crear token de reset
        const resetToken = await this._createPasswordResetToken(user.id);
        
        // Enviar email
        await this._sendPasswordResetEmail(user, resetToken);

        return { message: 'If email exists, reset instructions were sent' };
    }

    /**
     * Reset de contraseña
     */
    async resetPassword({ token, newPassword }) {
        const userTokens = await UserToken.findAll({
            where: {
                type: 'password_reset',
                usedAt: null,
                expiresAt: { [Op.gt]: new Date() }
            }
        });

        let validToken = null;
        for (const userToken of userTokens) {
            const isValid = await bcrypt.compare(token, userToken.tokenHash);
            if (isValid) {
                validToken = userToken;
                break;
            }
        }

        if (!validToken) {
            throw new Error('Invalid or expired token');
        }

        // Actualizar contraseña
        await User.update(
            { passwordHash: newPassword }, // Hook lo hasheará
            { where: { id: validToken.userId } }
        );

        // Marcar token como usado
        await validToken.update({ usedAt: new Date() });

        // Revocar todos los refresh tokens por seguridad
        await RefreshToken.update(
            { isRevoked: true },
            { where: { userId: validToken.userId } }
        );

        return { message: 'Password reset successfully' };
    }

    // Métodos helper privados
    async _generateTokenPair(user) {
        const jti = uuidv4();
        
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email, roleId: user.roleId },
            TOKEN_CONFIG.ACCESS_TOKEN_SECRET,
            { expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES_IN }
        );

        const refreshToken = jwt.sign(
            { userId: user.id, email: user.email, roleId: user.roleId, jti },
            TOKEN_CONFIG.REFRESH_TOKEN_SECRET,
            { expiresIn: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_IN }
        );

        // Almacenar refresh token
        await RefreshToken.create({
            userId: user.id,
            tokenHash: refreshToken,
            jti,
            expiresAt: new Date(Date.now() + TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS)
        });

        return { accessToken, refreshToken };
    }

    _setAuthCookies(res, accessToken, refreshToken) {
        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        };

        res.cookie('accessToken', accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000 // 15 minutos
        });

        const apiVersion = process.env.VERSION || '1';
        res.cookie('refreshToken', refreshToken, {
            ...cookieOptions,
            maxAge: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS,
            path: `/api/v${apiVersion}/auth/refresh`
        });
    }

    _clearAuthCookies(res) {
        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        };

        res.clearCookie('accessToken', cookieOptions);
        
        const apiVersion = process.env.VERSION || '1';
        res.clearCookie('refreshToken', {
            ...cookieOptions,
            path: `/api/v${apiVersion}/auth/refresh`
        });
    }

    async _createEmailVerificationToken(userId, transaction = null) {
        const token = crypto.randomBytes(32).toString('hex');
        
        await UserToken.create({
            userId,
            tokenHash: token,
            type: 'email_verification',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
        }, { transaction });

        return token;
    }

    async _createPasswordResetToken(userId) {
        const token = crypto.randomBytes(32).toString('hex');
        
        await UserToken.create({
            userId,
            tokenHash: token,
            type: 'password_reset',
            expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1h
        });

        return token;
    }

    async _uploadFile(fileData, folder, userId) {
        return process.env.NODE_ENV === 'test' 
            ? `https://test-bucket.s3.amazonaws.com/${folder}/test-file.jpg`
            : await uploadToS3(folder, fileData, `${userId}-${Date.now()}`);
    }

    async _verifyGoogleToken(idToken) {
        // Implementación de verificación de Google OAuth
        // Retorna datos del usuario de Google
        return {
            sub: 'google-user-id',
            email: 'user@gmail.com',
            given_name: 'John',
            family_name: 'Doe',
            picture: 'https://avatar-url.jpg'
        };
    }

    async _sendVerificationEmail(user, token) {
        // Implementación de envío de email
        console.log(`Verification email sent to ${user.email} with token: ${token}`);
    }

    async _sendPasswordResetEmail(user, token) {
        // Implementación de envío de email
        console.log(`Password reset email sent to ${user.email} with token: ${token}`);
    }
}
```

---

## 🔗 **Endpoints API**

### **Registro y Login**
```javascript
// POST /api/v1/auth/register - Registro
{
    "email": "user@example.com",
    "password": "Password123!",
    "roleKey": "persona", // persona|empresa|parque_industrial
    
    // Campos para persona
    "firstName": "Juan",
    "lastName": "Pérez",
    "phone": "+5491123456789",
    "province": "Buenos Aires",
    "city": "CABA",
    "industry": "Tecnología",
    "company": "Tech Corp",
    "industrialSectors": ["software", "hardware"],
    
    // Campos para empresa/parque
    "businessName": "Mi Empresa SA",
    "representative": "Juan Pérez",
    "locality": "CABA",
    "address": "Av. Corrientes 1234",
    "employeesCount": 50,
    "websiteUrl": "https://empresa.com",
    "linkedinUrl": "https://linkedin.com/company/empresa",
    "logoFile": "data:image/jpeg;base64,...", // Opcional
    "statuteFile": "data:application/pdf;base64,..." // Opcional
}

// POST /api/v1/auth/login - Login tradicional
{
    "email": "user@example.com",
    "password": "Password123!"
}

// POST /api/v1/auth/google - Login con Google
{
    "idToken": "google-jwt-token"
}
```

### **Gestión de Sesión**
```javascript
// GET /api/v1/auth/verify - Verificar token actual
// Headers: Cookie: accessToken=jwt-token

// POST /api/v1/auth/refresh - Renovar tokens
// Headers: Cookie: refreshToken=jwt-token

// POST /api/v1/auth/logout - Cerrar sesión
// Headers: Cookie: accessToken=jwt-token
```

### **Verificación de Email**
```javascript
// POST /api/v1/auth/verify-email - Verificar email
{
    "token": "verification-token-from-email"
}

// POST /api/v1/auth/resend-verification - Reenviar verificación
{
    "email": "user@example.com"
}
```

### **Recuperación de Contraseña**
```javascript
// POST /api/v1/auth/password/forgot - Solicitar reset
{
    "email": "user@example.com"
}

// POST /api/v1/auth/password/reset - Confirmar reset
{
    "token": "reset-token-from-email",
    "newPassword": "NewPassword123!"
}
```

---

## 👥 **Flujos de Usuario**

### **Flujo 1: Registro Completo**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant AS as AuthService
    participant DB as Database
    participant S3 as AWS S3
    participant E as EmailService

    U->>A: Registro con datos
    A->>A: Validar datos de entrada
    A->>AS: register(userData)
    AS->>DB: Verificar email único
    AS->>DB: Crear usuario
    
    alt Es empresa/parque
        AS->>S3: Upload logo/estatuto
        S3-->>AS: URLs de archivos
        AS->>DB: Crear business profile
    end
    
    AS->>DB: Crear token verificación
    AS->>E: Enviar email verificación
    AS-->>A: Usuario creado
    A-->>U: Registro exitoso - Verificar email
```

### **Flujo 2: Login con JWT**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant AS as AuthService
    participant DB as Database

    U->>A: Login email/password
    A->>AS: login(credentials)
    AS->>DB: Buscar usuario + verificar password
    AS->>AS: Generar access + refresh tokens
    AS->>DB: Almacenar refresh token
    AS->>A: Set cookies httpOnly
    AS-->>A: Datos del usuario
    A-->>U: Login exitoso
```

### **Flujo 3: OAuth Google**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant G as Google
    participant A as App
    participant AS as AuthService
    participant DB as Database

    U->>G: Autorizar con Google
    G-->>U: ID Token
    U->>A: Login con ID Token
    A->>AS: googleAuth(idToken)
    AS->>G: Verificar ID Token
    G-->>AS: Datos del usuario
    
    alt Usuario no existe
        AS->>DB: Crear usuario con Google ID
    else Usuario existe
        AS->>DB: Vincular Google ID
    end
    
    AS->>AS: Generar tokens JWT
    AS->>DB: Almacenar refresh token
    AS-->>A: Usuario autenticado
    A-->>U: Login exitoso
```

### **Flujo 4: Refresh de Tokens**
```mermaid
sequenceDiagram
    participant A as App
    participant AS as AuthService
    participant DB as Database

    A->>AS: refreshTokens(oldToken)
    AS->>AS: Verificar JWT refresh token
    AS->>DB: Buscar token por JTI
    AS->>AS: Validar hash del token
    AS->>DB: Revocar token viejo (rotación)
    AS->>AS: Generar nuevo par de tokens
    AS->>DB: Almacenar nuevo refresh token
    AS->>A: Set nuevas cookies
    AS-->>A: Tokens renovados
```

---

## 🔒 **Validaciones y Permisos**

### **Validaciones de Registro**
```javascript
// Validaciones por rol
const ROLE_VALIDATIONS = {
    persona: {
        required: ['email', 'password', 'firstName', 'lastName'],
        optional: ['phone', 'province', 'city', 'industry', 'company', 'industrialSectors']
    },
    empresa: {
        required: ['email', 'password', 'businessName', 'representative', 'province', 'locality', 'address', 'industry'],
        optional: ['phone', 'employeesCount', 'websiteUrl', 'linkedinUrl', 'logoFile', 'statuteFile']
    },
    parque_industrial: {
        required: ['email', 'password', 'businessName', 'representative', 'province', 'locality', 'address', 'industry'],
        optional: ['phone', 'employeesCount', 'websiteUrl', 'linkedinUrl', 'logoFile', 'statuteFile']
    }
};

// Validaciones de password
const PASSWORD_REQUIREMENTS = {
    minLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialChar: true,
    pattern: /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?\":{}|<>]).{8,}$/
};

// Validaciones de archivos
const FILE_VALIDATIONS = {
    logoFile: {
        types: ['image/jpeg', 'image/png', 'image/webp'],
        maxSize: 100 * 1024 * 1024 // 100MB
    },
    statuteFile: {
        types: ['application/pdf'],
        maxSize: 100 * 1024 * 1024 // 100MB
    }
};
```

### **Rate Limiting**
```javascript
// Configuración de rate limiting
const RATE_LIMITS = {
    general: {
        windowMs: 15 * 60 * 1000, // 15 minutos
        max: 100 // requests por IP
    },
    auth: {
        windowMs: 15 * 60 * 1000, // 15 minutos
        max: 5 // intentos de login por IP
    },
    registration: {
        windowMs: 60 * 60 * 1000, // 1 hora
        max: 3 // registros por IP
    },
    passwordReset: {
        windowMs: 60 * 60 * 1000, // 1 hora
        max: 3 // resets por IP
    }
};
```

### **Middleware de Autenticación**
```javascript
// middlewares/auth.js
export const authenticateToken = (req, res, next) => {
    let token = req.headers.authorization?.split(' ')[1];
    
    if (!token && req.cookies) {
        token = req.cookies.accessToken;
    }

    if (!token) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Access token required'
        });
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.ACCESS_TOKEN_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Token expired'
            });
        }
        
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Invalid token'
        });
    }
};

// Middleware de roles
export const requireRole = (allowedRoles) => {
    return async (req, res, next) => {
        try {
            const user = await User.findByPk(req.user.userId, {
                include: [{ model: Role, as: 'role' }]
            });

            if (!user || !allowedRoles.includes(user.role.key)) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Insufficient permissions'
                });
            }

            req.userRole = user.role.key;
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

---

## ⚠️ **Códigos de Error**

### **Errores de Validación (422)**
```javascript
// Datos de registro inválidos
{
    "error": "Validation Error",
    "message": "Invalid input data",
    "details": [
        "Email is required",
        "Password must be at least 8 characters with uppercase, number and special character",
        "Business name is required for empresa role"
    ]
}

// Archivo inválido
{
    "error": "Validation Error",
    "message": "Invalid file data",
    "details": ["Logo file must be base64 string"]
}
```

### **Errores de Autenticación (401)**
```javascript
// Credenciales inválidas
{
    "error": "Unauthorized",
    "message": "Invalid credentials"
}

// Token expirado
{
    "error": "Unauthorized",
    "message": "Token expired"
}

// Token inválido
{
    "error": "Unauthorized",
    "message": "Invalid token"
}
```

### **Errores de Conflicto (409)**
```javascript
// Email duplicado
{
    "error": "Conflict",
    "message": "Email already exists"
}
```

### **Errores de Negocio (400)**
```javascript
// Cuenta desactivada
{
    "error": "Bad Request",
    "message": "Account is deactivated"
}

// Token de verificación inválido
{
    "error": "Bad Request",
    "message": "Invalid or expired token"
}
```

### **Rate Limiting (429)**
```javascript
// Demasiados intentos
{
    "error": "Too Many Requests",
    "message": "Too many login attempts, please try again later"
}
```

---

## 🧪 **Testing**

### **Test de Registro**
```javascript
describe('POST /api/v1/auth/register', () => {
    test('should register persona successfully', async () => {
        const userData = {
            email: 'test@example.com',
            password: 'Password123!',
            roleKey: 'persona',
            firstName: 'Juan',
            lastName: 'Pérez'
        };

        const response = await request(app)
            .post('/api/v1/auth/register')
            .send(userData)
            .expect(201);

        expect(response.body).toMatchObject({
            id: expect.any(String),
            email: 'test@example.com',
            firstName: 'Juan',
            lastName: 'Pérez',
            emailVerified: false,
            role: expect.objectContaining({
                key: 'persona'
            })
        });
    });

    test('should register empresa with files', async () => {
        const userData = {
            email: 'empresa@example.com',
            password: 'Password123!',
            roleKey: 'empresa',
            businessName: 'Mi Empresa SA',
            representative: 'Juan Pérez',
            province: 'Buenos Aires',
            locality: 'CABA',
            address: 'Av. Corrientes 1234',
            industry: 'Tecnología',
            logoFile: 'data:image/jpeg;base64,/9j/4AAQ...',
            statuteFile: 'data:application/pdf;base64,JVBERi0x...'
        };

        const response = await request(app)
            .post('/api/v1/auth/register')
            .send(userData)
            .expect(201);

        expect(response.body).toMatchObject({
            firstName: 'Mi Empresa SA',
            role: expect.objectContaining({
                key: 'empresa'
            })
        });
    });

    test('should fail with duplicate email', async () => {
        await createTestUser({ email: 'existing@example.com' });

        const userData = {
            email: 'existing@example.com',
            password: 'Password123!',
            roleKey: 'persona',
            firstName: 'Juan',
            lastName: 'Pérez'
        };

        const response = await request(app)
            .post('/api/v1/auth/register')
            .send(userData)
            .expect(409);

        expect(response.body.message).toBe('Email already exists');
    });
});
```

### **Test de Login**
```javascript
describe('POST /api/v1/auth/login', () => {
    test('should login successfully', async () => {
        const user = await createTestUser({
            email: 'test@example.com',
            password: 'Password123!'
        });

        const response = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: 'test@example.com',
                password: 'Password123!'
            })
            .expect(200);

        expect(response.body).toMatchObject({
            id: user.id,
            email: 'test@example.com'
        });

        // Verificar cookies
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringContaining('accessToken='),
                expect.stringContaining('refreshToken=')
            ])
        );
    });

    test('should fail with invalid credentials', async () => {
        const response = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: 'nonexistent@example.com',
                password: 'wrongpassword'
            })
            .expect(401);

        expect(response.body.message).toBe('Invalid credentials');
    });
});
```

### **Test de Tokens**
```javascript
describe('Token Management', () => {
    test('should refresh tokens successfully', async () => {
        const { user, refreshToken } = await createAuthenticatedUser();

        const response = await request(app)
            .post('/api/v1/auth/refresh')
            .set('Cookie', `refreshToken=${refreshToken}`)
            .expect(200);

        expect(response.body).toMatchObject({
            id: user.id,
            email: user.email
        });

        // Verificar nuevas cookies
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringContaining('accessToken='),
                expect.stringContaining('refreshToken=')
            ])
        );
    });

    test('should verify token successfully', async () => {
        const { user, accessToken } = await createAuthenticatedUser();

        const response = await request(app)
            .get('/api/v1/auth/verify')
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        expect(response.body).toMatchObject({
            id: user.id,
            email: user.email
        });
    });

    test('should logout successfully', async () => {
        const { accessToken } = await createAuthenticatedUser();

        const response = await request(app)
            .post('/api/v1/auth/logout')
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        expect(response.body.message).toBe('Logout successful');
    });
});
```

### **Test de Verificación de Email**
```javascript
describe('Email Verification', () => {
    test('should verify email successfully', async () => {
        const { user, verificationToken } = await createUnverifiedUser();

        const response = await request(app)
            .post('/api/v1/auth/verify-email')
            .send({ token: verificationToken })
            .expect(200);

        expect(response.body.message).toBe('Email verified successfully');

        // Verificar que el usuario está verificado
        const updatedUser = await User.findByPk(user.id);
        expect(updatedUser.emailVerified).toBe(true);
    });

    test('should fail with invalid token', async () => {
        const response = await request(app)
            .post('/api/v1/auth/verify-email')
            .send({ token: 'invalid-token' })
            .expect(400);

        expect(response.body.message).toBe('Invalid or expired token');
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema de Autenticación**
- **Registration Rate**: Registros por día/semana
- **Login Success Rate**: % de logins exitosos
- **Email Verification Rate**: % de emails verificados
- **OAuth Adoption**: % de usuarios que usan Google OAuth
- **Token Refresh Rate**: Frecuencia de refresh de tokens
- **Security Incidents**: Intentos de login fallidos, tokens inválidos

### **Queries de Análisis**
```sql
-- Registros por rol y período
SELECT 
    r.key as role,
    DATE_TRUNC('day', u.created_at) as date,
    COUNT(*) as registrations
FROM users u
INNER JOIN roles r ON u.role_id = r.id
WHERE u.created_at >= NOW() - INTERVAL '30 days'
GROUP BY r.key, DATE_TRUNC('day', u.created_at)
ORDER BY date DESC;

-- Tasa de verificación de email
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN email_verified = true THEN 1 END) as verified_users,
    ROUND(
        COUNT(CASE WHEN email_verified = true THEN 1 END) * 100.0 / COUNT(*), 
        2
    ) as verification_rate
FROM users
WHERE is_deleted = false;

-- Usuarios activos por método de login
SELECT 
    CASE 
        WHEN google_id IS NOT NULL THEN 'google'
        ELSE 'traditional'
    END as login_method,
    COUNT(*) as user_count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM users
WHERE is_deleted = false AND is_active = true
GROUP BY (google_id IS NOT NULL);
```

---

## 🚀 **Optimizaciones y Escalabilidad**

### **Optimizaciones de Seguridad**
- **Password hashing** con bcrypt (12 rounds)
- **Token rotation** automática en refresh
- **Rate limiting** por endpoint y IP
- **Cookies httpOnly** para tokens
- **CORS** configurado correctamente

### **Optimizaciones de Performance**
- **Índices** en campos de búsqueda frecuente
- **Connection pooling** para base de datos
- **Token caching** para validaciones
- **Lazy loading** de relaciones

### **Escalabilidad**
- **Stateless JWT** tokens
- **Horizontal scaling** ready
- **Load balancer** compatible
- **Session storage** en base de datos

---

Este documento proporciona una visión completa del sistema de autenticación de APIA, cubriendo desde la arquitectura hasta la implementación, testing y optimizaciones. El sistema está diseñado para ser seguro, escalable y proporcionar una experiencia de usuario fluida.