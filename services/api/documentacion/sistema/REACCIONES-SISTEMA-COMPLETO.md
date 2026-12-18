# 😍 Sistema de Reacciones - APIA Social Platform

## 📋 Índice
1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Base de Datos](#base-de-datos)
4. [API Endpoints](#api-endpoints)
5. [Lógica de Negocio](#lógica-de-negocio)
6. [Validaciones](#validaciones)
7. [Performance y Optimización](#performance-y-optimización)
8. [Testing](#testing)
9. [Casos de Uso](#casos-de-uso)
10. [Roadmap](#roadmap)

---

## 🎯 Visión General

### Propósito
El sistema de reacciones de APIA permite a los usuarios expresar emociones y opiniones sobre contenido (posts y replies) mediante 5 tipos de reacciones emocionales, fomentando la interacción social y el engagement en la plataforma.

### Características Principales
- **5 tipos de reacciones**: like, love, laugh, angry, sad
- **Una reacción por usuario**: Cada usuario puede tener máximo una reacción por contenido
- **Cambio dinámico**: Posibilidad de cambiar o eliminar reacciones
- **Reacciones anidadas**: Soporte para posts y replies
- **Conteos en tiempo real**: Actualización instantánea de estadísticas
- **Performance optimizada**: Consultas eficientes con índices únicos

### Entidades Afectadas
- **Posts**: Contenido principal que puede recibir reacciones
- **Replies**: Respuestas a comentarios que pueden recibir reacciones
- **Users**: Usuarios que generan las reacciones
- **Reactions**: Registro de reacciones con tipo y timestamp

---

## 🏗️ Arquitectura del Sistema

### Patrón de Diseño
```
Controller → Service → Database Manager → Models
     ↓           ↓            ↓            ↓
   HTTP      Business     Connection    Database
  Layer       Logic        Pool         Tables
```

### Componentes Principales

#### 1. **ReactionController**
- Manejo de requests HTTP
- Validación de parámetros
- Formateo de respuestas
- Manejo de errores HTTP

#### 2. **ReactionService**
- Lógica de negocio de reacciones
- Validación de reglas de negocio
- Operaciones CRUD optimizadas
- Cálculo de estadísticas

#### 3. **Database Models**
- **Reaction**: Modelo principal de reacciones
- **Post**: Modelo de posts con relación a reacciones
- **Reply**: Modelo de replies con relación a reacciones
- **User**: Modelo de usuarios que generan reacciones

#### 4. **Response Formatters**
- Formateo consistente de respuestas
- Agrupación de reacciones por tipo
- Cálculo de contadores
- Inclusión de datos de usuario

---

## 🗄️ Base de Datos

### Tabla: reactions
```sql
CREATE TABLE reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    reply_id UUID REFERENCES replies(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('like', 'love', 'laugh', 'angry', 'sad')),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT reactions_content_check CHECK (
        (post_id IS NOT NULL AND reply_id IS NULL) OR 
        (post_id IS NULL AND reply_id IS NOT NULL)
    ),
    CONSTRAINT reactions_user_post_unique UNIQUE (user_id, post_id),
    CONSTRAINT reactions_user_reply_unique UNIQUE (user_id, reply_id)
);
```

### Índices para Performance
```sql
-- Índice para consultas por post
CREATE INDEX idx_reactions_post_id ON reactions(post_id) WHERE is_deleted = FALSE;

-- Índice para consultas por reply
CREATE INDEX idx_reactions_reply_id ON reactions(reply_id) WHERE is_deleted = FALSE;

-- Índice para consultas por usuario
CREATE INDEX idx_reactions_user_id ON reactions(user_id) WHERE is_deleted = FALSE;

-- Índice compuesto para conteos por tipo
CREATE INDEX idx_reactions_type_content ON reactions(type, post_id, reply_id) WHERE is_deleted = FALSE;

-- Índice para soft delete
CREATE INDEX idx_reactions_is_deleted ON reactions(is_deleted);
```

### Relaciones
```
reactions
├── user_id → users(id) [CASCADE DELETE]
├── post_id → posts(id) [CASCADE DELETE] 
└── reply_id → replies(id) [CASCADE DELETE]

Constraints:
- Una reacción debe estar asociada a POST o REPLY (no ambos)
- Un usuario solo puede tener una reacción por post/reply
- Soft delete para preservar historial
```

### Migración
```javascript
// 20250814100006-create-reactions.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('reactions', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            post_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'posts', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            reply_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'replies', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            type: {
                type: Sequelize.ENUM('like', 'love', 'laugh', 'angry', 'sad'),
                allowNull: false
            },
            is_deleted: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            created_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // Constraint: Una reacción debe estar asociada a post O reply
        await queryInterface.addConstraint('reactions', {
            fields: ['post_id', 'reply_id'],
            type: 'check',
            name: 'reactions_content_check',
            where: {
                [Sequelize.Op.or]: [
                    {
                        [Sequelize.Op.and]: [
                            { post_id: { [Sequelize.Op.ne]: null } },
                            { reply_id: { [Sequelize.Op.eq]: null } }
                        ]
                    },
                    {
                        [Sequelize.Op.and]: [
                            { post_id: { [Sequelize.Op.eq]: null } },
                            { reply_id: { [Sequelize.Op.ne]: null } }
                        ]
                    }
                ]
            }
        });

        // Índices únicos para evitar reacciones duplicadas
        await queryInterface.addIndex('reactions', ['user_id', 'post_id'], {
            unique: true,
            name: 'reactions_user_post_unique',
            where: { is_deleted: false }
        });

        await queryInterface.addIndex('reactions', ['user_id', 'reply_id'], {
            unique: true,
            name: 'reactions_user_reply_unique',
            where: { is_deleted: false }
        });

        // Índices para performance
        await queryInterface.addIndex('reactions', ['post_id']);
        await queryInterface.addIndex('reactions', ['reply_id']);
        await queryInterface.addIndex('reactions', ['user_id']);
        await queryInterface.addIndex('reactions', ['type']);
        await queryInterface.addIndex('reactions', ['is_deleted']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('reactions');
    }
};
```

---

## 🚀 API Endpoints

### 🎯 Reacciones a Posts

#### GET /api/v1/posts/:id/reactions
**Propósito**: Obtener todas las reacciones de un post agrupadas por tipo

**Parámetros**:
- `id` (path): UUID del post

**Headers**:
- `Authorization: Bearer <token>` (opcional para ver reacción propia)

**Respuesta 200 OK**:
```json
{
  "reactions": {
    "like": {
      "count": 15,
      "users": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440001",
          "firstName": "María",
          "lastName": "García",
          "avatarUrl": "https://bucket.s3.amazonaws.com/avatars/maria.jpg"
        }
      ]
    },
    "love": {
      "count": 3,
      "users": []
    },
    "laugh": {
      "count": 1,
      "users": []
    },
    "angry": {
      "count": 0,
      "users": []
    },
    "sad": {
      "count": 0,
      "users": []
    }
  },
  "totalReactions": 19,
  "userReaction": "like" // null si no está autenticado o no reaccionó
}
```

**Errores**:
- `404 Not Found`: Post no encontrado

#### PUT /api/v1/posts/:id/reactions 🔒
**Propósito**: Agregar o cambiar reacción propia a un post

**Autenticación**: Requerida

**Parámetros**:
- `id` (path): UUID del post

**Body**:
```json
{
  "type": "like" // "like" | "love" | "laugh" | "angry" | "sad"
}
```

**Respuesta 200 OK**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440040",
  "type": "like",
  "postId": "550e8400-e29b-41d4-a716-446655440010",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "createdAt": "2025-01-25T11:00:00Z",
  "message": "Reaction added successfully"
}
```

**Errores**:
- `401 Unauthorized`: Token requerido
- `404 Not Found`: Post no encontrado
- `422 Validation Error`: Tipo de reacción inválido

#### DELETE /api/v1/posts/:id/reactions 🔒
**Propósito**: Eliminar reacción propia de un post

**Autenticación**: Requerida

**Parámetros**:
- `id` (path): UUID del post

**Respuesta 200 OK**:
```json
{
  "message": "Reaction removed successfully"
}
```

**Errores**:
- `401 Unauthorized`: Token requerido
- `404 Not Found`: Post no encontrado o sin reacción del usuario

### 🔄 Reacciones a Replies

#### GET /api/v1/replies/:id/reactions
**Propósito**: Obtener todas las reacciones de un reply agrupadas por tipo

**Parámetros**:
- `id` (path): UUID del reply

**Headers**:
- `Authorization: Bearer <token>` (opcional)

**Respuesta**: Misma estructura que reacciones de posts

#### PUT /api/v1/replies/:id/reactions 🔒
**Propósito**: Agregar o cambiar reacción propia a un reply

**Autenticación**: Requerida

**Parámetros**:
- `id` (path): UUID del reply

**Body**:
```json
{
  "type": "love" // Mismos tipos que posts
}
```

**Respuesta 200 OK**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440041",
  "type": "love",
  "replyId": "550e8400-e29b-41d4-a716-446655440030",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "createdAt": "2025-01-25T11:05:00Z",
  "message": "Reaction added successfully"
}
```

#### DELETE /api/v1/replies/:id/reactions 🔒
**Propósito**: Eliminar reacción propia de un reply

**Respuesta**: Misma estructura que eliminación de reacciones de posts

---

## 🎯 Lógica de Negocio

### Reglas de Negocio

#### 1. **Una Reacción por Usuario**
```javascript
// Un usuario solo puede tener una reacción por post/reply
const existingReaction = await Reaction.findOne({
    where: { 
        userId, 
        postId: postId || null,
        replyId: replyId || null,
        isDeleted: false 
    }
});

if (existingReaction) {
    // Actualizar reacción existente
    await existingReaction.update({ type: newType });
} else {
    // Crear nueva reacción
    await Reaction.create({ userId, postId, replyId, type });
}
```

#### 2. **Tipos de Reacción Válidos**
```javascript
const VALID_REACTION_TYPES = ['like', 'love', 'laugh', 'angry', 'sad'];

const validateReactionType = (type) => {
    if (!VALID_REACTION_TYPES.includes(type)) {
        throw new Error('Invalid reaction type');
    }
};
```

#### 3. **Contenido Válido para Reaccionar**
```javascript
// Una reacción debe estar asociada a POST o REPLY (no ambos)
const validateReactionTarget = (postId, replyId) => {
    if ((!postId && !replyId) || (postId && replyId)) {
        throw new Error('Reaction must target either post or reply');
    }
};
```

#### 4. **Soft Delete**
```javascript
// Las reacciones se eliminan con soft delete para preservar historial
const removeReaction = async (userId, postId, replyId) => {
    const reaction = await Reaction.findOne({
        where: { userId, postId, replyId, isDeleted: false }
    });
    
    if (!reaction) {
        throw new Error('Reaction not found');
    }
    
    await reaction.update({ isDeleted: true });
};
```

### Algoritmos de Conteo

#### 1. **Conteo por Tipo**
```javascript
const getReactionCounts = async (postId, replyId) => {
    const reactions = await Reaction.findAll({
        where: {
            postId: postId || null,
            replyId: replyId || null,
            isDeleted: false
        },
        attributes: ['type'],
        raw: true
    });
    
    const counts = {
        like: 0, love: 0, laugh: 0, angry: 0, sad: 0
    };
    
    reactions.forEach(reaction => {
        counts[reaction.type]++;
    });
    
    return counts;
};
```

#### 2. **Usuarios que Reaccionaron**
```javascript
const getReactionUsers = async (postId, replyId, type, limit = 10) => {
    return await Reaction.findAll({
        where: {
            postId: postId || null,
            replyId: replyId || null,
            type,
            isDeleted: false
        },
        include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
        }],
        limit,
        order: [['created_at', 'DESC']]
    });
};
```

#### 3. **Reacción del Usuario Actual**
```javascript
const getUserReaction = async (userId, postId, replyId) => {
    const reaction = await Reaction.findOne({
        where: {
            userId,
            postId: postId || null,
            replyId: replyId || null,
            isDeleted: false
        },
        attributes: ['type']
    });
    
    return reaction ? reaction.type : null;
};
```

### Service Implementation

#### ReactionService
```javascript
// services/reactionService.js
import dbManager from '../../database/manager.js';
import { formatReactionResponse } from '../utils/responseFormatter.js';

const { Reaction, User, Post, Reply } = dbManager.models;

class ReactionService {
    /**
     * Obtener reacciones de un post
     */
    async getPostReactions(postId, currentUserId = null) {
        // Verificar que el post existe
        const post = await Post.findByPk(postId);
        if (!post) {
            throw new Error('Post not found');
        }

        // Obtener todas las reacciones
        const reactions = await Reaction.findAll({
            where: { postId, isDeleted: false },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            }],
            order: [['created_at', 'DESC']]
        });

        // Agrupar por tipo
        const groupedReactions = this._groupReactionsByType(reactions);
        
        // Obtener reacción del usuario actual
        const userReaction = currentUserId 
            ? await this._getUserReaction(currentUserId, postId, null)
            : null;

        return {
            reactions: groupedReactions,
            totalReactions: reactions.length,
            userReaction
        };
    }

    /**
     * Obtener reacciones de un reply
     */
    async getReplyReactions(replyId, currentUserId = null) {
        // Verificar que el reply existe
        const reply = await Reply.findByPk(replyId);
        if (!reply) {
            throw new Error('Reply not found');
        }

        // Obtener todas las reacciones
        const reactions = await Reaction.findAll({
            where: { replyId, isDeleted: false },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            }],
            order: [['created_at', 'DESC']]
        });

        // Agrupar por tipo
        const groupedReactions = this._groupReactionsByType(reactions);
        
        // Obtener reacción del usuario actual
        const userReaction = currentUserId 
            ? await this._getUserReaction(currentUserId, null, replyId)
            : null;

        return {
            reactions: groupedReactions,
            totalReactions: reactions.length,
            userReaction
        };
    }

    /**
     * Agregar o actualizar reacción a post
     */
    async addPostReaction(userId, postId, type) {
        // Verificar que el post existe
        const post = await Post.findByPk(postId);
        if (!post) {
            throw new Error('Post not found');
        }

        // Validar tipo de reacción
        this._validateReactionType(type);

        // Buscar reacción existente
        const existingReaction = await Reaction.findOne({
            where: { userId, postId, isDeleted: false }
        });

        let reaction;
        if (existingReaction) {
            // Actualizar reacción existente
            await existingReaction.update({ type });
            reaction = existingReaction;
        } else {
            // Crear nueva reacción
            reaction = await Reaction.create({
                userId,
                postId,
                type
            });
        }

        return formatReactionResponse(reaction);
    }

    /**
     * Agregar o actualizar reacción a reply
     */
    async addReplyReaction(userId, replyId, type) {
        // Verificar que el reply existe
        const reply = await Reply.findByPk(replyId);
        if (!reply) {
            throw new Error('Reply not found');
        }

        // Validar tipo de reacción
        this._validateReactionType(type);

        // Buscar reacción existente
        const existingReaction = await Reaction.findOne({
            where: { userId, replyId, isDeleted: false }
        });

        let reaction;
        if (existingReaction) {
            // Actualizar reacción existente
            await existingReaction.update({ type });
            reaction = existingReaction;
        } else {
            // Crear nueva reacción
            reaction = await Reaction.create({
                userId,
                replyId,
                type
            });
        }

        return formatReactionResponse(reaction);
    }

    /**
     * Eliminar reacción de post
     */
    async removePostReaction(userId, postId) {
        const reaction = await Reaction.findOne({
            where: { userId, postId, isDeleted: false }
        });

        if (!reaction) {
            throw new Error('Reaction not found');
        }

        await reaction.update({ isDeleted: true });
    }

    /**
     * Eliminar reacción de reply
     */
    async removeReplyReaction(userId, replyId) {
        const reaction = await Reaction.findOne({
            where: { userId, replyId, isDeleted: false }
        });

        if (!reaction) {
            throw new Error('Reaction not found');
        }

        await reaction.update({ isDeleted: true });
    }

    // Métodos helper privados
    _validateReactionType(type) {
        const validTypes = ['like', 'love', 'laugh', 'angry', 'sad'];
        if (!validTypes.includes(type)) {
            throw new Error('Invalid reaction type');
        }
    }

    _groupReactionsByType(reactions) {
        const grouped = {
            like: { count: 0, users: [] },
            love: { count: 0, users: [] },
            laugh: { count: 0, users: [] },
            angry: { count: 0, users: [] },
            sad: { count: 0, users: [] }
        };

        reactions.forEach(reaction => {
            const type = reaction.type;
            grouped[type].count++;
            
            // Solo mostrar primeros 10 usuarios por tipo
            if (grouped[type].users.length < 10) {
                grouped[type].users.push({
                    id: reaction.user.id,
                    firstName: reaction.user.firstName,
                    lastName: reaction.user.lastName,
                    avatarUrl: reaction.user.avatarUrl
                });
            }
        });

        return grouped;
    }

    async _getUserReaction(userId, postId, replyId) {
        const reaction = await Reaction.findOne({
            where: {
                userId,
                postId: postId || null,
                replyId: replyId || null,
                isDeleted: false
            },
            attributes: ['type']
        });

        return reaction ? reaction.type : null;
    }
}

export default new ReactionService();
```

---

## ✅ Validaciones

### Validación de Entrada

#### Validator para Reacciones
```javascript
// validators/reactionValidators.js
import { createValidationError } from './baseValidator.js';

/**
 * Tipos de reacción válidos
 */
const VALID_REACTION_TYPES = ['like', 'love', 'laugh', 'angry', 'sad'];

/**
 * Validar tipo de reacción
 */
export const validateReaction = (req, res, next) => {
    const { type } = req.body;
    const errors = [];

    if (!type) {
        errors.push('Reaction type is required');
    } else if (!VALID_REACTION_TYPES.includes(type)) {
        errors.push(`Invalid reaction type. Must be one of: ${VALID_REACTION_TYPES.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar UUID de contenido (post o reply)
 */
export const validateContentId = (req, res, next) => {
    const { id } = req.params;
    
    if (!id) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Content ID is required'
        });
    }

    // Validar formato UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid content ID format'
        });
    }

    next();
};
```

### Validación de Negocio

#### Reglas de Validación
```javascript
// En ReactionService
class ReactionService {
    async _validatePostExists(postId) {
        const post = await Post.findByPk(postId);
        if (!post) {
            throw new Error('Post not found');
        }
        return post;
    }

    async _validateReplyExists(replyId) {
        const reply = await Reply.findByPk(replyId);
        if (!reply) {
            throw new Error('Reply not found');
        }
        return reply;
    }

    _validateReactionType(type) {
        const validTypes = ['like', 'love', 'laugh', 'angry', 'sad'];
        if (!validTypes.includes(type)) {
            throw new Error('Invalid reaction type');
        }
    }

    async _validateUserCanReact(userId, postId, replyId) {
        // Verificar que el usuario existe y está activo
        const user = await User.findByPk(userId);
        if (!user || !user.isActive) {
            throw new Error('User not found or inactive');
        }

        // Verificar que el contenido no está eliminado
        if (postId) {
            const post = await Post.findByPk(postId);
            if (post.isDeleted) {
                throw new Error('Cannot react to deleted post');
            }
        }

        if (replyId) {
            const reply = await Reply.findByPk(replyId);
            if (reply.isDeleted) {
                throw new Error('Cannot react to deleted reply');
            }
        }
    }
}
```

---

## ⚡ Performance y Optimización

### Estrategias de Optimización

#### 1. **Índices de Base de Datos**
```sql
-- Índices específicos para consultas frecuentes
CREATE INDEX idx_reactions_post_type ON reactions(post_id, type) WHERE is_deleted = FALSE;
CREATE INDEX idx_reactions_reply_type ON reactions(reply_id, type) WHERE is_deleted = FALSE;
CREATE INDEX idx_reactions_user_content ON reactions(user_id, post_id, reply_id) WHERE is_deleted = FALSE;

-- Índice para conteos rápidos
CREATE INDEX idx_reactions_counts ON reactions(post_id, reply_id, type) WHERE is_deleted = FALSE;
```

#### 2. **Consultas Optimizadas**
```javascript
// Consulta optimizada para obtener conteos
const getReactionCounts = async (postId, replyId) => {
    const counts = await sequelize.query(`
        SELECT 
            type,
            COUNT(*) as count
        FROM reactions 
        WHERE ${postId ? 'post_id = :contentId' : 'reply_id = :contentId'}
        AND is_deleted = FALSE
        GROUP BY type
    `, {
        replacements: { contentId: postId || replyId },
        type: QueryTypes.SELECT
    });

    // Inicializar todos los tipos con 0
    const result = {
        like: 0, love: 0, laugh: 0, angry: 0, sad: 0
    };

    counts.forEach(({ type, count }) => {
        result[type] = parseInt(count);
    });

    return result;
};
```

#### 3. **Caching de Conteos**
```javascript
// Cache de conteos de reacciones (implementación futura)
class ReactionCache {
    static async getReactionCounts(contentType, contentId) {
        const cacheKey = `reactions:${contentType}:${contentId}`;
        
        // Intentar obtener del cache
        let counts = await redis.get(cacheKey);
        if (counts) {
            return JSON.parse(counts);
        }

        // Si no está en cache, calcular y guardar
        counts = await this._calculateCounts(contentType, contentId);
        await redis.setex(cacheKey, 300, JSON.stringify(counts)); // 5 min TTL
        
        return counts;
    }

    static async invalidateCache(contentType, contentId) {
        const cacheKey = `reactions:${contentType}:${contentId}`;
        await redis.del(cacheKey);
    }
}
```

#### 4. **Paginación de Usuarios**
```javascript
// Paginación para usuarios que reaccionaron
const getReactionUsers = async (postId, replyId, type, page = 1, limit = 10) => {
    const offset = (page - 1) * limit;
    
    return await Reaction.findAndCountAll({
        where: {
            postId: postId || null,
            replyId: replyId || null,
            type,
            isDeleted: false
        },
        include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
        }],
        limit,
        offset,
        order: [['created_at', 'DESC']]
    });
};
```

### Métricas de Performance

#### Benchmarks Objetivo
- **Tiempo de respuesta**: < 100ms para obtener reacciones
- **Throughput**: > 1000 reacciones/segundo
- **Consultas por reacción**: Máximo 3 queries
- **Uso de memoria**: < 50MB para 10K reacciones activas

#### Monitoreo
```javascript
// Middleware de métricas para reacciones
export const reactionMetrics = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        const endpoint = req.route.path;
        
        console.log({
            type: 'REACTION_METRICS',
            endpoint,
            method: req.method,
            duration: `${duration}ms`,
            status: res.statusCode,
            timestamp: new Date().toISOString()
        });
        
        // Alertar si es muy lento
        if (duration > 200) {
            console.warn(`Slow reaction endpoint: ${endpoint} took ${duration}ms`);
        }
    });
    
    next();
};
```

---

## 🧪 Testing

### Test Cases

#### 1. **Unit Tests - ReactionService**
```javascript
// tests/services/reactionService.test.js
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import reactionService from '../../src/app/services/reactionService.js';
import dbManager from '../../src/database/manager.js';

