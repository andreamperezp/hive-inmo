const { createServer } = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const { Sequelize } = require('sequelize');

const routes = require('./routes');
const logger = require('./middlewares/logger');
const apiKeyMiddleware = require("./middlewares/apiKey");
const { onlineUsers } = require("./config");
const dbConfig = require('../database/config.js');

const app = express();
const port = process.env.PORT || 3002;

// Configuración de base de datos
const env = process.env.NODE_ENV || 'development';
const config = dbConfig[env];

// Inicializar modelos (usa la instancia de sequelize del models/index.js)
const db = require('../database/models');
const sequelize = db.sequelize;

// Orígenes permitidos: localhost + los que se agreguen en ALLOWED_ORIGINS
// (separados por coma), por ejemplo los dominios de la web y del panel.
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173',
    ...(process.env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
];

const corsOptions = {
    origin: function (origin, callback) {
        // Permitir requests sin origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        
        const msg = 'CORS policy does not allow access from this origin';
        return callback(new Error(msg), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
    exposedHeaders: ['Set-Cookie']
};

app.use(express.json({ limit: '300mb' }));
app.use(express.urlencoded({ limit: '300mb', extended: true }));
app.use(cors(corsOptions));
app.use(logger);

// Crear servidor HTTP compartido entre Express y Socket.io
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

app.use('/api/chat-notification/v1', apiKeyMiddleware, routes(io));

io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("notificationChannel", (user) => {
        socket.join(user.id);
        console.log(`User ${socket.id} joined room ${user.id}`);

        onlineUsers.set(user.id, socket.id);
        io.emit("userOnlineStatus", { userId: user.id, isOnline: true });

        // Guardar el userId en socket para usar en disconnect
        socket.data.userId = user.id;
    });

    socket.on("getOnlineUsers", () => {
        socket.emit("onlineUsersList", Array.from(onlineUsers.keys()));
    });

    socket.on("joinChat", (roomId) => {
        if (Array.isArray(roomId)) {
            roomId.forEach((id) => {
                socket.join(`chat-${id}`);
                console.log(`User ${socket.id} joined room chat-${id}`);
            });
        } else {
            socket.join(`chat-${roomId}`);
            console.log(`User ${socket.id} joined room chat-${roomId}`);
        }
    });

    socket.on("messagesRead", (data) => {
        io.to(`chat-${data.chatId}`).emit("messagesRead", data);
    });

    socket.on("leaveChat", (roomId) => {
        if (Array.isArray(roomId)) {
            roomId.forEach((id) => {
                socket.leave(`chat-${id}`);
                console.log(`User ${socket.id} leaved room chat-${id}`);
            });
        } else {
            socket.leave(`chat-${roomId}`);
            console.log(`User ${socket.id} leaved room chat-${roomId}`);
        }
    });

    socket.on("disconnect", () => {
        const userId = socket.data.userId;
        if (userId) {
            onlineUsers.delete(userId);
            io.emit("userOnlineStatus", { userId, isOnline: false });
        }
        console.log(`User disconnected: ${socket.id}`);

        // Eliminar al usuario del mapa
        for (const [userId, sId] of onlineUsers.entries()) {
            if (sId === socket.id) {
                onlineUsers.delete(userId);
                break;
            }
        }
    });
});

// Test database connection
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        return true;
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error.message);
        return false;
    }
};

// Colores ANSI
const cyan = "\x1b[36m";
const yellow = "\x1b[33m";
const green = "\x1b[32m";
const red = "\x1b[31m";
const reset = "\x1b[0m";

// Sincronización de base de datos según entorno
if (process.env.NODE_ENV !== 'test') {
    if (process.env.NODE_ENV === 'production') {
        sequelize.sync({
            force: false,
            logging: false
        }).then(() => {
            console.log(`${green}🔄 Models synchronized (force: false)${reset}`);
            httpServer.listen(port, async () => {
                const dbConnected = await testConnection();
                const dbStatus = dbConnected ? `${green}✅ Connected${reset}` : `${red}❌ Disconnected${reset}`;

                console.log(`
        ${green}✅ Chat & Notification Microservice Started${reset}
        -----------------------------------
        ${yellow}Port:${reset}     ${cyan}${port}${reset}
        ${yellow}Mode:${reset}     ${cyan}${process.env.NODE_ENV || 'development'}${reset}
        ${yellow}DB:${reset}       ${cyan}${config.database}${reset} ${dbStatus}
        ${yellow}Host:${reset}     ${cyan}${config.host}:${config.port}${reset}
        ${yellow}CORS:${reset}     ${cyan}${allowedOrigins.length} origins allowed${reset}
        ${yellow}Socket:${reset}   ${cyan}WebSocket + Polling enabled${reset}
        -----------------------------------
        `);
            });
        }).catch(error => {
            console.error(`${red}❌ Error synchronizing models:${reset}`, error.message);
        });
    } else if (process.env.NODE_ENV === 'development') {
        // force: false para no borrar las conversaciones cada vez que se reinicia el chat.
        sequelize.sync({
            force: false,
            logging: false
        }).then(() => {
            console.log(`${green}🔄 Models synchronized (force: false)${reset}`);
            httpServer.listen(port, async () => {
                const dbConnected = await testConnection();
                const dbStatus = dbConnected ? `${green}✅ Connected${reset}` : `${red}❌ Disconnected${reset}`;

                console.log(`
        ${green}✅ Chat & Notification Microservice Started${reset}
        -----------------------------------
        ${yellow}Port:${reset}     ${cyan}${port}${reset}
        ${yellow}Mode:${reset}     ${cyan}${process.env.NODE_ENV || 'development'}${reset}
        ${yellow}DB:${reset}       ${cyan}${config.database}${reset} ${dbStatus}
        ${yellow}Host:${reset}     ${cyan}${config.host}:${config.port}${reset}
        ${yellow}CORS:${reset}     ${cyan}${allowedOrigins.length} origins allowed${reset}
        ${yellow}Socket:${reset}   ${cyan}WebSocket + Polling enabled${reset}
        -----------------------------------
        `);
            });
        }).catch(error => {
            console.error(`${red}❌ Error synchronizing models:${reset}`, error.message);
        });
    }
} else if (process.env.NODE_ENV === 'test') {
    sequelize.sync({
        force: true,
        logging: console.log
    }).then(() => {
        console.log(`${green}🔄 Models synchronized (force: true)${reset}`);
        httpServer.listen(port, async () => {
            const dbConnected = await testConnection();
            const dbStatus = dbConnected ? `${green}✅ Connected${reset}` : `${red}❌ Disconnected${reset}`;

            console.log(`
        ${green}✅ Chat & Notification Microservice Started${reset}
        -----------------------------------
        ${yellow}Port:${reset}     ${cyan}${port}${reset}
        ${yellow}Mode:${reset}     ${cyan}test${reset}
        ${yellow}DB:${reset}       ${cyan}${config.database}${reset} ${dbStatus}
        ${yellow}Host:${reset}     ${cyan}${config.host}:${config.port}${reset}
        ${yellow}CORS:${reset}     ${cyan}${allowedOrigins.length} origins allowed${reset}
        ${yellow}Socket:${reset}   ${cyan}WebSocket + Polling enabled${reset}
        -----------------------------------
        `);
        });
    }).catch(error => {
        console.error(`${red}❌ Error synchronizing models:${reset}`, error.message);
    });
}