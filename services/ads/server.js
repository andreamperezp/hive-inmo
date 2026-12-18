import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

// Configuración
dotenv.config();

// Importar configuraciones
import { corsOptions, socketCorsOptions } from './src/app/config/cors.js';
import { globalErrorHandler } from './src/app/middlewares/errorHandler.js';
import logger from './src/app/middlewares/logger.js';
import databaseManager from './src/database/manager.js';
import { testConnection } from './src/database/connection.js';
import cleanupExpiredJob from './src/app/cron/cleanupExpired.js';
import generateDailySlotsJob from './src/app/cron/generateDailySlots.js';
import { connectedClients, activeAdRooms } from './src/app/config/socket.js';
import { initAWSValidation } from './src/app/middlewares/awsValidator.js';
import adBroadcastService from './src/app/services/adBroadcastService.js';

const app = express();
const httpServer = createServer(app);
const port = process.env.PORT || 3003;

// Configurar Socket.IO con configuración unificada
const io = new Server(httpServer, {
    cors: socketCorsOptions,
    transports: ['websocket', 'polling']
});

// Middlewares globales
app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logger middleware
app.use(logger);

// Rutas
import routes from './src/app/routes/index.js';
const apiVersion = process.env.API_VERSION || '1';

// Configurar rutas de la API (pasar io a las rutas)
app.use(`/api/v${apiVersion}`, routes(io));

// Health check (sin API key)
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        service: 'apia-ads-microservice',
        version: apiVersion,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        models: Object.keys(databaseManager.models),
        websocket: {
            connected: connectedClients.size,
            activeRooms: activeAdRooms.size
        }
    });
});

io.on('connection', (socket) => {
    if (process.env.NODE_ENV === 'development') {
        console.log(`🔌 Client connected: ${socket.id}`);
    }

    // Unirse al canal de actualizaciones de anuncios
    socket.on('joinAdChannel', (userId) => {
        try {
            // Validar userId
            if (!userId || typeof userId !== 'string' || userId.trim() === '') {
                socket.emit('error', { type: 'VALIDATION_ERROR', message: 'Invalid userId' });
                return;
            }
            
            socket.join(`user-${userId}`);
            connectedClients.set(userId, socket.id);
            socket.data.userId = userId;
            
            socket.emit('joinedAdChannel', { userId, success: true });
            
            if (process.env.NODE_ENV === 'development') {
                console.log(`👤 User ${userId} joined ad channel`);
            }
        } catch (error) {
            console.error(`❌ Error joining ad channel:`, error);
            socket.emit('error', { type: 'JOIN_ERROR', message: 'Failed to join ad channel' });
        }
    });

    // Suscribirse a posición específica para recibir anuncios
    socket.on('subscribeToPosition', (position) => {
        try {
            // Validar position
            const positionNum = parseInt(position);
            if (!positionNum || positionNum < 1 || positionNum > 10) {
                socket.emit('error', { type: 'VALIDATION_ERROR', message: 'Invalid position' });
                return;
            }
            
            socket.join(`position-${position}`);
            
            if (!activeAdRooms.has(`position-${position}`)) {
                activeAdRooms.set(`position-${position}`, new Set());
            }
            activeAdRooms.get(`position-${position}`).add(socket.id);
            
            socket.emit('subscribedToPosition', { position, success: true });
            
            if (process.env.NODE_ENV === 'development') {
                console.log(`📺 Socket ${socket.id} subscribed to position ${position}`);
            }
        } catch (error) {
            console.error(`❌ Error subscribing to position:`, error);
            socket.emit('error', { type: 'SUBSCRIBE_ERROR', message: 'Failed to subscribe to position' });
        }
    });

    // Desuscribirse de posición específica
    socket.on('unsubscribeFromPosition', (position) => {
        try {
            socket.leave(`position-${position}`);
            
            if (activeAdRooms.has(`position-${position}`)) {
                activeAdRooms.get(`position-${position}`).delete(socket.id);
                if (activeAdRooms.get(`position-${position}`).size === 0) {
                    activeAdRooms.delete(`position-${position}`);
                }
            }
            
            socket.emit('unsubscribedFromPosition', { position, success: true });
            
            if (process.env.NODE_ENV === 'development') {
                console.log(`📺 Socket ${socket.id} unsubscribed from position ${position}`);
            }
        } catch (error) {
            console.error(`❌ Error unsubscribing from position:`, error);
            socket.emit('error', { type: 'UNSUBSCRIBE_ERROR', message: 'Failed to unsubscribe from position' });
        }
    });

    // Desconexión
    socket.on('disconnect', () => {
        try {
            const userId = socket.data.userId;
            if (userId) {
                connectedClients.delete(userId);
            }
            
            // Limpiar de todas las salas de posiciones
            for (const [roomId, sockets] of activeAdRooms.entries()) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    activeAdRooms.delete(roomId);
                }
            }
            
            if (process.env.NODE_ENV === 'development') {
                console.log(`🔌 Client disconnected: ${socket.id}`);
            }
        } catch (error) {
            console.error(`❌ Error during disconnect cleanup:`, error);
            // No emitir error porque el socket ya está desconectado
        }
    });
});