const { User, Post, Reply, Reaction } = dbManager.models;

describe('ReactionService', () => {
    let testUser, testPost, testReply;

    beforeEach(async () => {
        // Setup test data
        testUser = await User.create({
            email: 'test@example.com',
            passwordHash: 'hashedpassword',
            firstName: 'Test',
            lastName: 'User',
            roleId: 1
        });

        testPost = await Post.create({
            userId: testUser.id,
            content: 'Test post content',
            visibility: 'public'
        });

        testReply = await Reply.create({
            userId: testUser.id,
            commentId: 'some-comment-id',
            content: 'Test reply content'
        });
    });

    afterEach(async () => {
        // Cleanup
        await Reaction.destroy({ where: {}, force: true });
        await Reply.destroy({ where: {}, force: true });
        await Post.destroy({ where: {}, force: true });
        await User.destroy({ where: {}, force: true });
    });

    describe('addPostReaction', () => {
        it('should add new reaction to post', async () => {
            const result = await reactionService.addPostReaction(
                testUser.id, 
                testPost.id, 
                'like'
            );

            expect(result.type).toBe('like');
            expect(result.postId).toBe(testPost.id);
            expect(result.userId).toBe(testUser.id);
        });

        it('should update existing reaction', async () => {
            // Crear reacción inicial
            await reactionService.addPostReaction(testUser.id, testPost.id, 'like');
            
            // Cambiar reacción
            const result = await reactionService.addPostReaction(
                testUser.id, 
                testPost.id, 
                'love'
            );

            expect(result.type).toBe('love');
            
            // Verificar que solo hay una reacción
            const reactions = await Reaction.findAll({
                where: { userId: testUser.id, postId: testPost.id, isDeleted: false }
            });
            expect(reactions).toHaveLength(1);
        });

        it('should throw error for invalid reaction type', async () => {
            await expect(
                reactionService.addPostReaction(testUser.id, testPost.id, 'invalid')
            ).rejects.toThrow('Invalid reaction type');
        });

        it('should throw error for non-existent post', async () => {
            await expect(
                reactionService.addPostReaction(testUser.id, 'non-existent-id', 'like')
            ).rejects.toThrow('Post not found');
        });
    });

    describe('getPostReactions', () => {
        beforeEach(async () => {
            // Crear reacciones de prueba
            await Reaction.bulkCreate([
                { userId: testUser.id, postId: testPost.id, type: 'like' },
                { userId: testUser.id, postId: testPost.id, type: 'love' },
                { userId: testUser.id, postId: testPost.id, type: 'like' }
            ]);
        });

        it('should return grouped reactions', async () => {
            const result = await reactionService.getPostReactions(testPost.id);

            expect(result.reactions.like.count).toBeGreaterThan(0);
            expect(result.reactions.love.count).toBeGreaterThan(0);
            expect(result.totalReactions).toBeGreaterThan(0);
        });

        it('should return user reaction when authenticated', async () => {
            const result = await reactionService.getPostReactions(
                testPost.id, 
                testUser.id
            );

            expect(result.userReaction).toBeTruthy();
        });
    });

    describe('removePostReaction', () => {
        beforeEach(async () => {
            await reactionService.addPostReaction(testUser.id, testPost.id, 'like');
        });

        it('should remove existing reaction', async () => {
            await reactionService.removePostReaction(testUser.id, testPost.id);

            const reaction = await Reaction.findOne({
                where: { userId: testUser.id, postId: testPost.id, isDeleted: false }
            });
            expect(reaction).toBeNull();
        });

        it('should throw error when no reaction exists', async () => {
            await reactionService.removePostReaction(testUser.id, testPost.id);
            
            await expect(
                reactionService.removePostReaction(testUser.id, testPost.id)
            ).rejects.toThrow('Reaction not found');
        });
    });
});
```

#### 2. **Integration Tests - API Endpoints**
```javascript
// tests/integration/reactions.test.js
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { generateTestToken } from '../helpers/auth.js';
import { createTestUser, createTestPost } from '../helpers/factories.js';

