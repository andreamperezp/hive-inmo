# 👤 APIA - Sistema Completo de Perfiles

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
El sistema de perfiles de APIA maneja la información completa de usuarios con diferentes tipos:
- **Gestión multi-rol** (persona, empresa, parque industrial)
- **Perfiles dinámicos** según tipo de usuario
- **Upload de archivos** (avatar, banner, logo, estatutos)
- **Validaciones específicas** por rol
- **Actualización segura** de datos sensibles
- **Integración con AWS S3** para archivos

### **Tipos de Perfil**
- **Persona**: Profesional individual con datos personales
- **Empresa**: Empresa comercial con datos corporativos
- **Parque Industrial**: Parque industrial con información específica
- **Super Admin**: Administrador con permisos especiales

### **Componentes del Sistema**
1. **Perfil Base**: Datos comunes (email, avatar, banner, bio)
2. **Perfil Personal**: Datos específicos de personas
3. **Perfil Empresarial**: Datos corporativos y documentos
4. **Gestión de Archivos**: Upload y manejo de media
5. **Seguridad**: Cambio de email/contraseña

### **Archivos Soportados**
- **Avatar**: Imagen de perfil (JPG, PNG, WebP)
- **Banner**: Imagen de portada (JPG, PNG, WebP)
- **Logo**: Logo empresarial (JPG, PNG, WebP)
- **Estatutos**: Documentos legales (PDF)

---

## 🗄️ **Base de Datos**

### **Tabla: users (Perfil Base)**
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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT users_bio_length CHECK (LENGTH(bio) <= 500),
    CONSTRAINT users_phone_format CHECK (phone ~ '^[\+]?[1-9][\d]{0,15}$')
);

-- Índices para búsquedas
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_province ON users(province);
CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_users_industry ON users(industry);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_is_deleted ON users(is_deleted);
CREATE INDEX idx_users_name ON users USING gin(to_tsvector('spanish', first_name || ' ' || COALESCE(last_name, '')));
```

### **Tabla: business_profiles (Perfil Empresarial)**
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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT business_profiles_employees_count CHECK (employees_count >= 0 AND employees_count <= 999999),
    CONSTRAINT business_profiles_website_url CHECK (website_url ~ '^https?://'),
    CONSTRAINT business_profiles_linkedin_url CHECK (linkedin_url ~ '^https?://')
);

-- Índices para búsquedas empresariales
CREATE INDEX idx_business_profiles_user_id ON business_profiles(user_id);
CREATE INDEX idx_business_profiles_locality ON business_profiles(locality);
CREATE INDEX idx_business_profiles_employees_count ON business_profiles(employees_count);
```

### **Tabla: profile_views (Estadísticas de Perfil)**
```sql
CREATE TABLE profile_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    viewer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    viewer_ip VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(profile_user_id, viewer_user_id, DATE(created_at))
);

-- Índices para analytics
CREATE INDEX idx_profile_views_profile_user_id ON profile_views(profile_user_id);
CREATE INDEX idx_profile_views_viewer_user_id ON profile_views(viewer_user_id);
CREATE INDEX idx_profile_views_created_at ON profile_views(created_at);
```

### **Tabla: profile_completeness (Completitud de Perfil)**
```sql
CREATE TABLE profile_completeness (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    basic_info_score INTEGER DEFAULT 0,
    contact_info_score INTEGER DEFAULT 0,
    professional_info_score INTEGER DEFAULT 0,
    media_score INTEGER DEFAULT 0,
    total_score INTEGER DEFAULT 0,
    last_calculated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT profile_completeness_scores CHECK (
        basic_info_score >= 0 AND basic_info_score <= 100 AND
        contact_info_score >= 0 AND contact_info_score <= 100 AND
        professional_info_score >= 0 AND professional_info_score <= 100 AND
        media_score >= 0 AND media_score <= 100 AND
        total_score >= 0 AND total_score <= 100
    )
);

-- Índices para completitud
CREATE INDEX idx_profile_completeness_user_id ON profile_completeness(user_id);
CREATE INDEX idx_profile_completeness_total_score ON profile_completeness(total_score);
```

