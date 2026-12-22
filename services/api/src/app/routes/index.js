import { Router } from 'express';
import authRoutes from './authRoutes.js';
import debugRoutes from './debugRoutes.js';
import postRoutes from './postRoutes.js';
import userRoutes from './userRoutes.js';
import feedRoutes from './feedRoutes.js';
import commentRoutes from './commentRoutes.js';
import replyRoutes from './replyRoutes.js';
import profileRoutes from './profileRoutes.js';
import communityRoutes from './communityRoutes.js';
import contactRoutes from './contactRoutes.js';
import shareRoutes from './shareRoutes.js';
import reactionRoutes from './reactionRoutes.js';
import adminRoutes from './adminRoutes.js';
import { publicAdRoutes, adminAdRoutes } from './adRoutes.js';
import adminCommunityRoutes from './adminCommunityRoutes.js';
import consultancyRoutes from './consultancyRoutes.js';
import searchRoutes from './searchRoutes.js';
import urlPreviewRoutes from './urlPreviewRoutes.js';
import subscriptionRoutes from './subscriptionRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import metricsRoutes from './metricsRoutes.js';
import planRoutes from './planRoutes.js';
import chatRoutes from './chatRoutes.js';
import subscriptionSyncRoutes from './subscriptionSyncRoutes.js';

import webhookRoutes from './webhookRoutes.js';
import { PAYMENTS_ENABLED } from '../config/features.js';

const router = Router();

// Auth routes
router.use('/auth', authRoutes);

// Post routes
router.use('/posts', postRoutes);

// User routes
router.use('/users', userRoutes);

// Profile routes
router.use('/profile', profileRoutes);

// Feed routes
router.use('/feed', feedRoutes);

// Comment routes
router.use('/', commentRoutes);

// Reply routes
router.use('/', replyRoutes);

// Community routes
router.use('/communities', communityRoutes);

// Contact routes
router.use('/contacts', contactRoutes);

// Share routes
router.use('/', shareRoutes);

// Reaction routes
router.use('/', reactionRoutes);

// Anuncios (etapa 3)
router.use('/ads', publicAdRoutes);
router.use('/admin/ads', adminAdRoutes);

// Admin routes
router.use('/admin', adminRoutes);

// Community Admin routes
router.use('/communities/admin', adminCommunityRoutes);

// Consultancy routes
router.use('/consultancy', consultancyRoutes);

// Search routes
router.use('/search', searchRoutes);

// URL Preview routes
router.use('/url-preview', urlPreviewRoutes);

// Subscription routes
if (PAYMENTS_ENABLED) router.use('/', subscriptionRoutes);

// Subscription sync routes (admin)
if (PAYMENTS_ENABLED) router.use('/subscriptions', subscriptionSyncRoutes);

// Payment routes
if (PAYMENTS_ENABLED) router.use('/', paymentRoutes);

// Metrics routes
router.use('/metrics', metricsRoutes);

// Plan routes
router.use('/plan', planRoutes);

// Chat routes (for microservice integration)
router.use('/chat', chatRoutes);



// Webhook routes
if (PAYMENTS_ENABLED) router.use('/webhooks', webhookRoutes);

// Debug routes
router.use('/debug', debugRoutes);

// Health check
router.get('/health', async (req, res) => {
    const healthCheck = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        version: process.env.VERSION || '1',
        services: {}
    };

    // Check Database
    try {
        const { sequelize } = await import('../../database/connection.js');
        await sequelize.authenticate();
        healthCheck.services.database = { status: 'connected', responseTime: Date.now() };
        const startDb = Date.now();
        await sequelize.authenticate();
        healthCheck.services.database = { 
            status: 'connected', 
            responseTime: `${Date.now() - startDb}ms` 
        };
    } catch (error) {
        healthCheck.services.database = { 
            status: 'disconnected', 
            error: error.message 
        };
        healthCheck.status = 'unhealthy'; // BD es crítica
    }

    // Database statistics
    if (healthCheck.services.database?.status === 'connected') {
        try {
            const { sequelize } = await import('../../database/connection.js');
            const [stats] = await sequelize.query(`
                SELECT 
                    (SELECT COUNT(*) FROM users WHERE is_deleted = false) as total_users,
                    (SELECT COUNT(*) FROM posts WHERE is_deleted = false) as total_posts,
                    (SELECT COUNT(*) FROM communities WHERE is_active = true) as total_communities
            `);
            healthCheck.database = {
                users: stats[0].total_users,
                posts: stats[0].total_posts,
                communities: stats[0].total_communities
            };
        } catch (error) {
            // No crítico, continuar sin stats
        }
    }

    // Memory usage
    const memUsage = process.memoryUsage();
    healthCheck.memory = {
        used: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
        total: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
        percentage: `${Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)}%`
    };

    // CPU usage (aproximado)
    const cpuUsage = process.cpuUsage();
    healthCheck.cpu = {
        user: `${Math.round(cpuUsage.user / 1000)}ms`,
        system: `${Math.round(cpuUsage.system / 1000)}ms`
    };

    // Process info
    healthCheck.process = {
        pid: process.pid,
        nodeVersion: process.version,
        platform: process.platform
    };

    const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(healthCheck);
});

export default router;