describe('Reactions API', () => {
    let authToken, testUser, testPost;

    beforeAll(async () => {
        testUser = await createTestUser();
        testPost = await createTestPost(testUser.id);
        authToken = generateTestToken(testUser);
    });

    describe('POST /api/v1/posts/:id/reactions', () => {
        it('should add reaction to post', async () => {
            const response = await request(app)
                .put(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ type: 'like' })
                .expect(200);

            expect(response.body.type).toBe('like');
            expect(response.body.postId).toBe(testPost.id);
        });

        it('should require authentication', async () => {
            await request(app)
                .put(`/api/v1/posts/${testPost.id}/reactions`)
                .send({ type: 'like' })
                .expect(401);
        });

        it('should validate reaction type', async () => {
            const response = await request(app)
                .put(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ type: 'invalid' })
                .expect(422);

            expect(response.body.error).toBe('Validation Error');
        });
    });

    describe('GET /api/v1/posts/:id/reactions', () => {
        beforeAll(async () => {
            // Agregar algunas reacciones
            await request(app)
                .put(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ type: 'like' });
        });

        it('should get post reactions', async () => {
            const response = await request(app)
                .get(`/api/v1/posts/${testPost.id}/reactions`)
                .expect(200);

            expect(response.body.reactions).toBeDefined();
            expect(response.body.totalReactions).toBeGreaterThan(0);
        });

        it('should include user reaction when authenticated', async () => {
            const response = await request(app)
                .get(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.userReaction).toBe('like');
        });
    });

    describe('DELETE /api/v1/posts/:id/reactions', () => {
        it('should remove user reaction', async () => {
            // Primero agregar reacción
            await request(app)
                .put(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ type: 'like' });

            // Luego eliminarla
            await request(app)
                .delete(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            // Verificar que se eliminó
            const response = await request(app)
                .get(`/api/v1/posts/${testPost.id}/reactions`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.userReaction).toBeNull();
        });
    });
});
```

#### 3. **Performance Tests**
```javascript
// tests/performance/reactions.test.js
import { describe, it, expect } from 'vitest';
import reactionService from '../../src/app/services/reactionService.js';
import { createTestData } from '../helpers/performance.js';