### **Diagrama de Relaciones**
```
┌─────────────────┐       ┌─────────────────┐
│     roles       │       │     users       │
│                 │       │                 │
│ id (PK)         │◄──────┤ role_id (FK)    │
│ key             │       │ id (PK)         │
│ name            │       │ email           │
└─────────────────┘       │ first_name      │
                          │ avatar_url      │
                          │ banner_url      │
                          │ bio             │
                          │ province        │
                          │ city            │
                          │ industry        │
                          └─────────────────┘
                                   │
                          ┌────────▼────────┐
                          │business_profiles│
                          │                 │
                          │ id (PK)         │
                          │ user_id (FK)    │
                          │                 │
                          │ representative  │
                          │ address         │
                          │ statute_url     │
                          └─────────────────┘
                                   │
                          ┌────────▼────────┐
                          │ profile_views   │
                          │                 │
                          │ id (PK)         │
                          │ profile_user_id │
                          │ viewer_user_id  │
                          │ viewer_ip       │
                          └─────────────────┘
                                   │
                          ┌────────▼────────┐
                          │profile_complete │
                          │                 │
                          │ id (PK)         │
                          │ user_id (FK)    │
                          │ total_score     │
                          │ last_calculated │
                          └─────────────────┘
```

---

## 📊 **Modelos y Relaciones**