// Error handler global
app.use(globalErrorHandler);

// Exportar io para uso en servicios
export { io };

// Validar configuración AWS antes de inicializar
initAWSValidation();

// Inicializar servidor con configuración por entorno
if (process.env.NODE_ENV !== 'test') {
    if (process.env.NODE_ENV === 'production') {
        await databaseManager.sequelize
            .sync({
                force: false, // false en production
                logging: false
            })
            .then(async () => {
                console.log(`🔄 Models synchronized (force: false)`);
                await databaseManager.initializePositions();
                await databaseManager.initializeApiaAd();
                await databaseManager.generateInitialSlots();
                cleanupExpiredJob.start();
                generateDailySlotsJob.start();
                adBroadcastService.startAutoBroadcast();
                
                httpServer.listen(port, async () => {
                    console.log(`🚀 Server running on port ${port}`);
                    await testConnection();
                });
            })
            .catch(error => {
                console.error("❌ Error synchronizing models:", error.message);
            });
    } else if (process.env.NODE_ENV === 'development') {
        await databaseManager.sequelize
            .sync({
                force: false,
                logging: false
            })
            .then(async () => {
                console.log(`🔄 Models synchronized (force: false)`);
                console.log(`🔧 Logging enabled (development)`);
                await databaseManager.initializePositions();
                await databaseManager.initializeApiaAd();
                await databaseManager.generateInitialSlots();
                cleanupExpiredJob.start();
                generateDailySlotsJob.start();
                adBroadcastService.startAutoBroadcast();
                
                httpServer.listen(port, async () => {
                    console.log(`🚀 Server running on port ${port}`);
                    await testConnection();
                });
            })
            .catch(error => {
                console.error("❌ Error synchronizing models:", error.message);
            });
    }
} else if (process.env.NODE_ENV === 'test') {
    await databaseManager.sequelize
        .sync({
            force: true, // true en test
            logging: true
        })
        .then(async () => {
            console.log(`🔄 Models synchronized (force: true) - Tablas recreadas`);
            console.log(`🔧 Logging enabled (test mode)`);
            await databaseManager.initializePositions();
            await databaseManager.initializeApiaAd();
            await databaseManager.generateInitialSlots();
            cleanupExpiredJob.start();
            generateDailySlotsJob.start();
            adBroadcastService.startAutoBroadcast();
            
            httpServer.listen(port, async () => {
                console.log(`🚀 Server running on port ${port} (TEST MODE)`);
                await testConnection();
            });
        })
        .catch(error => {
            console.error("❌ Error synchronizing models:", error.message);
        });
}