describe('Reaction Performance Tests', () => {
    it('should handle 1000 reactions efficiently', async () => {
        const { users, posts } = await createTestData(100, 10);
        
        const start = Date.now();
        
        // Crear 1000 reacciones
        const promises = [];
        for (let i = 0; i < 1000; i++) {
            const user = users[i % users.length];
            const post = posts[i % posts.length];
            const type = ['like', 'love', 'laugh', 'angry', 'sad'][i % 5];
            
            promises.push(
                reactionService.addPostReaction(user.id, post.id, type)
            );
        }
        
        await Promise.all(promises);
        
        const duration = Date.now() - start;
        console.log(`Created 1000 reactions in ${duration}ms`);
        
        // Debe completarse en menos de 5 segundos
        expect(duration).toBeLessThan(5000);
    });

    it('should retrieve reactions quickly', async () => {
        const { posts } = await createTestData(10, 1);
        const post = posts[0];
        
        // Agregar muchas reacciones
        await createManyReactions(post.id, 1000);
        
        const start = Date.now();
        const result = await reactionService.getPostReactions(post.id);
        const duration = Date.now() - start;
        
        console.log(`Retrieved reactions in ${duration}ms`);
        
        // Debe completarse en menos de 100ms
        expect(duration).toBeLessThan(100);
        expect(result.totalReactions).toBe(1000);
    });
});
```

### Test Data Factories

#### Factories para Testing
```javascript
// tests/helpers/factories.js
import dbManager from '../../src/database/manager.js';
import bcrypt from 'bcrypt';

