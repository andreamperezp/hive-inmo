# 💬 hive - Sistema Completo de Posts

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
El sistema de posts de hive es el núcleo de la plataforma social que permite a usuarios:
- Crear contenido textual y multimedia
- Interactuar mediante comentarios y reacciones
- Compartir posts de otros usuarios
- Gestionar visibilidad (público, privado, solo contactos)
- Participar en conversaciones anidadas (replies)

### **Tipos de Contenido**
- **Post Original**: Contenido creado por el usuario
- **Share**: Compartir post de otro usuario con comentario opcional
- **Comentario**: Respuesta directa a un post
- **Reply**: Respuesta a un comentario (conversación anidada)

### **Niveles de Visibilidad**
- **public**: Visible para todos los usuarios
- **private**: Solo visible para el autor
- **connections**: Solo visible para contactos del autor

### **Sistema de Reacciones**
- **like**: Me gusta
- **love**: Me encanta
- **laugh**: Me divierte
- **angry**: Me enoja
- **sad**: Me entristece

---

## 🗄️ **Base de Datos**

### **Tabla: posts**
```sql
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    community_id UUID REFERENCES communities(id) ON DELETE SET NULL,
    content TEXT,
    media_url TEXT,
    visibility post_visibility DEFAULT 'public',
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT posts_content_or_media CHECK (
        content IS NOT NULL OR media_url IS NOT NULL
    )
);

-- Enum para visibilidad
CREATE TYPE post_visibility AS ENUM ('public', 'private', 'connections');

-- Índices
CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_community_id ON posts(community_id);
CREATE INDEX idx_posts_visibility ON posts(visibility);
CREATE INDEX idx_posts_is_deleted ON posts(is_deleted);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_content ON posts USING gin(to_tsvector('spanish', content));
```

### **Tabla: comments**
```sql
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_is_deleted ON comments(is_deleted);
CREATE INDEX idx_comments_created_at ON comments(created_at);
```

### **Tabla: replies**
```sql
CREATE TABLE replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_replies_comment_id ON replies(comment_id);
CREATE INDEX idx_replies_user_id ON replies(user_id);
CREATE INDEX idx_replies_is_deleted ON replies(is_deleted);
CREATE INDEX idx_replies_created_at ON replies(created_at);
```

### **Tabla: reactions**
```sql
CREATE TABLE reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type reaction_type NOT NULL,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(post_id, user_id)
);

-- Enum para tipos de reacción
CREATE TYPE reaction_type AS ENUM ('like', 'love', 'laugh', 'angry', 'sad');

-- Índices
CREATE INDEX idx_reactions_post_id ON reactions(post_id);
CREATE INDEX idx_reactions_user_id ON reactions(user_id);
CREATE INDEX idx_reactions_type ON reactions(type);
CREATE INDEX idx_reactions_is_deleted ON reactions(is_deleted);
```

### **Tabla: reply_reactions**
```sql
CREATE TABLE reply_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reply_id UUID NOT NULL REFERENCES replies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type reaction_type NOT NULL,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(reply_id, user_id)
);

-- Índices
CREATE INDEX idx_reply_reactions_reply_id ON reply_reactions(reply_id);
CREATE INDEX idx_reply_reactions_user_id ON reply_reactions(user_id);
CREATE INDEX idx_reply_reactions_type ON reply_reactions(type);
CREATE INDEX idx_reply_reactions_is_deleted ON reply_reactions(is_deleted);
```

### **Tabla: shares**
```sql
CREATE TABLE shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    community_id UUID REFERENCES communities(id) ON DELETE SET NULL,
    content TEXT,
    visibility post_visibility DEFAULT 'public',
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_shares_user_id ON shares(user_id);
CREATE INDEX idx_shares_post_id ON shares(post_id);
CREATE INDEX idx_shares_community_id ON shares(community_id);
CREATE INDEX idx_shares_visibility ON shares(visibility);
CREATE INDEX idx_shares_is_deleted ON shares(is_deleted);
CREATE INDEX idx_shares_created_at ON shares(created_at DESC);
```