### **Modelo User (Extendido para Perfiles)**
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
        allowNull: true,
        validate: {
            is: /^[\+]?[1-9][\d]{0,15}$/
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
    bio: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    province: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    city: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    industry: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    company: {
        type: DataTypes.STRING(255),
        allowNull: true,
        validate: {
            len: [1, 255]
        }
    },
    industrialSectors: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: true,
        field: 'industrial_sectors',
        validate: {
            maxSectors(value) {
                if (value && value.length > 10) {
                    throw new Error('Maximum 10 industrial sectors allowed');
                }
            }
        }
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
        publicProfile: {
            attributes: { 
                exclude: ['passwordHash', 'email', 'phone', 'googleId', 'isDeleted'] 
            }
        }
    },
    hooks: {
        afterUpdate: async (user, options) => {
            // Recalcular completitud del perfil después de actualizar
            await ProfileCompletenessService.calculateScore(user.id);
        }
    }
});
```

### **Modelo BusinessProfile**
```javascript
// models/businessProfile.js
const BusinessProfile = sequelize.define('BusinessProfile', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        field: 'user_id'
    },
    businessName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'business_name',
        validate: {
            len: [1, 255],
            notEmpty: true
        }
    },
    representative: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            len: [1, 255],
            notEmpty: true
        }
    },
    locality: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            len: [1, 100],
            notEmpty: true
        }
    },
    address: {
        type: DataTypes.STRING(500),
        allowNull: false,
        validate: {
            len: [1, 500],
            notEmpty: true
        }
    },
    employeesCount: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
        field: 'employees_count',
        validate: {
            min: 0,
            max: 999999
        }
    },
    websiteUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'website_url',
        validate: {
            isUrl: true
        }
    },
    linkedinUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'linkedin_url',
        validate: {
            isUrl: true
        }
    },
    statuteUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'statute_url'
    }
}, {
    tableName: 'business_profiles',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
```

### **Modelo ProfileCompleteness**
```javascript
// models/profileCompleteness.js
const ProfileCompleteness = sequelize.define('ProfileCompleteness', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        field: 'user_id'
    },
    basicInfoScore: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'basic_info_score',
        validate: {
            min: 0,
            max: 100
        }
    },
    contactInfoScore: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'contact_info_score',
        validate: {
            min: 0,
            max: 100
        }
    },
    professionalInfoScore: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'professional_info_score',
        validate: {
            min: 0,
            max: 100
        }
    },
    mediaScore: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'media_score',
        validate: {
            min: 0,
            max: 100
        }
    },
    totalScore: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'total_score',
        validate: {
            min: 0,
            max: 100
        }
    },
    lastCalculated: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'last_calculated'
    }
}, {
    tableName: 'profile_completeness',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
```

### **Asociaciones**
```javascript
// En database/manager.js
setupAssociations() {
    const { User, Role, BusinessProfile, ProfileCompleteness, ProfileView } = this.models;
    
    // User associations
    User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
    User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });
    User.hasOne(ProfileCompleteness, { foreignKey: 'userId', as: 'completeness' });
    User.hasMany(ProfileView, { foreignKey: 'profileUserId', as: 'profileViews' });
    User.hasMany(ProfileView, { foreignKey: 'viewerUserId', as: 'viewedProfiles' });
    
    // BusinessProfile associations
    BusinessProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    
    // ProfileCompleteness associations
    ProfileCompleteness.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    
    // ProfileView associations
    ProfileView.belongsTo(User, { foreignKey: 'profileUserId', as: 'profileUser' });
    ProfileView.belongsTo(User, { foreignKey: 'viewerUserId', as: 'viewer' });
}
```

---

## 🎯 **Lógica de Negocio**

### **ProfileService - Operaciones Principales**
```javascript
// services/profileService.js
class ProfileService {
    /**
     * Obtener perfil completo del usuario actual
     */
    async getMyProfile(userId) {
        const user = await User.findByPk(userId, {
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false },
                { model: ProfileCompleteness, as: 'completeness', required: false }
            ]
        });

        if (!user) {
            throw new Error('User not found');
        }

        return formatUserResponse(user, user.role, user.businessProfile);
    }

    /**
     * Obtener perfil público de otro usuario
     */
    async getUserProfile(targetUserId, currentUserId = null) {
        const user = await User.scope('publicProfile').findByPk(targetUserId, {
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (!user || !user.isActive) {
            throw new Error('User not found');
        }

        // Registrar vista del perfil
        if (currentUserId && currentUserId !== targetUserId) {
            await this._recordProfileView(targetUserId, currentUserId);
        }

        return formatContactUserResponse(user);
    }

    /**
     * Actualizar perfil
     */
    async updateProfile(userId, updateData) {
        const user = await User.findByPk(userId, {
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (!user) {
            throw new Error('User not found');
        }

        const transaction = await sequelize.transaction();

        try {
            // Actualizar datos base del usuario
            const userUpdates = this._extractUserUpdates(updateData);
            if (Object.keys(userUpdates).length > 0) {
                await user.update(userUpdates, { transaction });
            }

            // Actualizar perfil empresarial si existe
            if (user.businessProfile && this._hasBusinessUpdates(updateData)) {
                const businessUpdates = this._extractBusinessUpdates(updateData);
                await user.businessProfile.update(businessUpdates, { transaction });
            }

            await transaction.commit();

            // Recargar usuario con datos actualizados
            await user.reload({
                include: [
                    { model: Role, as: 'role' },
                    { model: BusinessProfile, as: 'businessProfile', required: false }
                ]
            });

            return formatUserResponse(user, user.role, user.businessProfile);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Cambiar avatar
     */
    async changeAvatar(userId, { avatarFile }) {
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Upload nuevo avatar
        const avatarUrl = await this._uploadFile(avatarFile, 'avatars', `${userId}-avatar`);

        // Eliminar avatar anterior si existe
        if (user.avatarUrl) {
            await this._deleteOldFile(user.avatarUrl);
        }

        // Actualizar usuario
        await user.update({ avatarUrl });

        return {
            message: 'Avatar updated successfully',
            avatarUrl
        };
    }

    /**
     * Cambiar banner
     */
    async changeBanner(userId, { bannerFile }) {
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Upload nuevo banner
        const bannerUrl = await this._uploadFile(bannerFile, 'banners', `${userId}-banner`);

        // Eliminar banner anterior si existe
        if (user.bannerUrl) {
            await this._deleteOldFile(user.bannerUrl);
        }

        // Actualizar usuario
        await user.update({ bannerUrl });

        return {
            message: 'Banner updated successfully',
            bannerUrl
        };
    }

    /**
     * Cambiar contraseña
     */
    async changePassword(userId, { currentPassword, newPassword }) {
        const user = await User.scope('withPassword').findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Verificar contraseña actual
        const isValidPassword = await user.checkPassword(currentPassword);
        if (!isValidPassword) {
            throw new Error('Current password is incorrect');
        }

        // Actualizar contraseña (hook la hasheará)
        await user.update({ passwordHash: newPassword });

        // Revocar todos los refresh tokens por seguridad
        await RefreshToken.update(
            { isRevoked: true },
            { where: { userId } }
        );

        return { message: 'Password changed successfully' };
    }

    /**
     * Cambiar email
     */
    async changeEmail(userId, { email }) {
        const normalizedEmail = email.toLowerCase().trim();

        // Verificar que el email no esté en uso
        const existingUser = await User.findOne({
            where: { 
                email: normalizedEmail,
                id: { [Op.ne]: userId }
            }
        });

        if (existingUser) {
            throw new Error('Email already in use');
        }

        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Actualizar email y marcar como no verificado
        await user.update({
            email: normalizedEmail,
            emailVerified: false
        });

        // Crear token de verificación para el nuevo email
        const verificationToken = await this._createEmailVerificationToken(userId);
        
        // Enviar email de verificación
        await this._sendVerificationEmail(user, verificationToken);

        return { 
            message: 'Email updated successfully. Please verify your new email address.',
            email: normalizedEmail
        };
    }

    /**
     * Obtener estadísticas del perfil
     */
    async getProfileStats(userId) {
        const [completeness, viewsCount, recentViews] = await Promise.all([
            ProfileCompleteness.findOne({ where: { userId } }),
            ProfileView.count({ where: { profileUserId: userId } }),
            ProfileView.findAll({
                where: { 
                    profileUserId: userId,
                    created_at: { [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
                },
                include: [{ 
                    model: User, 
                    as: 'viewer',
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
                }],
                order: [['created_at', 'DESC']],
                limit: 10
            })
        ]);

        return {
            completeness: completeness ? {
                totalScore: completeness.totalScore,
                basicInfo: completeness.basicInfoScore,
                contactInfo: completeness.contactInfoScore,
                professionalInfo: completeness.professionalInfoScore,
                media: completeness.mediaScore,
                lastCalculated: completeness.lastCalculated
            } : null,
            views: {
                total: viewsCount,
                recent: recentViews.map(view => ({
                    viewer: view.viewer,
                    viewedAt: view.created_at
                }))
            }
        };
    }

    // Métodos helper privados
    _extractUserUpdates(data) {
        const allowedFields = [
            'firstName', 'lastName', 'phone', 'bio', 'province', 
            'city', 'industry', 'company', 'industrialSectors'
        ];
        
        return Object.keys(data)
            .filter(key => allowedFields.includes(key))
            .reduce((obj, key) => {
                obj[key] = data[key];
                return obj;
            }, {});
    }

    _extractBusinessUpdates(data) {
        const allowedFields = [
            'businessName', 'representative', 'locality', 'address',
            'employeesCount', 'websiteUrl', 'linkedinUrl'
        ];
        
        return Object.keys(data)
            .filter(key => allowedFields.includes(key))
            .reduce((obj, key) => {
                obj[key] = data[key];
                return obj;
            }, {});
    }

    _hasBusinessUpdates(data) {
        const businessFields = [
            'businessName', 'representative', 'locality', 'address',
            'employeesCount', 'websiteUrl', 'linkedinUrl'
        ];
        
        return businessFields.some(field => data.hasOwnProperty(field));
    }

    async _uploadFile(fileData, folder, fileName) {
        return process.env.NODE_ENV === 'test' 
            ? `https://test-bucket.s3.amazonaws.com/${folder}/${fileName}.jpg`
            : await uploadToS3(folder, fileData, fileName);
    }

    async _deleteOldFile(fileUrl) {
        if (fileUrl && fileUrl.includes(process.env.AWS_BUCKET_NAME)) {
            await deleteFromS3(fileUrl);
        }
    }

    async _recordProfileView(profileUserId, viewerUserId) {
        try {
            await ProfileView.create({
                profileUserId,
                viewerUserId
            });
        } catch (error) {
            // Ignorar errores de duplicados (constraint unique por día)
            if (!error.name?.includes('SequelizeUniqueConstraintError')) {
                console.error('Error recording profile view:', error);
            }
        }
    }

    async _createEmailVerificationToken(userId) {
        const token = crypto.randomBytes(32).toString('hex');
        
        await UserToken.create({
            userId,
            tokenHash: token,
            type: 'email_verification',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
        });

        return token;
    }

    async _sendVerificationEmail(user, token) {
        // Implementación de envío de email
        console.log(`Verification email sent to ${user.email} with token: ${token}`);
    }
}
```

### **ProfileCompletenessService - Cálculo de Completitud**
```javascript
// services/profileCompletenessService.js
class ProfileCompletenessService {
    /**
     * Calcular score de completitud del perfil
     */
    async calculateScore(userId) {
        const user = await User.findByPk(userId, {
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (!user) {
            throw new Error('User not found');
        }

        const scores = {
            basicInfo: this._calculateBasicInfoScore(user),
            contactInfo: this._calculateContactInfoScore(user),
            professionalInfo: this._calculateProfessionalInfoScore(user),
            media: this._calculateMediaScore(user)
        };

        const totalScore = Math.round(
            (scores.basicInfo + scores.contactInfo + scores.professionalInfo + scores.media) / 4
        );

        // Actualizar o crear registro de completitud
        await ProfileCompleteness.upsert({
            userId,
            basicInfoScore: scores.basicInfo,
            contactInfoScore: scores.contactInfo,
            professionalInfoScore: scores.professionalInfo,
            mediaScore: scores.media,
            totalScore,
            lastCalculated: new Date()
        });

        return {
            ...scores,
            total: totalScore
        };
    }

    _calculateBasicInfoScore(user) {
        let score = 0;
        const maxScore = 100;
        
        // Campos básicos requeridos
        if (user.firstName) score += 20;
        if (user.role.key === 'persona' && user.lastName) score += 20;
        if (user.role.key !== 'persona' && user.businessProfile?.businessName) score += 20;
        if (user.bio) score += 20;
        if (user.emailVerified) score += 20;
        
        // Campos adicionales
        if (user.province) score += 10;
        if (user.city) score += 10;
        
        return Math.min(score, maxScore);
    }

    _calculateContactInfoScore(user) {
        let score = 0;
        const maxScore = 100;
        
        // Email siempre presente (requerido)
        score += 30;
        
        // Teléfono
        if (user.phone) score += 25;
        
        // URLs profesionales
        if (user.businessProfile?.websiteUrl) score += 25;
        if (user.businessProfile?.linkedinUrl) score += 20;
        
        return Math.min(score, maxScore);
    }

    _calculateProfessionalInfoScore(user) {
        let score = 0;
        const maxScore = 100;
        
        // Industria
        if (user.industry) score += 25;
        
        // Empresa/Compañía
        if (user.company || user.businessProfile?.businessName) score += 25;
        
        // Sectores industriales
        if (user.industrialSectors && user.industrialSectors.length > 0) score += 20;
        
        // Información específica de empresa
        if (user.businessProfile) {
            if (user.businessProfile.representative) score += 10;
            if (user.businessProfile.address) score += 10;
            if (user.businessProfile.employeesCount > 0) score += 10;
        }
        
        return Math.min(score, maxScore);
    }

    _calculateMediaScore(user) {
        let score = 0;
        const maxScore = 100;
        
        // Avatar
        if (user.avatarUrl) score += 50;
        
        // Banner
        if (user.bannerUrl) score += 30;
        
        // Documentos empresariales
        if (user.businessProfile?.statuteUrl) score += 20;
        
        return Math.min(score, maxScore);
    }
}
```

---

## 🔗 **Endpoints API**

### **Gestión de Perfil**
```javascript
// GET /api/v1/profile/me - Mi perfil completo
// Headers: Cookie: accessToken=jwt-token

// PUT /api/v1/profile/me - Actualizar perfil
{
    // Campos comunes
    "firstName": "Juan",
    "lastName": "Pérez",
    "phone": "+5491123456789",
    "bio": "Desarrollador Full Stack con 5 años de experiencia",
    "province": "Buenos Aires",
    "city": "CABA",
    "industry": "Tecnología",
    "company": "Tech Corp",
    "industrialSectors": ["software", "hardware"],
    
    // Campos empresariales (si aplica)
    "businessName": "Mi Empresa SA",
    "representative": "Juan Pérez",
    "locality": "CABA",
    "address": "Av. Corrientes 1234",
    "employeesCount": 50,
    "websiteUrl": "https://empresa.com",
    "linkedinUrl": "https://linkedin.com/company/empresa"
}

// GET /api/v1/profile/:id - Perfil público de usuario
// Headers: Cookie: accessToken=jwt-token (opcional)
```

### **Gestión de Archivos**
```javascript
// PATCH /api/v1/profile/me/avatar - Cambiar avatar
{
    "avatarFile": "data:image/jpeg;base64,/9j/4AAQ..."
}

// PATCH /api/v1/profile/me/banner - Cambiar banner
{
    "bannerFile": "data:image/jpeg;base64,/9j/4AAQ..."
}
```

### **Seguridad**
```javascript
// PATCH /api/v1/profile/me/password - Cambiar contraseña
{
    "currentPassword": "CurrentPassword123!",
    "newPassword": "NewPassword123!"
}

// PATCH /api/v1/profile/me/email - Cambiar email
{
    "email": "newemail@example.com"
}
```

### **Estadísticas**
```javascript
// GET /api/v1/profile/me/stats - Estadísticas del perfil
// Headers: Cookie: accessToken=jwt-token

// Response:
{
    "completeness": {
        "totalScore": 85,
        "basicInfo": 90,
        "contactInfo": 80,
        "professionalInfo": 85,
        "media": 85,
        "lastCalculated": "2024-01-15T10:30:00Z"
    },
    "views": {
        "total": 156,
        "recent": [
            {
                "viewer": {
                    "id": "uuid",
                    "firstName": "María",
                    "lastName": "García",
                    "avatarUrl": "https://..."
                },
                "viewedAt": "2024-01-15T09:15:00Z"
            }
        ]
    }
}
```

---

## 👥 **Flujos de Usuario**

### **Flujo 1: Actualización de Perfil**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant PS as ProfileService
    participant DB as Database
    participant CS as CompletenessService

    U->>A: Actualizar perfil
    A->>A: Validar datos de entrada
    A->>PS: updateProfile(userId, data)
    PS->>DB: Buscar usuario + business profile
    PS->>DB: Actualizar datos en transacción
    PS->>CS: Recalcular completitud
    CS->>DB: Actualizar scores
    PS-->>A: Perfil actualizado
    A-->>U: Actualización exitosa
```

### **Flujo 2: Upload de Archivos**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant PS as ProfileService
    participant S3 as AWS S3
    participant DB as Database

    U->>A: Cambiar avatar/banner
    A->>A: Validar archivo base64
    A->>PS: changeAvatar/Banner(userId, file)
    PS->>S3: Upload archivo
    S3-->>PS: URL del archivo
    
    alt Archivo anterior existe
        PS->>S3: Eliminar archivo anterior
    end
    
    PS->>DB: Actualizar URL en usuario
    PS-->>A: Archivo actualizado
    A-->>U: Avatar/Banner cambiado
```

### **Flujo 3: Vista de Perfil Público**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant PS as ProfileService
    participant DB as Database

    U->>A: Ver perfil de otro usuario
    A->>PS: getUserProfile(targetId, currentId)
    PS->>DB: Buscar usuario público
    PS->>DB: Registrar vista del perfil
    PS->>PS: Formatear respuesta pública
    PS-->>A: Perfil público
    A-->>U: Mostrar perfil
```

### **Flujo 4: Cambio de Email/Contraseña**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant PS as ProfileService
    participant DB as Database
    participant E as EmailService

    U->>A: Cambiar email/contraseña
    A->>A: Validar datos
    A->>PS: changeEmail/Password(userId, data)
    
    alt Cambio de contraseña
        PS->>DB: Verificar contraseña actual
        PS->>DB: Actualizar contraseña hasheada
        PS->>DB: Revocar refresh tokens
    else Cambio de email
        PS->>DB: Verificar email único
        PS->>DB: Actualizar email + emailVerified=false
        PS->>DB: Crear token verificación
        PS->>E: Enviar email verificación
    end
    
    PS-->>A: Cambio exitoso
    A-->>U: Confirmación
```

---

## 🔒 **Validaciones y Permisos**

### **Validaciones por Tipo de Usuario**
```javascript
// Validaciones específicas por rol
const PROFILE_VALIDATIONS = {
    persona: {
        required: ['firstName', 'lastName'],
        optional: ['phone', 'bio', 'province', 'city', 'industry', 'company', 'industrialSectors'],
        maxLengths: {
            firstName: 100,
            lastName: 100,
            bio: 500,
            province: 100,
            city: 100,
            industry: 100,
            company: 255
        }
    },
    empresa: {
        required: ['businessName', 'representative', 'locality', 'address'],
        optional: ['phone', 'bio', 'province', 'city', 'industry', 'employeesCount', 'websiteUrl', 'linkedinUrl'],
        maxLengths: {
            businessName: 255,
            representative: 255,
            locality: 100,
            address: 500,
            bio: 500
        },
        ranges: {
            employeesCount: { min: 0, max: 999999 }
        }
    },
    parque_industrial: {
        // Mismas validaciones que empresa
        required: ['businessName', 'representative', 'locality', 'address'],
        optional: ['phone', 'bio', 'province', 'city', 'industry', 'employeesCount', 'websiteUrl', 'linkedinUrl']
    }
};

// Validaciones de archivos
const FILE_VALIDATIONS = {
    avatar: {
        types: ['image/jpeg', 'image/png', 'image/webp'],
        maxSize: 100 * 1024 * 1024, // 100MB
        folder: 'avatars'
    },
    banner: {
        types: ['image/jpeg', 'image/png', 'image/webp'],
        maxSize: 100 * 1024 * 1024, // 100MB
        folder: 'banners'
    }
};

// Validaciones de seguridad
const SECURITY_VALIDATIONS = {
    password: {
        minLength: 8,
        requireUppercase: true,
        requireNumber: true,
        requireSpecialChar: true,
        pattern: /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?\":{}|<>]).{8,}$/
    },
    email: {
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        maxLength: 255
    },
    phone: {
        pattern: /^[\+]?[1-9][\d]{0,15}$/,
        maxLength: 20
    }
};
```

### **Permisos de Acceso**
```javascript
// Matriz de permisos para perfiles
const PROFILE_PERMISSIONS = {
    own: {
        view: ['full_profile'],
        edit: ['all_fields'],
        files: ['upload', 'delete'],
        security: ['change_password', 'change_email']
    },
    public: {
        view: ['public_profile'],
        edit: [],
        files: [],
        security: []
    },
    admin: {
        view: ['full_profile'],
        edit: ['status_fields'],
        files: [],
        security: ['deactivate']
    }
};

// Campos públicos vs privados
const FIELD_VISIBILITY = {
    public: [
        'id', 'firstName', 'lastName', 'avatarUrl', 'bannerUrl', 
        'bio', 'province', 'city', 'industry', 'company', 
        'industrialSectors', 'role', 'businessProfile'
    ],
    private: [
        'email', 'phone', 'emailVerified', 'isActive', 
        'googleId', 'created_at', 'updated_at'
    ],
    sensitive: [
        'passwordHash'
    ]
};
```

---

## ⚠️ **Códigos de Error**

### **Errores de Validación (422)**
```javascript
// Datos de perfil inválidos
{
    "error": "Validation Error",
    "message": "Invalid input data",
    "details": [
        "First name must be between 1 and 100 characters",
        "Invalid phone format",
        "Bio must be between 1 and 500 characters"
    ]
}

// Archivo inválido
{
    "error": "Validation Error",
    "message": "Invalid file data",
    "details": ["Avatar file must be base64 string"]
}
```

### **Errores de Autorización (401/403)**
```javascript
// No autenticado
{
    "error": "Unauthorized",
    "message": "Authentication required"
}

// Sin permisos para editar
{
    "error": "Forbidden",
    "message": "Cannot edit other user's profile"
}
```

### **Errores de Recurso (404)**
```javascript
// Usuario no encontrado
{
    "error": "Not Found",
    "message": "User not found"
}
```

### **Errores de Conflicto (409)**
```javascript
// Email en uso
{
    "error": "Conflict",
    "message": "Email already in use"
}
```

### **Errores de Negocio (400)**
```javascript
// Contraseña actual incorrecta
{
    "error": "Bad Request",
    "message": "Current password is incorrect"
}

// Archivo demasiado grande
{
    "error": "Bad Request",
    "message": "File size exceeds 100MB limit"
}
```

---

## 🧪 **Testing**

### **Test de Actualización de Perfil**
```javascript
describe('PUT /api/v1/profile/me', () => {
    test('should update persona profile successfully', async () => {
        const { user, accessToken } = await createAuthenticatedUser('persona');
        
        const updateData = {
            firstName: 'Juan Updated',
            lastName: 'Pérez Updated',
            bio: 'Updated bio',
            province: 'Córdoba',
            city: 'Córdoba Capital'
        };

        const response = await request(app)
            .put('/api/v1/profile/me')
            .set('Cookie', `accessToken=${accessToken}`)
            .send(updateData)
            .expect(200);

        expect(response.body).toMatchObject({
            id: user.id,
            firstName: 'Juan Updated',
            lastName: 'Pérez Updated',
            bio: 'Updated bio',
            province: 'Córdoba',
            city: 'Córdoba Capital'
        });
    });

    test('should update empresa profile with business data', async () => {
        const { user, accessToken } = await createAuthenticatedUser('empresa');
        
        const updateData = {
            businessName: 'Updated Company SA',
            representative: 'New Representative',
            address: 'New Address 123',
            employeesCount: 100,
            websiteUrl: 'https://newwebsite.com'
        };

        const response = await request(app)
            .put('/api/v1/profile/me')
            .set('Cookie', `accessToken=${accessToken}`)
            .send(updateData)
            .expect(200);

        expect(response.body.businessProfile).toMatchObject({
            businessName: 'Updated Company SA',
            representative: 'New Representative',
            address: 'New Address 123',
            employeesCount: 100,
            websiteUrl: 'https://newwebsite.com'
        });
    });

    test('should fail with invalid data', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .put('/api/v1/profile/me')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                firstName: '', // Inválido
                phone: 'invalid-phone', // Inválido
                bio: 'x'.repeat(501) // Muy largo
            })
            .expect(422);

        expect(response.body.details).toEqual(
            expect.arrayContaining([
                expect.stringContaining('First name'),
                expect.stringContaining('phone'),
                expect.stringContaining('Bio')
            ])
        );
    });
});
```

### **Test de Upload de Archivos**
```javascript
describe('File Upload', () => {
    test('should upload avatar successfully', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/avatar')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                avatarFile: 'data:image/jpeg;base64,/9j/4AAQ...'
            })
            .expect(200);

        expect(response.body).toMatchObject({
            message: 'Avatar updated successfully',
            avatarUrl: expect.stringContaining('https://')
        });
    });

    test('should upload banner successfully', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/banner')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                bannerFile: 'data:image/png;base64,iVBORw0KGgo...'
            })
            .expect(200);

        expect(response.body).toMatchObject({
            message: 'Banner updated successfully',
            bannerUrl: expect.stringContaining('https://')
        });
    });

    test('should fail with invalid file format', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/avatar')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                avatarFile: 'invalid-base64-data'
            })
            .expect(422);

        expect(response.body.message).toContain('Invalid file');
    });
});
```

### **Test de Seguridad**
```javascript
describe('Security Operations', () => {
    test('should change password successfully', async () => {
        const { user, accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/password')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                currentPassword: 'Password123!',
                newPassword: 'NewPassword123!'
            })
            .expect(200);

        expect(response.body.message).toBe('Password changed successfully');

        // Verificar que puede hacer login con nueva contraseña
        const loginResponse = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: user.email,
                password: 'NewPassword123!'
            })
            .expect(200);

        expect(loginResponse.body.id).toBe(user.id);
    });

    test('should change email successfully', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/email')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                email: 'newemail@example.com'
            })
            .expect(200);

        expect(response.body).toMatchObject({
            message: expect.stringContaining('verify'),
            email: 'newemail@example.com'
        });
    });

    test('should fail with incorrect current password', async () => {
        const { accessToken } = await createAuthenticatedUser();
        
        const response = await request(app)
            .patch('/api/v1/profile/me/password')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({
                currentPassword: 'WrongPassword123!',
                newPassword: 'NewPassword123!'
            })
            .expect(400);

        expect(response.body.message).toBe('Current password is incorrect');
    });
});
```

### **Test de Perfiles Públicos**
```javascript
describe('Public Profiles', () => {
    test('should view public profile', async () => {
        const targetUser = await createTestUser({
            firstName: 'John',
            lastName: 'Doe',
            bio: 'Software Developer',
            province: 'Buenos Aires'
        });

        const { accessToken } = await createAuthenticatedUser();

        const response = await request(app)
            .get(`/api/v1/profile/${targetUser.id}`)
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        expect(response.body).toMatchObject({
            id: targetUser.id,
            firstName: 'John',
            lastName: 'Doe',
            bio: 'Software Developer',
            province: 'Buenos Aires'
        });

        // No debe incluir datos privados
        expect(response.body.email).toBeUndefined();
        expect(response.body.phone).toBeUndefined();
    });

    test('should record profile view', async () => {
        const targetUser = await createTestUser();
        const { user: viewer, accessToken } = await createAuthenticatedUser();

        await request(app)
            .get(`/api/v1/profile/${targetUser.id}`)
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        // Verificar que se registró la vista
        const view = await ProfileView.findOne({
            where: {
                profileUserId: targetUser.id,
                viewerUserId: viewer.id
            }
        });

        expect(view).toBeTruthy();
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema de Perfiles**
- **Profile Completeness**: Score promedio de completitud
- **File Upload Rate**: Frecuencia de uploads de archivos
- **Profile Views**: Vistas de perfiles por usuario
- **Update Frequency**: Frecuencia de actualizaciones
- **Security Operations**: Cambios de email/contraseña
- **Error Rate**: Porcentaje de operaciones fallidas

### **Queries de Análisis**
```sql
-- Completitud promedio por rol
SELECT 
    r.key as role,
    AVG(pc.total_score) as avg_completeness,
    COUNT(*) as user_count
FROM users u
INNER JOIN roles r ON u.role_id = r.id
LEFT JOIN profile_completeness pc ON u.id = pc.user_id
WHERE u.is_deleted = false
GROUP BY r.key
ORDER BY avg_completeness DESC;

-- Usuarios más vistos
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    r.key as role,
    COUNT(pv.id) as total_views,
    COUNT(DISTINCT pv.viewer_user_id) as unique_viewers
FROM users u
INNER JOIN roles r ON u.role_id = r.id
LEFT JOIN profile_views pv ON u.id = pv.profile_user_id
WHERE u.is_deleted = false
GROUP BY u.id, u.first_name, u.last_name, r.key
ORDER BY total_views DESC
LIMIT 20;

-- Distribución de archivos por tipo
SELECT 
    'avatar' as file_type,
    COUNT(CASE WHEN avatar_url IS NOT NULL THEN 1 END) as with_file,
    COUNT(*) as total_users,
    ROUND(COUNT(CASE WHEN avatar_url IS NOT NULL THEN 1 END) * 100.0 / COUNT(*), 2) as percentage
FROM users
WHERE is_deleted = false

UNION ALL

SELECT 
    'banner' as file_type,
    COUNT(CASE WHEN banner_url IS NOT NULL THEN 1 END) as with_file,
    COUNT(*) as total_users,
    ROUND(COUNT(CASE WHEN banner_url IS NOT NULL THEN 1 END) * 100.0 / COUNT(*), 2) as percentage
FROM users
WHERE is_deleted = false;
```

---

## 🚀 **Optimizaciones y Escalabilidad**

### **Optimizaciones de Performance**
- **Índices específicos** para búsquedas frecuentes
- **Lazy loading** de business profiles
- **Caching** de perfiles públicos frecuentemente visitados
- **Compresión de imágenes** antes del upload

### **Optimizaciones de Storage**
- **CDN** para archivos estáticos
- **Cleanup automático** de archivos huérfanos
- **Versionado** de archivos para rollback
- **Thumbnails** automáticos para avatares

### **Escalabilidad**
- **Sharding** por región geográfica
- **Read replicas** para perfiles públicos
- **Queue system** para procesamiento de archivos
- **Microservices** para gestión de archivos

---

Este documento proporciona una visión completa del sistema de perfiles de APIA, cubriendo desde la arquitectura hasta la implementación, testing y optimizaciones. El sistema está diseñado para ser flexible, seguro y escalable, adaptándose a los diferentes tipos de usuarios de la plataforma.