const { User, Post, Reply, Reaction } = dbManager.models;

export const createTestUser = async (overrides = {}) => {
    return await User.create({
        email: `test-${Date.now()}@example.com`,
        passwordHash: await bcrypt.hash('password123', 10),
        firstName: 'Test',
        lastName: 'User',
        roleId: 1,
        ...overrides
    });
};

export const createTestPost = async (userId, overrides = {}) => {
    return await Post.create({
        userId,
        content: 'Test post content',
        visibility: 'public',
        ...overrides
    });
};

export const createTestReaction = async (userId, postId, type = 'like') => {
    return await Reaction.create({
        userId,
        postId,
        type
    });
};

export const createManyReactions = async (postId, count = 100) => {
    const reactions = [];
    const types = ['like', 'love', 'laugh', 'angry', 'sad'];
    
    for (let i = 0; i < count; i++) {
        const user = await createTestUser();
        reactions.push({
            userId: user.id,
            postId,
            type: types[i % types.length]
        });
    }
    
    return await Reaction.bulkCreate(reactions);
};
```

---

## 📱 Casos de Uso

### Casos de Uso Principales

#### 1. **Usuario Reacciona a Post**
```
Actor: Usuario autenticado
Precondición: Usuario logueado, post existe y es visible
Flujo:
1. Usuario ve un post en su feed
2. Usuario hace clic en botón de reacción (like, love, etc.)
3. Sistema valida autenticación y permisos
4. Sistema verifica si ya existe reacción del usuario
5. Si existe: actualiza tipo de reacción
6. Si no existe: crea nueva reacción
7. Sistema actualiza contadores en tiempo real
8. UI se actualiza mostrando nueva reacción
Postcondición: Reacción registrada, contadores actualizados
```

#### 2. **Usuario Ve Reacciones de Post**
```
Actor: Usuario (autenticado o anónimo)
Precondición: Post existe y es visible
Flujo:
1. Usuario hace clic en contador de reacciones
2. Sistema obtiene todas las reacciones del post
3. Sistema agrupa reacciones por tipo
4. Sistema obtiene información de usuarios que reaccionaron
5. Si usuario autenticado: incluye su reacción actual
6. Sistema muestra modal/panel con reacciones agrupadas
Postcondición: Usuario ve quién reaccionó y con qué tipo
```

#### 3. **Usuario Cambia Reacción**
```
Actor: Usuario autenticado
Precondición: Usuario ya reaccionó al post
Flujo:
1. Usuario hace clic en diferente tipo de reacción
2. Sistema valida que usuario ya tiene reacción
3. Sistema actualiza tipo de reacción existente
4. Sistema actualiza contadores (resta anterior, suma nueva)
5. UI se actualiza mostrando cambio
Postcondición: Reacción actualizada, contadores correctos
```

#### 4. **Usuario Elimina Reacción**
```
Actor: Usuario autenticado
Precondición: Usuario ya reaccionó al post
Flujo:
1. Usuario hace clic en su reacción actual (toggle off)
2. Sistema valida que usuario tiene reacción
3. Sistema marca reacción como eliminada (soft delete)
4. Sistema actualiza contadores
5. UI se actualiza removiendo reacción
Postcondición: Reacción eliminada, contadores actualizados
```

### Casos de Uso Avanzados

#### 5. **Análisis de Engagement**
```
Actor: Creador de contenido
Precondición: Usuario tiene posts con reacciones
Flujo:
1. Usuario accede a estadísticas de sus posts
2. Sistema calcula métricas de engagement por post
3. Sistema agrupa reacciones por tipo y período
4. Sistema identifica posts más populares
5. Sistema muestra tendencias de reacciones
Postcondición: Usuario ve análisis de engagement
```

#### 6. **Moderación de Reacciones**
```
Actor: Moderador/Admin
Precondición: Permisos de moderación
Flujo:
1. Moderador detecta uso inapropiado de reacciones
2. Sistema permite ver historial de reacciones por usuario
3. Moderador puede eliminar reacciones específicas
4. Sistema registra acción de moderación
5. Sistema notifica al usuario si es necesario
Postcondición: Reacciones moderadas, logs registrados
```

### Flujos de Error

#### Error: Post No Encontrado
```
Flujo:
1. Usuario intenta reaccionar a post eliminado/inexistente
2. Sistema valida existencia del post
3. Sistema retorna error 404 "Post not found"
4. UI muestra mensaje de error apropiado
5. UI actualiza vista removiendo post inexistente
```

#### Error: Usuario No Autenticado
```
Flujo:
1. Usuario anónimo intenta reaccionar
2. Sistema valida token de autenticación
3. Sistema retorna error 401 "Authentication required"
4. UI redirige a login o muestra modal de autenticación
5. Después del login, UI permite completar acción
```

#### Error: Tipo de Reacción Inválido
```
Flujo:
1. Cliente envía tipo de reacción no válido
2. Sistema valida tipo contra lista permitida
3. Sistema retorna error 422 "Invalid reaction type"
4. UI muestra error de validación
5. UI previene envío de tipos inválidos
```

---

## 🚀 Roadmap

### Fase 1: Funcionalidad Básica ✅
- [x] CRUD de reacciones para posts
- [x] CRUD de reacciones para replies
- [x] 5 tipos de reacciones básicas
- [x] Contadores en tiempo real
- [x] API REST completa
- [x] Validaciones de negocio
- [x] Tests unitarios e integración

### Fase 2: Optimización y Performance 🔄
- [ ] **Caching de contadores** (Redis)
- [ ] **Índices optimizados** para consultas frecuentes
- [ ] **Paginación** de usuarios que reaccionaron
- [ ] **Compresión de respuestas** para listas grandes
- [ ] **Rate limiting** para prevenir spam
- [ ] **Métricas de performance** detalladas

### Fase 3: Funcionalidades Avanzadas 📋
- [ ] **Reacciones personalizadas** por comunidad
- [ ] **Reacciones temporales** (stories, eventos)
- [ ] **Notificaciones** de reacciones importantes
- [ ] **Análisis de sentiment** basado en reacciones
- [ ] **Trending posts** basado en reacciones
- [ ] **Reacciones en tiempo real** (WebSockets)

### Fase 4: Analytics y Insights 📊
- [ ] **Dashboard de engagement** para creadores
- [ ] **Métricas de reacciones** por período
- [ ] **Análisis de audiencia** basado en reacciones
- [ ] **Reportes de moderación** de reacciones
- [ ] **A/B testing** de tipos de reacciones
- [ ] **Machine learning** para recomendaciones

### Fase 5: Integración Social 🌐
- [ ] **Reacciones cruzadas** entre plataformas
- [ ] **Import/export** de reacciones
- [ ] **API pública** para terceros
- [ ] **Widgets embebibles** de reacciones
- [ ] **Integración con redes sociales** externas
- [ ] **Reacciones offline** con sincronización

### Mejoras Técnicas Continuas

#### Performance
- **Database sharding** para escalar reacciones
- **CDN caching** para contadores frecuentes
- **Async processing** para operaciones pesadas
- **Connection pooling** optimizado
- **Query optimization** continua

#### Seguridad
- **Rate limiting** por usuario y IP
- **Validación de integridad** de reacciones
- **Audit logging** completo
- **Detección de bots** y spam
- **Encriptación** de datos sensibles

#### Monitoreo
- **Alertas** de performance degradada
- **Dashboards** de métricas en tiempo real
- **Logging estructurado** para debugging
- **Health checks** automatizados
- **Capacity planning** basado en métricas

### Consideraciones Futuras

#### Escalabilidad
- **Microservicios** para reacciones independientes
- **Event sourcing** para historial completo
- **CQRS** para separar lecturas y escrituras
- **Distributed caching** multi-región
- **Auto-scaling** basado en carga

#### UX/UI
- **Animaciones** fluidas de reacciones
- **Gestos táctiles** para móviles
- **Accesibilidad** completa (WCAG 2.1)
- **Temas personalizables** de reacciones
- **Shortcuts de teclado** para power users

#### Integración
- **GraphQL** para consultas flexibles
- **WebSockets** para updates en tiempo real
- **Push notifications** para reacciones importantes
- **Email digests** de actividad de reacciones
- **Mobile SDKs** para apps nativas

---

## 📚 Documentación Técnica Adicional

### Diagramas de Arquitectura

#### Diagrama de Flujo - Agregar Reacción
```
[Usuario] → [UI] → [API Gateway] → [Auth Middleware] → [Validation] 
    ↓
