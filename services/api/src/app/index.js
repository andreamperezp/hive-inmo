import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import routes from './routes/index.js';
import logger from './middlewares/logger.js';


import { sequelize, testConnection } from '../database/connection.js';
import databaseManager from "../database/manager.js";
import corsOptions from './config/cors.js';
import { globalErrorHandler } from './utils/errorHandler.js';
import { startCronJobs } from './jobs/subscriptionCron.js';
import { PAYMENTS_ENABLED } from './config/features.js';
import ensureSchema from '../database/ensureSchema.js';
import { LOCAL_UPLOADS_DIR } from './middlewares/uploadToS3.js';

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json({ limit: '300mb' }));
app.use(express.urlencoded({ limit: '300mb', extended: true }));
app.use(cors(corsOptions));
app.use(cookieParser()); // Add cookie-parser middleware
app.use(logger);

const httpServer = createServer(app);

// API routes with dynamic version
const apiVersion = process.env.VERSION || '1';
if (process.env.STORAGE_DRIVER === 'local') {
    // Archivos subidos en modo local (ver middlewares/uploadToS3.js)
    app.use(`/api/v${apiVersion}/uploads`, express.static(LOCAL_UPLOADS_DIR, { fallthrough: false }));
}
app.use(`/api/v${apiVersion}`, routes);

// Global error handler (must be last)
app.use(globalErrorHandler);

// Export app for testing
export default app;

if (process.env.NODE_ENV !== 'test') {
    try {
        await ensureSchema(databaseManager.sequelize);
    } catch (error) {
        console.error('❌ Error actualizando columnas:', error.message);
    }
    if (process.env.NODE_ENV === 'production') {
        await databaseManager.sequelize
            .sync({
                force: false, // false en development y production
                logging: false
            })
            .then(() => {
                console.log(`🔄 Models synchronized (force: false)`);
                httpServer.listen(port, async () => {
                    console.log(`🚀 Server running on port ${port}`);
                    await testConnection();
                    if (PAYMENTS_ENABLED) startCronJobs();
                });
            })
            .catch(error => {
                console.error("❌ Error synchronizing models:", error.message);
            });
    } else if (process.env.NODE_ENV === 'development') {
        await databaseManager.sequelize
            .sync({
                force: false, // false en development y production
                logging: true // true en development
            })
            .then(() => {
                console.log(`🔄 Models synchronized (force: false)`);
                console.log(`🔧 Logging enabled (development)`);
                httpServer.listen(port, async () => {
                    console.log(`🚀 Server running on port ${port}`);
                    await testConnection();
                    if (PAYMENTS_ENABLED) startCronJobs();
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
        .then(() => {
            console.log(`🔄 Models synchronized (force: true)`);
            httpServer.listen(port, async () => {
                console.log(`🚀 Server running on port ${port}`);
                await testConnection();
            });
        })
        .catch(error => {
            console.error("❌ Error synchronizing models:", error.message);
        });
}