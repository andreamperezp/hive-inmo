# APIA Social - Base de Datos del Microservicio

## 🗄️ Esquema de Base de Datos

### **Tablas Principales**
- `chats` - Información de chats (privados y grupales)
- `messages` - Mensajes de los chats
- `notifications` - Notificaciones del sistema
- `notification_preferences` - Preferencias de notificación por usuario

## 📊 Modelo de Datos Detallado

### **Tabla: chats**
```sql
CREATE TABLE chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(20) NOT NULL CHECK (type IN ('private', 'group')),
    name VARCHAR(100),
    participants UUID[] NOT NULL,
    created_by UUID NOT NULL,
    last_message TEXT,
    last_message_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_chats_participants ON chats USING GIN (participants);
CREATE INDEX idx_chats_type ON chats (type);
CREATE INDEX idx_chats_last_message_at ON chats (last_message_at DESC);
CREATE INDEX idx_chats_created_by ON chats (created_by);
```

### **Tabla: messages**
```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(20) DEFAULT 'text' CHECK (type IN ('text', 'image', 'file')),
    media_url TEXT,
    read_by UUID[] DEFAULT '{}',
    is_edited BOOLEAN DEFAULT false,
    edited_at TIMESTAMP,
    is_deleted BOOLEAN DEFAULT false,
    deleted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_messages_chat_id ON messages (chat_id);
CREATE INDEX idx_messages_sender_id ON messages (sender_id);
CREATE INDEX idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX idx_messages_read_by ON messages USING GIN (read_by);
CREATE INDEX idx_messages_is_deleted ON messages (is_deleted);
```

### **Tabla: notifications**
```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'new_post', 'new_comment', 'new_reaction', 'new_share',
        'contact_request', 'contact_accepted', 'contact_rejected',
        'community_invite', 'community_request', 'community_accepted',
        'community_new_member', 'community_new_post',
        'new_message', 'message_mention',
        'system_update', 'security_alert', 'maintenance'
    )),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    channels TEXT[] DEFAULT '{"websocket"}',
    sent_channels TEXT[] DEFAULT '{}',
    scheduled_for TIMESTAMP,
    expires_at TIMESTAMP,
    group_key VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_notifications_user_id ON notifications (user_id);
CREATE INDEX idx_notifications_user_id_is_read ON notifications (user_id, is_read);
CREATE INDEX idx_notifications_type ON notifications (type);
CREATE INDEX idx_notifications_created_at ON notifications (created_at DESC);
CREATE INDEX idx_notifications_group_key ON notifications (group_key);
CREATE INDEX idx_notifications_scheduled_for ON notifications (scheduled_for);
CREATE INDEX idx_notifications_priority ON notifications (priority);
```

### **Tabla: notification_preferences**
```sql
CREATE TABLE notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    preferences JSONB NOT NULL DEFAULT '{
        "new_post": {"websocket": true, "email": false, "push": true},
        "new_comment": {"websocket": true, "email": true, "push": true},
        "new_reaction": {"websocket": true, "email": false, "push": false},
        "new_share": {"websocket": true, "email": true, "push": true},
        "contact_request": {"websocket": true, "email": true, "push": true},
        "contact_accepted": {"websocket": true, "email": true, "push": true},
        "community_invite": {"websocket": true, "email": true, "push": true},
        "community_new_post": {"websocket": true, "email": false, "push": false},
        "new_message": {"websocket": true, "email": false, "push": true},
        "message_mention": {"websocket": true, "email": true, "push": true},
        "system_update": {"websocket": true, "email": true, "push": false},
        "security_alert": {"websocket": true, "email": true, "push": true}
    }',
    email_frequency VARCHAR(20) DEFAULT 'immediate' CHECK (email_frequency IN ('immediate', 'hourly', 'daily', 'weekly', 'never')),
    quiet_hours JSONB DEFAULT '{
        "enabled": false,
        "start": "22:00",
        "end": "08:00",
        "timezone": "America/Argentina/Buenos_Aires"
    }',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_notification_preferences_user_id ON notification_preferences (user_id);
CREATE INDEX idx_notification_preferences_is_active ON notification_preferences (is_active);
```

## 🔄 Migraciones

### **Migration: Create Chats Table**
```javascript
// migrations/20250115100001-create-chats.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('chats', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true
            },
            type: {
                type: Sequelize.ENUM('private', 'group'),
                allowNull: false,
                defaultValue: 'private'
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            participants: {
                type: Sequelize.ARRAY(Sequelize.UUID),
                allowNull: false
            },
            created_by: {
                type: Sequelize.UUID,
                allowNull: false
            },
            last_message: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            last_message_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true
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

        // Agregar índices
        await queryInterface.addIndex('chats', ['participants'], {
            using: 'GIN'
        });
        await queryInterface.addIndex('chats', ['type']);
        await queryInterface.addIndex('chats', ['last_message_at']);
        await queryInterface.addIndex('chats', ['created_by']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('chats');
    }
};
```