[Controller] → [Service] → [Database] → [Response] → [UI Update]
    ↓
[Cache Update] → [Metrics] → [Notifications]
```

#### Diagrama de Base de Datos
```
users (1) ←→ (N) reactions (N) ←→ (1) posts
                    ↓
                reactions (N) ←→ (1) replies
```

### Configuración de Desarrollo

#### Variables de Entorno
```bash
# .env.development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=apia_development
DB_USER=postgres
DB_PASSWORD=password

# Redis para caching (opcional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutos
RATE_LIMIT_MAX_REQUESTS=100  # 100 requests por ventana
```

#### Scripts de Desarrollo
```json
{
  "scripts": {
    "dev": "nodemon src/server.js",
    "test": "vitest",
    "test:reactions": "vitest tests/reactions",
    "test:performance": "vitest tests/performance",
    "db:migrate": "sequelize-cli db:migrate",
    "db:seed": "sequelize-cli db:seed:all",
    "db:reset": "npm run db:migrate:undo:all && npm run db:migrate && npm run db:seed"
  }
}
```

### Guías de Contribución

#### Agregar Nuevo Tipo de Reacción
1. **Actualizar enum** en migración de base de datos
2. **Modificar validación** en `reactionValidators.js`
3. **Actualizar constantes** en `reactionService.js`
4. **Agregar tests** para nuevo tipo
5. **Actualizar documentación** de API
6. **Crear migración** para datos existentes

#### Optimizar Performance
1. **Identificar bottleneck** con profiling
2. **Agregar índices** específicos si es necesario
3. **Implementar caching** para consultas frecuentes
4. **Optimizar queries** con EXPLAIN ANALYZE
5. **Agregar métricas** de monitoreo
6. **Documentar cambios** de performance

---

## 🔧 Troubleshooting

### Problemas Comunes

#### 1. **Reacciones Duplicadas**
```
Síntoma: Usuario puede tener múltiples reacciones al mismo post
Causa: Falta de constraint único o race condition
Solución: 
- Verificar índices únicos en BD
- Implementar locking en service
- Validar en múltiples capas
```

#### 2. **Contadores Incorrectos**
```
Síntoma: Número de reacciones no coincide con conteo real
Causa: Soft delete no considerado o cache desactualizado
Solución:
- Incluir WHERE is_deleted = FALSE en queries
- Invalidar cache después de cambios
- Implementar job de reconciliación
```

#### 3. **Performance Lenta**
```
Síntoma: Endpoints de reacciones tardan > 500ms
Causa: Falta de índices o queries N+1
Solución:
- Agregar índices específicos
- Usar includes optimizados
- Implementar caching
- Paginar resultados grandes
```

#### 4. **Errores de Validación**
```
Síntoma: Tipos de reacción inválidos pasan validación
Causa: Validación inconsistente entre capas
Solución:
- Centralizar validación en service
- Usar enums de BD
- Validar en middleware
- Tests de validación completos
```

### Logs de Debug

#### Habilitar Logging Detallado
```javascript
// config/logging.js
export const reactionLogger = {
    logReactionCreated: (userId, contentType, contentId, type) => {
        console.log({
            event: 'REACTION_CREATED',
            userId,
            contentType,
            contentId,
            type,
            timestamp: new Date().toISOString()
        });
    },
    
    logReactionUpdated: (reactionId, oldType, newType) => {
        console.log({
            event: 'REACTION_UPDATED',
            reactionId,
            oldType,
            newType,
            timestamp: new Date().toISOString()
        });
    },
    
    logPerformanceWarning: (operation, duration) => {
        if (duration > 200) {
            console.warn({
                event: 'SLOW_REACTION_OPERATION',
                operation,
                duration: `${duration}ms`,
                timestamp: new Date().toISOString()
            });
        }
    }
};
```

### Comandos de Mantenimiento

#### Limpiar Reacciones Huérfanas
```sql
-- Encontrar reacciones sin post/reply válido
SELECT r.id, r.post_id, r.reply_id 
FROM reactions r 
LEFT JOIN posts p ON r.post_id = p.id 
LEFT JOIN replies rep ON r.reply_id = rep.id 
WHERE (r.post_id IS NOT NULL AND p.id IS NULL) 
   OR (r.reply_id IS NOT NULL AND rep.id IS NULL);

-- Marcar como eliminadas
UPDATE reactions 
SET is_deleted = TRUE 
WHERE id IN (/* IDs de query anterior */);
```

#### Recalcular Contadores
```javascript
// scripts/recalculate-reaction-counts.js
import dbManager from '../src/database/manager.js';

const { Post, Reply, Reaction } = dbManager.models;

const recalculatePostReactions = async () => {
    const posts = await Post.findAll();
    
    for (const post of posts) {
        const counts = await Reaction.findAll({
            where: { postId: post.id, isDeleted: false },
            attributes: ['type', [sequelize.fn('COUNT', '*'), 'count']],
            group: ['type'],
            raw: true
        });
        
        console.log(`Post ${post.id} reactions:`, counts);
    }
};

recalculatePostReactions().catch(console.error);
```

---

Esta documentación completa del sistema de reacciones proporciona toda la información necesaria para entender, desarrollar, mantener y escalar el sistema de reacciones de APIA Social Platform.