### **Diagrama de Relaciones**
```
┌─────────────────┐       ┌─────────────────┐
│     users       │       │     posts       │
│                 │       │                 │
│ id (PK)         │◄──────┤ user_id (FK)    │
│ email           │       │ id (PK)         │
│ firstName       │       │ content         │
│ role_id         │       │ media_url       │
└─────────────────┘       │ visibility      │
         │                │ community_id    │
         │                │ is_deleted      │
         │                └─────────────────┘
         │                         │
         │                         │
         ▼                         ▼
┌─────────────────┐       ┌─────────────────┐
│    comments     │       │    reactions    │
│                 │       │                 │
│ id (PK)         │       │ id (PK)         │
│ post_id (FK)    │       │ post_id (FK)    │
│ user_id (FK)    │       │ user_id (FK)    │
│ content         │       │ type            │
│ is_deleted      │       │ is_deleted      │
└─────────────────┘       └─────────────────┘
         │
         │
         ▼
┌─────────────────┐       ┌─────────────────┐
│     replies     │       │ reply_reactions │
│                 │       │                 │
│ id (PK)         │       │ id (PK)         │
│ comment_id (FK) │       │ reply_id (FK)   │
│ user_id (FK)    │       │ user_id (FK)    │
│ content         │       │ type            │
│ is_deleted      │       │ is_deleted      │
└─────────────────┘       └─────────────────┘

┌─────────────────┐
│     shares      │
│                 │
│ id (PK)         │
│ user_id (FK)    │
│ post_id (FK)    │
│ community_id(FK)│
│ content         │
│ visibility      │
│ is_deleted      │
└─────────────────┘
```

---

## 📊 **Modelos y Relaciones**

### **Modelo Post**
```javascript
// models/post.js
const Post = sequelize.define('Post', {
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
    communityId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'community_id'
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [1, 5000]
        }
    },
    mediaUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'media_url'
    },
    visibility: {
        type: DataTypes.ENUM('public', 'private', 'connections'),
        allowNull: false,
        defaultValue: 'public'
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'posts',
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
    validate: {
        contentOrMedia() {
            if (!this.content && !this.mediaUrl) {
                throw new Error('Either content or media is required');
            }
        }
    }
});
```

### **Modelo Comment**
```javascript
// models/comment.js
const Comment = sequelize.define('Comment', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    postId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'post_id'
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            len: [1, 1000],
            notEmpty: true
        }
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'comments',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    }
});
```

### **Modelo Reply**
```javascript
// models/reply.js
const Reply = sequelize.define('Reply', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    commentId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'comment_id'
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            len: [1, 1000],
            notEmpty: true
        }
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'replies',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    }
});
```

### **Modelo Reaction**
```javascript
// models/reaction.js
const Reaction = sequelize.define('Reaction', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    postId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'post_id'
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    type: {
        type: DataTypes.ENUM('like', 'love', 'laugh', 'angry', 'sad'),
        allowNull: false
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'reactions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    }
});
```

### **Modelo Share**
```javascript
// models/share.js
const Share = sequelize.define('Share', {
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
    postId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'post_id'
    },
    communityId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'community_id'
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [1, 1000]
        }
    },
    visibility: {
        type: DataTypes.ENUM('public', 'private', 'connections'),
        allowNull: false,
        defaultValue: 'public'
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_deleted'
    }
}, {
    tableName: 'shares',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    defaultScope: {
        where: { isDeleted: false }
    }
});
```

### **Asociaciones**
```javascript
// En database/manager.js
setupAssociations() {
    const { Post, User, Comment, Reply, Reaction, ReplyReaction, Share, Community } = this.models;
    
    // Post associations
    Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });
    Post.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
    Post.hasMany(Comment, { foreignKey: 'postId', as: 'comments' });
    Post.hasMany(Reaction, { foreignKey: 'postId', as: 'reactions' });
    Post.hasMany(Share, { foreignKey: 'postId', as: 'shares' });
    
    // Comment associations
    Comment.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
    Comment.belongsTo(User, { foreignKey: 'userId', as: 'author' });
    Comment.hasMany(Reply, { foreignKey: 'commentId', as: 'replies' });
    
    // Reply associations
    Reply.belongsTo(Comment, { foreignKey: 'commentId', as: 'comment' });
    Reply.belongsTo(User, { foreignKey: 'userId', as: 'author' });
    Reply.hasMany(ReplyReaction, { foreignKey: 'replyId', as: 'reactions' });
    
    // Reaction associations
    Reaction.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
    Reaction.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    
    // Share associations
    Share.belongsTo(User, { foreignKey: 'userId', as: 'author' });
    Share.belongsTo(Post, { foreignKey: 'postId', as: 'originalPost' });
    Share.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
}
```

---

## 🎯 **Lógica de Negocio**