### **Migration: Create Messages Table**
```javascript
// migrations/20250115100002-create-messages.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('messages', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true
            },
            chat_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'chats',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            sender_id: {
                type: Sequelize.UUID,
                allowNull: false
            },
            content: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            type: {
                type: Sequelize.ENUM('text', 'image', 'file'),
                defaultValue: 'text'
            },
            media_url: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            read_by: {
                type: Sequelize.ARRAY(Sequelize.UUID),
                defaultValue: []
            },
            is_edited: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            edited_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            is_deleted: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true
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

        // Agregar índices
        await queryInterface.addIndex('messages', ['chat_id']);
        await queryInterface.addIndex('messages', ['sender_id']);
        await queryInterface.addIndex('messages', ['created_at']);
        await queryInterface.addIndex('messages', ['read_by'], {
            using: 'GIN'
        });
        await queryInterface.addIndex('messages', ['is_deleted']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('messages');
    }
};
```

### **Migration: Create Notifications Table**
```javascript
// migrations/20250115100003-create-notifications.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('notifications', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false
            },
            type: {
                type: Sequelize.ENUM(
                    'new_post', 'new_comment', 'new_reaction', 'new_share',
                    'contact_request', 'contact_accepted', 'contact_rejected',
                    'community_invite', 'community_request', 'community_accepted',
                    'community_new_member', 'community_new_post',
                    'new_message', 'message_mention',
                    'system_update', 'security_alert', 'maintenance'
                ),
                allowNull: false
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            message: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            data: {
                type: Sequelize.JSONB,
                allowNull: true
            },
            is_read: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            read_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            priority: {
                type: Sequelize.ENUM('low', 'normal', 'high', 'urgent'),
                defaultValue: 'normal'
            },
            channels: {
                type: Sequelize.ARRAY(Sequelize.ENUM('websocket', 'email', 'push')),
                defaultValue: ['websocket']
            },
            sent_channels: {
                type: Sequelize.ARRAY(Sequelize.ENUM('websocket', 'email', 'push')),
                defaultValue: []
            },
            scheduled_for: {
                type: Sequelize.DATE,
                allowNull: true
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            group_key: {
                type: Sequelize.STRING(255),
                allowNull: true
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

        // Agregar índices
        await queryInterface.addIndex('notifications', ['user_id']);
        await queryInterface.addIndex('notifications', ['user_id', 'is_read']);
        await queryInterface.addIndex('notifications', ['type']);
        await queryInterface.addIndex('notifications', ['created_at']);
        await queryInterface.addIndex('notifications', ['group_key']);
        await queryInterface.addIndex('notifications', ['scheduled_for']);
        await queryInterface.addIndex('notifications', ['priority']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('notifications');
    }
};
```

## 🌱 Seeders

### **Seeder: Demo Chats**
```javascript
// seeders/20250115100001-demo-chats.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        const chats = [
            {
                id: '550e8400-e29b-41d4-a716-446655440001',
                type: 'private',
                name: null,
                participants: [
                    '550e8400-e29b-41d4-a716-446655440001', // Juan Pérez
                    '550e8400-e29b-41d4-a716-446655440002'  // María García
                ],
                created_by: '550e8400-e29b-41d4-a716-446655440001',
                last_message: 'Hola María, ¿cómo estás?',
                last_message_at: new Date('2025-01-15T10:30:00Z'),
                is_active: true,
                created_at: new Date('2025-01-10T08:00:00Z'),
                updated_at: new Date('2025-01-15T10:30:00Z')
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440002',
                type: 'group',
                name: 'Equipo de Desarrollo',
                participants: [
                    '550e8400-e29b-41d4-a716-446655440001', // Juan Pérez
                    '550e8400-e29b-41d4-a716-446655440002', // María García
                    '550e8400-e29b-41d4-a716-446655440003'  // Carlos López
                ],
                created_by: '550e8400-e29b-41d4-a716-446655440001',
                last_message: 'Reunión mañana a las 10:00',
                last_message_at: new Date('2025-01-15T16:45:00Z'),
                is_active: true,
                created_at: new Date('2025-01-05T14:20:00Z'),
                updated_at: new Date('2025-01-15T16:45:00Z')
            }
        ];

        await queryInterface.bulkInsert('chats', chats);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('chats', {
            id: [
                '550e8400-e29b-41d4-a716-446655440001',
                '550e8400-e29b-41d4-a716-446655440002'
            ]
        });
    }
};
```

