# APIA Social - Debug del Microservicio

## 🔍 Debugging WebSocket

### **Verificar Conexiones**
```javascript
// Obtener conexiones activas
io.engine.clientsCount // Número total de conexiones
io.sockets.sockets.size // Conexiones de Socket.IO

// Listar usuarios conectados
const connectedUsers = [];
for (const [socketId, socket] of io.sockets.sockets) {
    if (socket.userId) {
        connectedUsers.push({
            socketId,
            userId: socket.userId,
            rooms: Array.from(socket.rooms)
        });
    }
}
console.log('Connected users:', connectedUsers);
```

### **Debug de Eventos**
```javascript
// Middleware de debug para sockets
io.use((socket, next) => {
    socket.onAny((event, ...args) => {
        console.log(`Socket ${socket.id} emitted: ${event}`, args);
    });
    next();
});

// Debug de salas
socket.on('join_chat', ({ chatId }) => {
    console.log(`User ${socket.userId} joining chat ${chatId}`);
    console.log('Current rooms:', Array.from(socket.rooms));
});
```

## 🗄️ Debugging Base de Datos

### **Query Logging**
```javascript
// Habilitar logging de queries
const sequelize = new Sequelize(config, {
    logging: (sql, timing) => {
        console.log(`[${timing}ms] ${sql}`);
    }
});

// Queries lentas
const sequelize = new Sequelize(config, {
    logging: (sql, timing) => {
        if (timing > 1000) { // Queries > 1 segundo
            console.warn(`SLOW QUERY [${timing}ms]: ${sql}`);
        }
    }
});
```

### **Verificar Conexiones DB**
```javascript
// Health check de base de datos
const checkDatabaseHealth = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connection OK');
        
        const [results] = await sequelize.query('SELECT NOW()');
        console.log('Database time:', results[0].now);
        
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        return false;
    }
};
```

## 📊 Monitoring de Performance

### **Memory Usage**
```javascript
const getMemoryUsage = () => {
    const usage = process.memoryUsage();
    return {
        rss: Math.round(usage.rss / 1024 / 1024) + ' MB',
        heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + ' MB',
        heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + ' MB',
        external: Math.round(usage.external / 1024 / 1024) + ' MB'
    };
};

// Log cada 30 segundos
setInterval(() => {
    console.log('Memory usage:', getMemoryUsage());
}, 30000);
```

### **Request Metrics**
```javascript
let requestCount = 0;
let errorCount = 0;

app.use((req, res, next) => {
    requestCount++;
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        if (res.statusCode >= 400) {
            errorCount++;
        }
        
        if (duration > 1000) {
            console.warn(`Slow request: ${req.method} ${req.url} - ${duration}ms`);
        }
    });
    
    next();
});
```

## 🚨 Error Handling

### **Global Error Handler**
```javascript
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    
    // Cerrar servidor HTTP
    server.close(() => {
        console.log('HTTP server closed');
    });
    
    // Cerrar conexión DB
    await sequelize.close();
    console.log('Database connection closed');
    
    process.exit(0);
});
```

## 🔧 Debugging Tools

### **Debug Endpoints**
```javascript
// GET /debug/status
app.get('/debug/status', (req, res) => {
    res.json({
        uptime: process.uptime(),
        memory: getMemoryUsage(),
        connections: {
            websocket: io.engine.clientsCount,
            database: sequelize.connectionManager.pool.size
        },
        requests: {
            total: requestCount,
            errors: errorCount,
            errorRate: (errorCount / requestCount * 100).toFixed(2) + '%'
        }
    });
});

// GET /debug/sockets
app.get('/debug/sockets', (req, res) => {
    const sockets = [];
    for (const [id, socket] of io.sockets.sockets) {
        sockets.push({
            id,
            userId: socket.userId,
            rooms: Array.from(socket.rooms),
            connected: socket.connected
        });
    }
    res.json(sockets);
});
```

### **Environment Variables Check**
```javascript
const requiredEnvVars = [
    'PORT',
    'DB_HOST',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'JWT_SECRET',
    'BACKEND_URL'
];

const checkEnvironment = () => {
    const missing = requiredEnvVars.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
        console.error('❌ Missing environment variables:', missing);
        process.exit(1);
    }
    
    console.log('✅ All required environment variables are set');
};
```

## 📝 Logging Best Practices

### **Structured Logging**
```javascript
const log = {
    info: (message, data = {}) => {
        console.log(JSON.stringify({
            level: 'info',
            message,
            timestamp: new Date().toISOString(),
            ...data
        }));
    },
    
    error: (message, error = null, data = {}) => {
        console.error(JSON.stringify({
            level: 'error',
            message,
            error: error?.message,
            stack: error?.stack,
            timestamp: new Date().toISOString(),
            ...data
        }));
    },
    
    warn: (message, data = {}) => {
        console.warn(JSON.stringify({
            level: 'warn',
            message,
            timestamp: new Date().toISOString(),
            ...data
        }));
    }
};
```

## 🔍 Common Issues

### **WebSocket Connection Issues**
```javascript
// Debug conexión fallida
socket.on('connect_error', (error) => {
    console.error('Connection failed:', error.message);
    
    if (error.message === 'Authentication error') {
        // Token inválido o expirado
        console.log('Redirecting to login...');
    }
});

// Debug desconexiones frecuentes
socket.on('disconnect', (reason) => {
    console.log('Disconnected:', reason);
    
    if (reason === 'io server disconnect') {
        // Servidor desconectó al cliente
        console.log('Server disconnected client');
    } else if (reason === 'io client disconnect') {
        // Cliente desconectó
        console.log('Client disconnected');
    }
});
```

### **Database Connection Issues**
```javascript
// Retry connection
const connectWithRetry = async (retries = 5) => {
    for (let i = 0; i < retries; i++) {
        try {
            await sequelize.authenticate();
            console.log('✅ Database connected');
            return;
        } catch (error) {
            console.error(`❌ Database connection attempt ${i + 1} failed:`, error.message);
            
            if (i === retries - 1) {
                throw error;
            }
            
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
};
```

Esta configuración de debugging ayuda a identificar y resolver problemas rápidamente en el microservicio.