### **PostService - Operaciones Principales**
```javascript
// services/postService.js
class PostService {
    /**
     * Crear nuevo post
     */
    async createPost(userId, { content, mediaFile, visibility = 'public', communityId = null }) {
        // Validar contenido o media
        if (!content && !mediaFile) {
            throw new Error('Either content or media file is required');
        }

        // Upload media si existe
        let mediaUrl = null;
        if (mediaFile) {
            mediaUrl = await this._uploadMedia(mediaFile, userId);
        }

        // Crear post
        const [post, user] = await Promise.all([
            Post.create({ userId, content, mediaUrl, visibility, communityId }),
            this._getUserData(userId)
        ]);

        return formatPostResponse(post, user);
    }

    /**
     * Obtener feed personalizado
     */
    async getFeed(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        
        // Query compleja para feed personalizado
        const query = `
            SELECT DISTINCT
                'post' as type,
                p.id,
                p.user_id,
                p.community_id,
                p.content,
                p.media_url,
                p.visibility,
                p.created_at,
                p.updated_at,
                u.first_name,
                u.last_name,
                u.avatar_url
            FROM posts p
            INNER JOIN users u ON p.user_id = u.id
            LEFT JOIN contacts c ON (c.user_id = $1 AND c.contact_id = p.user_id)
            WHERE p.is_deleted = false
            AND (
                p.visibility = 'public'
                OR (p.visibility = 'connections' AND c.id IS NOT NULL)
                OR p.user_id = $1
            )
            
            UNION ALL
            
            SELECT DISTINCT
                'share' as type,
                s.id,
                s.user_id,
                s.community_id,
                s.content,
                NULL as media_url,
                s.visibility,
                s.created_at,
                s.updated_at,
                u.first_name,
                u.last_name,
                u.avatar_url
            FROM shares s
            INNER JOIN users u ON s.user_id = u.id
            INNER JOIN posts p ON s.post_id = p.id
            LEFT JOIN contacts c ON (c.user_id = $1 AND c.contact_id = s.user_id)
            WHERE s.is_deleted = false
            AND p.is_deleted = false
            AND (
                s.visibility = 'public'
                OR (s.visibility = 'connections' AND c.id IS NOT NULL)
                OR s.user_id = $1
            )
            
            ORDER BY created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const rows = await sequelize.query(query, {
            bind: [userId, limit, offset],
            type: QueryTypes.SELECT
        });

        // Formatear respuestas usando formatters
        const feedItems = await Promise.all(
            rows.map(item => formatFeedItemResponse(item, userId))
        );

        return {
            data: feedItems,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                hasMore: rows.length === limit
            }
        };
    }

    /**
     * Obtener posts de usuario específico
     */
    async getUserPosts(targetUserId, currentUserId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        
        // Determinar visibilidad según relación
        const isOwnProfile = targetUserId === currentUserId;
        const isContact = await this._areConnected(currentUserId, targetUserId);
        
        let visibilityFilter = ['public'];
        if (isOwnProfile) {
            visibilityFilter = ['public', 'private', 'connections'];
        } else if (isContact) {
            visibilityFilter = ['public', 'connections'];
        }

        const { count, rows } = await Post.findAndCountAll({
            where: {
                userId: targetUserId,
                visibility: { [Op.in]: visibilityFilter }
            },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        return {
            data: rows.map(post => formatPostResponse(post, post.author)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Actualizar post
     */
    async updatePost(postId, userId, { content, mediaFile }) {
        const post = await this._validatePostOwnership(postId, userId);
        
        // Validar que hay contenido
        if (!content && !mediaFile && !post.mediaUrl) {
            throw new Error('Either content or media file is required');
        }

        let mediaUrl = post.mediaUrl;
        if (mediaFile) {
            mediaUrl = await this._uploadMedia(mediaFile, userId);
        }

        const [updatedPost, user] = await Promise.all([
            post.update({ content, mediaUrl }),
            this._getUserData(userId)
        ]);

        return formatPostResponse(updatedPost, user);
    }

    /**
     * Eliminar post (soft delete)
     */
    async deletePost(postId, userId) {
        const post = await this._validatePostOwnership(postId, userId);
        await post.update({ isDeleted: true });
        
        return { message: 'Post deleted successfully' };
    }

    // Métodos helper privados
    async _validatePostOwnership(postId, userId) {
        const post = await Post.findByPk(postId);
        if (!post || post.userId !== userId) {
            throw new Error('Post not found or unauthorized');
        }
        return post;
    }

    async _uploadMedia(mediaFile, userId) {
        return process.env.NODE_ENV === 'test' 
            ? 'https://test-bucket.s3.amazonaws.com/test-file.jpg'
            : await uploadToS3('posts', mediaFile, `${userId}-${Date.now()}`);
    }

    async _getUserData(userId) {
        return User.findByPk(userId, { 
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] 
        });
    }

    async _areConnected(userId1, userId2) {
        if (!userId1 || userId1 === userId2) return false;
        
        const contact = await Contact.findOne({
            where: {
                [Op.or]: [
                    { userId: userId1, contactId: userId2 },
                    { userId: userId2, contactId: userId1 }
                ]
            }
        });
        
        return !!contact;
    }
}
```

### **CommentService - Sistema de Comentarios**
```javascript
// services/commentService.js
class CommentService {
    /**
     * Crear comentario
     */
    async createComment(postId, userId, { content }) {
        // Verificar que el post existe y es accesible
        const post = await this._getAccessiblePost(postId, userId);
        
        const [comment, user] = await Promise.all([
            Comment.create({ postId, userId, content }),
            this._getUserData(userId)
        ]);

        return formatCommentResponse(comment, user);
    }

    /**
     * Obtener comentarios de un post
     */
    async getPostComments(postId, currentUserId, page = 1, limit = 10) {
        // Verificar acceso al post
        await this._getAccessiblePost(postId, currentUserId);
        
        const offset = (page - 1) * limit;
        
        const { count, rows } = await Comment.findAndCountAll({
            where: { postId },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'ASC']],
            distinct: true
        });

        return {
            data: rows.map(comment => formatCommentResponse(comment, comment.author)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Actualizar comentario
     */
    async updateComment(commentId, userId, { content }) {
        const comment = await this._validateCommentOwnership(commentId, userId);
        
        const [updatedComment, user] = await Promise.all([
            comment.update({ content }),
            this._getUserData(userId)
        ]);

        return formatCommentResponse(updatedComment, user);
    }

    /**
     * Eliminar comentario
     */
    async deleteComment(commentId, userId) {
        const comment = await this._validateCommentOwnership(commentId, userId);
        await comment.update({ isDeleted: true });
        
        return { message: 'Comment deleted successfully' };
    }

    // Métodos helper privados
    async _getAccessiblePost(postId, userId) {
        const post = await Post.findByPk(postId, {
            include: [{
                model: User,
                as: 'author',
                attributes: ['id']
            }]
        });

        if (!post) {
            throw new Error('Post not found');
        }

        // Verificar acceso según visibilidad
        if (post.visibility === 'private' && post.userId !== userId) {
            throw new Error('Post not found');
        }

        if (post.visibility === 'connections' && post.userId !== userId) {
            const isContact = await this._areConnected(userId, post.userId);
            if (!isContact) {
                throw new Error('Post not found');
            }
        }

        return post;
    }

    async _validateCommentOwnership(commentId, userId) {
        const comment = await Comment.findByPk(commentId);
        if (!comment || comment.userId !== userId) {
            throw new Error('Comment not found or unauthorized');
        }
        return comment;
    }
}
```

### **ReactionService - Sistema de Reacciones**
```javascript
// services/reactionService.js
class ReactionService {
    /**
     * Agregar o cambiar reacción a post
     */
    async togglePostReaction(postId, userId, { type }) {
        // Verificar acceso al post
        await this._getAccessiblePost(postId, userId);
        
        const existingReaction = await Reaction.findOne({
            where: { postId, userId }
        });

        if (existingReaction) {
            if (existingReaction.type === type) {
                // Quitar reacción
                await existingReaction.update({ isDeleted: true });
                return { message: 'Reaction removed' };
            } else {
                // Cambiar tipo de reacción
                await existingReaction.update({ type, isDeleted: false });
                return { message: 'Reaction updated', type };
            }
        } else {
            // Crear nueva reacción
            await Reaction.create({ postId, userId, type });
            return { message: 'Reaction added', type };
        }
    }

    /**
     * Quitar reacción de post
     */
    async removePostReaction(postId, userId) {
        const reaction = await Reaction.findOne({
            where: { postId, userId }
        });

        if (!reaction) {
            throw new Error('Reaction not found');
        }

        await reaction.update({ isDeleted: true });
        return { message: 'Reaction removed' };
    }

    /**
     * Obtener reacciones de un post
     */
    async getPostReactions(postId, currentUserId) {
        // Verificar acceso al post
        await this._getAccessiblePost(postId, currentUserId);
        
        const reactions = await Reaction.findAll({
            where: { postId },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            }],
            order: [['created_at', 'DESC']]
        });

        // Agrupar por tipo
        const reactionsByType = reactions.reduce((acc, reaction) => {
            if (!acc[reaction.type]) {
                acc[reaction.type] = [];
            }
            acc[reaction.type].push({
                userId: reaction.userId,
                user: reaction.user,
                createdAt: reaction.created_at
            });
            return acc;
        }, {});

        // Contar por tipo
        const reactionCounts = reactions.reduce((acc, reaction) => {
            acc[reaction.type] = (acc[reaction.type] || 0) + 1;
            return acc;
        }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

        // Reacción del usuario actual
        const userReaction = reactions.find(r => r.userId === currentUserId);

        return {
            reactions: reactionsByType,
            counts: reactionCounts,
            userReaction: userReaction ? userReaction.type : null,
            total: reactions.length
        };
    }
}
```

---

## 🔗 **Endpoints API**

### **Posts - CRUD Principal**
```javascript
// POST /api/v1/posts - Crear post
{
    "content": "Contenido del post",
    "mediaFile": "data:image/jpeg;base64,/9j/4AAQ...", // Opcional
    "visibility": "public", // public|private|connections
    "communityId": "uuid" // Opcional
}

// GET /api/v1/posts - Feed personalizado
// Query params: ?page=1&limit=10

// GET /api/v1/posts/:id - Post específico

// PATCH /api/v1/posts/:id - Actualizar post
{
    "content": "Contenido actualizado",
    "mediaFile": "data:image/jpeg;base64,..." // Opcional
}

// DELETE /api/v1/posts/:id - Eliminar post (soft delete)
```

### **Comentarios**
```javascript
// POST /api/v1/posts/:id/comments - Crear comentario
{
    "content": "Contenido del comentario"
}

// GET /api/v1/posts/:id/comments - Obtener comentarios
// Query params: ?page=1&limit=10

// PATCH /api/v1/comments/:id - Actualizar comentario
{
    "content": "Contenido actualizado"
}

// DELETE /api/v1/comments/:id - Eliminar comentario
```

### **Replies (Respuestas a Comentarios)**
```javascript
// POST /api/v1/comments/:id/replies - Crear reply
{
    "content": "Contenido de la respuesta"
}

// GET /api/v1/comments/:id/replies - Obtener replies
// Query params: ?page=1&limit=10

// PATCH /api/v1/replies/:id - Actualizar reply
{
    "content": "Contenido actualizado"
}

// DELETE /api/v1/replies/:id - Eliminar reply
```

### **Reacciones**
```javascript
// PUT /api/v1/posts/:id/reactions - Agregar/cambiar reacción
{
    "type": "like" // like|love|laugh|angry|sad
}

// DELETE /api/v1/posts/:id/reactions - Quitar reacción

// GET /api/v1/posts/:id/reactions - Obtener reacciones

// PUT /api/v1/replies/:id/reactions - Reacción a reply
{
    "type": "like"
}

// DELETE /api/v1/replies/:id/reactions - Quitar reacción de reply
```

### **Shares (Compartir Posts)**
```javascript
// POST /api/v1/posts/:id/share - Compartir post
{
    "content": "Comentario al compartir", // Opcional
    "visibility": "public", // public|private|connections
    "communityId": "uuid" // Opcional
}

// GET /api/v1/shares - Mis shares
// Query params: ?page=1&limit=10

// DELETE /api/v1/shares/:id - Eliminar share
```

### **Feed y Listados**
```javascript
// GET /api/v1/feed - Feed público (sin auth)
// Query params: ?page=1&limit=10

// GET /api/v1/users/:id/posts - Posts de usuario específico
// Query params: ?page=1&limit=10

// GET /api/v1/users/:id/comments - Comentarios de usuario
// Query params: ?page=1&limit=10

// GET /api/v1/users/:id/reactions - Reacciones de usuario
// Query params: ?page=1&limit=10&type=like
```

---

## 👥 **Flujos de Usuario**

### **Flujo 1: Crear y Publicar Post**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant S as PostService
    participant DB as Database
    participant S3 as AWS S3

    U->>A: Crear post con contenido/media
    A->>A: Validar datos (content o mediaFile)
    A->>S: createPost(userId, data)
    
    alt Con archivo media
        S->>S3: Upload archivo a S3
        S3-->>S: URL del archivo
    end
    
    S->>DB: Crear registro en posts
    DB-->>S: Post creado
    S->>DB: Obtener datos del usuario
    DB-->>S: Datos del usuario
    S->>S: Formatear respuesta
    S-->>A: Post formateado
    A-->>U: Post publicado exitosamente
```

### **Flujo 2: Interacción Social (Comentar y Reaccionar)**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant CS as CommentService
    participant RS as ReactionService
    participant DB as Database

    U->>A: Ver post en feed
    A->>A: Verificar acceso según visibilidad
    
    U->>A: Agregar comentario
    A->>CS: createComment(postId, userId, data)
    CS->>DB: Verificar acceso al post
    CS->>DB: Crear comentario
    DB-->>CS: Comentario creado
    CS-->>A: Comentario formateado
    A-->>U: Comentario publicado
    
    U->>A: Reaccionar al post
    A->>RS: togglePostReaction(postId, userId, type)
    RS->>DB: Buscar reacción existente
    
    alt Reacción nueva
        RS->>DB: Crear reacción
    else Cambiar reacción
        RS->>DB: Actualizar tipo
    else Quitar reacción
        RS->>DB: Marcar como eliminada
    end
    
    RS-->>A: Estado de reacción
    A-->>U: Reacción actualizada
```

### **Flujo 3: Feed Personalizado**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant PS as PostService
    participant DB as Database

    U->>A: Solicitar feed
    A->>PS: getFeed(userId, page, limit)
    PS->>DB: Query compleja con visibilidad
    
    Note over PS,DB: Incluye posts públicos,<br/>posts de contactos,<br/>posts propios, shares
    
    DB-->>PS: Resultados paginados
    PS->>PS: Formatear cada item del feed
    PS-->>A: Feed formateado
    A-->>U: Mostrar posts y shares
```

### **Flujo 4: Compartir Post**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as App
    participant SS as ShareService
    participant DB as Database

    U->>A: Compartir post
    A->>SS: sharePost(postId, userId, data)
    SS->>DB: Verificar acceso al post original
    SS->>DB: Crear registro en shares
    DB-->>SS: Share creado
    SS->>DB: Obtener datos completos
    DB-->>SS: Post original + usuario
    SS->>SS: Formatear respuesta de share
    SS-->>A: Share formateado
    A-->>U: Post compartido exitosamente
```

---

## 🔒 **Validaciones y Permisos**

### **Validaciones de Contenido**
```javascript
// Validaciones por tipo de contenido
const CONTENT_LIMITS = {
    POST_CONTENT: { min: 1, max: 5000 },
    COMMENT_CONTENT: { min: 1, max: 1000 },
    REPLY_CONTENT: { min: 1, max: 1000 },
    SHARE_CONTENT: { min: 1, max: 1000 }
};

// Tipos de reacción válidos
const REACTION_TYPES = ['like', 'love', 'laugh', 'angry', 'sad'];

// Niveles de visibilidad
const VISIBILITY_LEVELS = ['public', 'private', 'connections'];

// Validación de archivos media
const MEDIA_VALIDATION = {
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 100 * 1024 * 1024, // 100MB
    folder: 'posts'
};
```

### **Sistema de Permisos por Visibilidad**
```javascript
// Matriz de permisos de acceso
const ACCESS_MATRIX = {
    public: {
        view: ['everyone'],
        comment: ['authenticated'],
        react: ['authenticated'],
        share: ['authenticated']
    },
    connections: {
        view: ['author', 'contacts'],
        comment: ['author', 'contacts'],
        react: ['author', 'contacts'],
        share: ['author', 'contacts']
    },
    private: {
        view: ['author'],
        comment: ['author'],
        react: ['author'],
        share: ['author']
    }
};

// Verificación de permisos
const checkPostAccess = async (post, currentUserId, action = 'view') => {
    const { visibility, userId: authorId } = post;
    
    // Autor siempre tiene acceso
    if (currentUserId === authorId) return true;
    
    // Posts públicos
    if (visibility === 'public') {
        return action === 'view' || currentUserId !== null;
    }
    
    // Posts privados
    if (visibility === 'private') {
        return false;
    }
    
    // Posts para contactos
    if (visibility === 'connections') {
        return await areConnected(currentUserId, authorId);
    }
    
    return false;
};
```

### **Validaciones de Negocio**
```javascript
// Reglas de negocio específicas
const BUSINESS_RULES = {
    // No se puede comentar en posts eliminados
    canComment: (post) => !post.isDeleted,
    
    // No se puede reaccionar a contenido propio en algunos casos
    canReact: (post, userId) => post.userId !== userId || ALLOW_SELF_REACTIONS,
    
    // Límite de caracteres por tipo de contenido
    validateContentLength: (content, type) => {
        const limits = CONTENT_LIMITS[type];
        return content.length >= limits.min && content.length <= limits.max;
    },
    
    // Validar que existe contenido o media
    validatePostContent: (content, mediaUrl) => {
        return !!(content || mediaUrl);
    },
    
    // Validar tipo de reacción
    validateReactionType: (type) => {
        return REACTION_TYPES.includes(type);
    }
};
```

---

## ⚠️ **Códigos de Error**

### **Errores de Validación (422)**
```javascript
// Contenido inválido
{
    "error": "Validation Error",
    "message": "Invalid input data",
    "details": [
        "Content must be between 1 and 5000 characters",
        "Invalid visibility level",
        "Invalid reaction type"
    ]
}

// Archivo inválido
{
    "error": "Validation Error", 
    "message": "Invalid file data",
    "details": ["Media file must be base64 string"]
}
```

### **Errores de Autorización (401/403)**
```javascript
// No autenticado
{
    "error": "Unauthorized",
    "message": "Authentication required"
}

// Sin permisos
{
    "error": "Forbidden",
    "message": "Insufficient permissions to access this post"
}
```

### **Errores de Recurso (404)**
```javascript
// Post no encontrado
{
    "error": "Not Found",
    "message": "Post not found"
}

// Comentario no encontrado
{
    "error": "Not Found",
    "message": "Comment not found"
}
```

### **Errores de Lógica de Negocio (400)**
```javascript
// Contenido requerido
{
    "error": "Bad Request",
    "message": "Either content or media file is required"
}

// Acción no permitida
{
    "error": "Bad Request",
    "message": "Cannot react to deleted post"
}
```

### **Errores de Conflicto (409)**
```javascript
// Reacción duplicada (si aplica)
{
    "error": "Conflict",
    "message": "Reaction already exists"
}
```

---

## 🧪 **Testing**

### **Test de Creación de Posts**
```javascript
describe('POST /api/v1/posts', () => {
    test('should create post with content only', async () => {
        const postData = {
            content: 'Test post content',
            visibility: 'public'
        };

        const response = await request(app)
            .post('/api/v1/posts')
            .set('Cookie', `accessToken=${accessToken}`)
            .send(postData)
            .expect(201);

        expect(response.body).toMatchObject({
            id: expect.any(String),
            content: 'Test post content',
            visibility: 'public',
            author: expect.objectContaining({
                id: userId,
                firstName: expect.any(String)
            })
        });
    });

    test('should create post with media only', async () => {
        const postData = {
            mediaFile: 'data:image/jpeg;base64,/9j/4AAQ...',
            visibility: 'public'
        };

        const response = await request(app)
            .post('/api/v1/posts')
            .set('Cookie', `accessToken=${accessToken}`)
            .send(postData)
            .expect(201);

        expect(response.body.mediaUrl).toBeDefined();
    });

    test('should fail without content or media', async () => {
        const response = await request(app)
            .post('/api/v1/posts')
            .set('Cookie', `accessToken=${accessToken}`)
            .send({ visibility: 'public' })
            .expect(422);

        expect(response.body.details).toContain(
            'Either content or media file is required'
        );
    });
});
```

### **Test de Feed Personalizado**
```javascript
describe('GET /api/v1/posts (Feed)', () => {
    test('should return personalized feed', async () => {
        // Crear posts con diferentes visibilidades
        await createTestPosts();

        const response = await request(app)
            .get('/api/v1/posts?page=1&limit=5')
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        expect(response.body).toMatchObject({
            data: expect.arrayContaining([
                expect.objectContaining({
                    type: expect.stringMatching(/^(post|share)$/),
                    id: expect.any(String),
                    author: expect.any(Object)
                })
            ]),
            pagination: expect.objectContaining({
                page: 1,
                limit: 5,
                hasMore: expect.any(Boolean)
            })
        });
    });

    test('should respect visibility permissions', async () => {
        // Crear post privado de otro usuario
        const privatePost = await createPrivatePost(otherUserId);

        const response = await request(app)
            .get('/api/v1/posts')
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        // No debe incluir el post privado
        const postIds = response.body.data.map(p => p.id);
        expect(postIds).not.toContain(privatePost.id);
    });
});
```

### **Test de Comentarios y Reacciones**
```javascript
describe('Comments and Reactions', () => {
    test('should create comment on accessible post', async () => {
        const commentData = {
            content: 'Test comment'
        };

        const response = await request(app)
            .post(`/api/v1/posts/${publicPostId}/comments`)
            .set('Cookie', `accessToken=${accessToken}`)
            .send(commentData)
            .expect(201);

        expect(response.body).toMatchObject({
            id: expect.any(String),
            content: 'Test comment',
            author: expect.any(Object)
        });
    });

    test('should toggle reaction on post', async () => {
        // Agregar reacción
        let response = await request(app)
            .put(`/api/v1/posts/${publicPostId}/reactions`)
            .set('Cookie', `accessToken=${accessToken}`)
            .send({ type: 'like' })
            .expect(200);

        expect(response.body.message).toBe('Reaction added');

        // Cambiar reacción
        response = await request(app)
            .put(`/api/v1/posts/${publicPostId}/reactions`)
            .set('Cookie', `accessToken=${accessToken}`)
            .send({ type: 'love' })
            .expect(200);

        expect(response.body.message).toBe('Reaction updated');

        // Quitar reacción
        response = await request(app)
            .put(`/api/v1/posts/${publicPostId}/reactions`)
            .set('Cookie', `accessToken=${accessToken}`)
            .send({ type: 'love' })
            .expect(200);

        expect(response.body.message).toBe('Reaction removed');
    });
});
```

### **Test de Permisos de Visibilidad**
```javascript
describe('Visibility Permissions', () => {
    test('should access public posts without authentication', async () => {
        const response = await request(app)
            .get('/api/v1/feed')
            .expect(200);

        expect(response.body.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    visibility: 'public'
                })
            ])
        );
    });

    test('should not access private posts of other users', async () => {
        const response = await request(app)
            .get(`/api/v1/posts/${privatePostId}`)
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(404);

        expect(response.body.message).toBe('Post not found');
    });

    test('should access connections posts when connected', async () => {
        // Crear conexión entre usuarios
        await createConnection(userId, otherUserId);

        const response = await request(app)
            .get(`/api/v1/posts/${connectionsPostId}`)
            .set('Cookie', `accessToken=${accessToken}`)
            .expect(200);

        expect(response.body.visibility).toBe('connections');
    });
});
```

---

## 📊 **Métricas y Monitoreo**

### **KPIs del Sistema de Posts**
- **Engagement Rate**: (Comentarios + Reacciones) / Posts totales
- **Content Distribution**: Posts con texto vs media vs mixtos
- **Visibility Usage**: Distribución de niveles de visibilidad
- **User Activity**: Posts por usuario por día/semana
- **Response Time**: Tiempo de carga del feed
- **Error Rate**: Porcentaje de requests fallidos

### **Queries de Análisis**
```sql
-- Posts más populares (por engagement)
SELECT 
    p.id,
    p.content,
    COUNT(DISTINCT c.id) as comment_count,
    COUNT(DISTINCT r.id) as reaction_count,
    (COUNT(DISTINCT c.id) + COUNT(DISTINCT r.id)) as engagement_score