### **Seeder: Demo Messages**
```javascript
// seeders/20250115100002-demo-messages.cjs
module.exports = {
    async up(queryInterface, Sequelize) {
        const messages = [
            {
                id: '660e8400-e29b-41d4-a716-446655440001',
                chat_id: '550e8400-e29b-41d4-a716-446655440001',
                sender_id: '550e8400-e29b-41d4-a716-446655440001',
                content: 'Hola María, ¿cómo estás?',
                type: 'text',
                media_url: null,
                read_by: ['550e8400-e29b-41d4-a716-446655440001'],
                is_edited: false,
                edited_at: null,
                is_deleted: false,
                deleted_at: null,
                created_at: new Date('2025-01-15T10:30:00Z'),
                updated_at: new Date('2025-01-15T10:30:00Z')
            },
            {
                id: '660e8400-e29b-41d4-a716-446655440002',
                chat_id: '550e8400-e29b-41d4-a716-446655440001',
                sender_id: '550e8400-e29b-41d4-a716-446655440002',
                content: '¡Hola Juan! Todo bien, trabajando en el nuevo proyecto.',
                type: 'text',
                media_url: null,
                read_by: ['550e8400-e29b-41d4-a716-446655440002'],
                is_edited: false,
                edited_at: null,
                is_deleted: false,
                deleted_at: null,
                created_at: new Date('2025-01-15T10:32:00Z'),
                updated_at: new Date('2025-01-15T10:32:00Z')
            }
        ];

        await queryInterface.bulkInsert('messages', messages);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('messages', {
            id: [
                '660e8400-e29b-41d4-a716-446655440001',
                '660e8400-e29b-41d4-a716-446655440002'
            ]
        });
    }
};
```

## 🔍 Queries Optimizadas

### **Obtener Chats con Último Mensaje**
```sql
SELECT 
    c.id,
    c.type,
    c.name,
    c.participants,
    c.last_message,
    c.last_message_at,
    c.created_at,
    COUNT(m.id) FILTER (WHERE m.sender_id != $1 AND NOT ($1 = ANY(m.read_by))) AS unread_count
FROM chats c
LEFT JOIN messages m ON c.id = m.chat_id AND m.is_deleted = false
WHERE $1 = ANY(c.participants) AND c.is_active = true
GROUP BY c.id, c.type, c.name, c.participants, c.last_message, c.last_message_at, c.created_at
ORDER BY c.last_message_at DESC NULLS LAST
LIMIT $2 OFFSET $3;
```

### **Obtener Mensajes de Chat con Paginación**
```sql
SELECT 
    m.id,
    m.chat_id,
    m.sender_id,
    m.content,
    m.type,
    m.media_url,
    m.read_by,
    m.is_edited,
    m.edited_at,
    m.created_at
FROM messages m
WHERE m.chat_id = $1 AND m.is_deleted = false
ORDER BY m.created_at DESC
LIMIT $2 OFFSET $3;
```

### **Obtener Notificaciones No Leídas**
```sql
SELECT 
    n.id,
    n.type,
    n.title,
    n.message,
    n.data,
    n.priority,
    n.created_at
FROM notifications n
WHERE n.user_id = $1 AND n.is_read = false
    AND (n.expires_at IS NULL OR n.expires_at > NOW())
ORDER BY n.priority DESC, n.created_at DESC
LIMIT $2 OFFSET $3;
```

### **Contar Notificaciones por Tipo**
```sql
SELECT 
    n.type,
    COUNT(*) as count
FROM notifications n
WHERE n.user_id = $1 AND n.is_read = false
    AND (n.expires_at IS NULL OR n.expires_at > NOW())
GROUP BY n.type;
```

## 🔧 Configuración de Base de Datos

### **Connection Configuration**
```javascript
// database/config/config.js
export default {
    development: {
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'apia_microservice_dev',
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: console.log,
        pool: {
            max: 10,
            min: 2,
            acquire: 30000,
            idle: 10000
        }
    },
    test: {
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'apia_microservice_test',
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: false,
        pool: {
            max: 5,
            min: 1,
            acquire: 30000,
            idle: 10000
        }
    },
    production: {
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        host: process.env.DB_HOST,
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: false,
        pool: {
            max: 20,
            min: 5,
            acquire: 30000,
            idle: 10000
        },
        dialectOptions: {
            ssl: process.env.DB_SSL === 'true' ? {
                require: true,
                rejectUnauthorized: false
            } : false
        }
    }
};
```

## 📊 Mantenimiento y Optimización

### **Limpieza de Datos Antiguos**
```sql
-- Eliminar notificaciones expiradas
DELETE FROM notifications 
WHERE expires_at IS NOT NULL AND expires_at < NOW();

-- Eliminar mensajes eliminados más antiguos de 30 días
DELETE FROM messages 
WHERE is_deleted = true AND deleted_at < NOW() - INTERVAL '30 days';

-- Limpiar notificaciones leídas más antiguas de 90 días
DELETE FROM notifications 
WHERE is_read = true AND read_at < NOW() - INTERVAL '90 days';
```

### **Análisis de Performance**
```sql
-- Analizar uso de índices
EXPLAIN ANALYZE SELECT * FROM notifications 
WHERE user_id = 'uuid' AND is_read = false 
ORDER BY created_at DESC LIMIT 20;

-- Estadísticas de tablas
SELECT 
    schemaname,
    tablename,
    n_tup_ins as inserts,
    n_tup_upd as updates,
    n_tup_del as deletes,
    n_live_tup as live_rows,
    n_dead_tup as dead_rows
FROM pg_stat_user_tables 
WHERE schemaname = 'public';
```

Esta configuración de base de datos garantiza performance óptima y escalabilidad para el microservicio de Chat y Notificaciones de APIA Social.