FROM posts p
LEFT JOIN comments c ON p.id = c.post_id AND c.is_deleted = false
LEFT JOIN reactions r ON p.id = r.post_id AND r.is_deleted = false
WHERE p.is_deleted = false
GROUP BY p.id, p.content
ORDER BY engagement_score DESC
LIMIT 10;

-- Distribución de tipos de contenido
SELECT 
    CASE 
        WHEN content IS NOT NULL AND media_url IS NOT NULL THEN 'mixed'
        WHEN content IS NOT NULL THEN 'text'
        WHEN media_url IS NOT NULL THEN 'media'
    END as content_type,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM posts 
WHERE is_deleted = false
GROUP BY content_type;

-- Actividad por usuario
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    COUNT(p.id) as posts_count,
    COUNT(c.id) as comments_count,
    COUNT(r.id) as reactions_count
FROM users u
LEFT JOIN posts p ON u.id = p.user_id AND p.is_deleted = false
LEFT JOIN comments c ON u.id = c.user_id AND c.is_deleted = false  
LEFT JOIN reactions r ON u.id = r.user_id AND r.is_deleted = false
GROUP BY u.id, u.first_name, u.last_name
ORDER BY (COUNT(p.id) + COUNT(c.id) + COUNT(r.id)) DESC;
```

---

## 🚀 **Optimizaciones y Escalabilidad**

### **Optimizaciones de Base de Datos**
- **Índices compuestos** para queries frecuentes
- **Paginación eficiente** con cursors para feeds grandes
- **Soft deletes** para mantener integridad referencial
- **Particionamiento** por fecha para tablas grandes

### **Caching Strategy**
- **Feed cache** por usuario (Redis)
- **Post cache** para contenido popular
- **Reaction counts** cacheados
- **User data** cacheado para formatters

### **Escalabilidad Horizontal**
- **Read replicas** para queries de feed
- **Sharding** por usuario o fecha
- **CDN** para archivos media
- **Queue system** para notificaciones

---

Este documento proporciona una visión completa del sistema de posts de hive, desde la arquitectura hasta la implementación, testing y optimizaciones. El sistema está diseñado para ser escalable, mantenible y proporcionar una experiencia social rica y segura.