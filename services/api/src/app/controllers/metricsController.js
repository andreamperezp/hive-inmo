import { asyncHandler } from '../utils/errorHandler.js';
import dbManager from '../../database/manager.js';

const { User, Post, Comment, Reaction, ContactRequest, Community, Share, Reply } = dbManager.models;
const { Op } = dbManager.sequelize.Sequelize;

class MetricsController {
    /**
     * GET /api/v1/metrics/performance - Métricas de rendimiento
     */
    getPerformanceMetrics = asyncHandler(async (req, res) => {
        const startTime = Date.now();

        const now = new Date();
        const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        // Métricas de base de datos
        const [
            totalUsers, activeUsers, verifiedUsers, newUsers24h,
            totalPosts, recentPosts, postsLast7d, publicPosts,
            totalComments, commentsLast24h,
            totalReactions, reactionsLast24h,
            totalCommunities, activeCommunities,
            totalShares, sharesLast24h,
            totalReplies, repliesLast24h,
            pendingRequests, acceptedContacts,
            topReactionType
        ] = await Promise.all([
            User.count(),
            User.count({ where: { isActive: true } }),
            User.count({ where: { emailVerified: true } }),
            User.count({ where: { created_at: { [Op.gte]: last24h } } }),
            
            Post.count({ where: { isDeleted: false } }),
            Post.count({ where: { isDeleted: false, created_at: { [Op.gte]: last24h } } }),
            Post.count({ where: { isDeleted: false, created_at: { [Op.gte]: last7d } } }),
            Post.count({ where: { isDeleted: false, visibility: 'public' } }),
            
            Comment.count({ where: { isDeleted: false } }),
            Comment.count({ where: { isDeleted: false, created_at: { [Op.gte]: last24h } } }),
            
            Reaction.count({ where: { isDeleted: false } }),
            Reaction.count({ where: { isDeleted: false, created_at: { [Op.gte]: last24h } } }),
            
            Community.count(),
            Community.count({ where: { isActive: true } }),
            
            Share.count({ where: { isDeleted: false } }),
            Share.count({ where: { isDeleted: false, created_at: { [Op.gte]: last24h } } }),
            
            Reply.count({ where: { isDeleted: false } }),
            Reply.count({ where: { isDeleted: false, created_at: { [Op.gte]: last24h } } }),
            
            ContactRequest.count({ where: { status: 'pending' } }),
            ContactRequest.count({ where: { status: 'accepted' } }),
            
            // Top reaction type
            Reaction.findAll({
                attributes: [
                    'type',
                    [dbManager.sequelize.fn('COUNT', dbManager.sequelize.col('type')), 'count']
                ],
                where: { isDeleted: false },
                group: ['type'],
                order: [[dbManager.sequelize.fn('COUNT', dbManager.sequelize.col('type')), 'DESC']],
                limit: 1,
                raw: true
            })
        ]);

        // Calcular engagement rate
        const engagementRate = totalPosts > 0 ? 
            Math.round(((totalComments + totalReactions) / totalPosts) * 100) / 100 : 0;

        // Calcular tasa de crecimiento
        const growthRate = totalUsers > newUsers24h ? 
            Math.round((newUsers24h / (totalUsers - newUsers24h)) * 100 * 100) / 100 : 0;

        // Métricas del sistema
        const memUsage = process.memoryUsage();
        const uptime = process.uptime();
        const queryTime = Date.now() - startTime;

        res.status(200).json({
            timestamp: new Date().toISOString(),
            system: {
                uptime: `${Math.floor(uptime / 60)} minutes`,
                memory: {
                    used: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`,
                    total: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`
                },
                queryTime: `${queryTime}ms`
            },
            database: {
                users: {
                    total: totalUsers,
                    active: activeUsers,
                    verified: verifiedUsers,
                    new24h: newUsers24h,
                    activePercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
                    verifiedPercentage: totalUsers > 0 ? Math.round((verifiedUsers / totalUsers) * 100) : 0,
                    growthRate24h: `${growthRate}%`
                },
                content: {
                    posts: {
                        total: totalPosts,
                        recent24h: recentPosts,
                        recent7d: postsLast7d,
                        public: publicPosts,
                        privatePercentage: totalPosts > 0 ? Math.round(((totalPosts - publicPosts) / totalPosts) * 100) : 0
                    },
                    comments: {
                        total: totalComments,
                        recent24h: commentsLast24h
                    },
                    reactions: {
                        total: totalReactions,
                        recent24h: reactionsLast24h,
                        topType: topReactionType[0]?.type || 'none'
                    },
                    shares: {
                        total: totalShares,
                        recent24h: sharesLast24h
                    },
                    replies: {
                        total: totalReplies,
                        recent24h: repliesLast24h
                    },
                    engagementRate
                },
                communities: {
                    total: totalCommunities,
                    active: activeCommunities,
                    activePercentage: totalCommunities > 0 ? Math.round((activeCommunities / totalCommunities) * 100) : 0
                },
                social: {
                    contactRequests: {
                        pending: pendingRequests,
                        accepted: acceptedContacts
                    }
                }
            },
            performance: {
                avgResponseTime: `${queryTime}ms`,
                memoryEfficiency: `${Math.round((1 - memUsage.heapUsed / memUsage.heapTotal) * 100)}%`,
                dbConnectionPool: {
                    // Estas métricas dependen de la configuración de Sequelize
                    status: 'healthy'
                }
            }
        });
    });

    /**
     * GET /api/v1/metrics/health - Health check avanzado
     */
    getHealthMetrics = asyncHandler(async (req, res) => {
        const healthCheck = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: `${Math.floor(process.uptime() / 60)} minutes`,
            services: {}
        };

        try {
            // Test de conexión a BD
            const startDb = Date.now();
            await dbManager.sequelize.authenticate();
            healthCheck.services.database = {
                status: 'connected',
                responseTime: `${Date.now() - startDb}ms`
            };
        } catch (error) {
            healthCheck.services.database = {
                status: 'disconnected',
                error: error.message
            };
            healthCheck.status = 'unhealthy';
        }

        // Verificar memoria
        const memUsage = process.memoryUsage();
        const memoryUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
        
        healthCheck.services.memory = {
            status: memoryUsagePercent > 90 ? 'warning' : 'ok',
            usage: `${Math.round(memoryUsagePercent)}%`,
            used: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`
        };

        const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
        res.status(statusCode).json(healthCheck);
    });

    /**
     * GET /api/v1/metrics/trends - Tendencias y análisis temporal
     */
    getTrends = asyncHandler(async (req, res) => {
        const { days = 7 } = req.query;
        const daysNum = Math.min(parseInt(days), 30); // Máximo 30 días
        
        const trends = [];
        const now = new Date();
        
        for (let i = daysNum - 1; i >= 0; i--) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
            
            const [newUsers, newPosts, newComments, newReactions] = await Promise.all([
                User.count({ where: { created_at: { [Op.between]: [date, nextDate] } } }),
                Post.count({ where: { created_at: { [Op.between]: [date, nextDate] }, isDeleted: false } }),
                Comment.count({ where: { created_at: { [Op.between]: [date, nextDate] }, isDeleted: false } }),
                Reaction.count({ where: { created_at: { [Op.between]: [date, nextDate] }, isDeleted: false } })
            ]);
            
            trends.push({
                date: date.toISOString().split('T')[0],
                users: newUsers,
                posts: newPosts,
                comments: newComments,
                reactions: newReactions,
                engagement: newPosts > 0 ? Math.round(((newComments + newReactions) / newPosts) * 100) / 100 : 0
            });
        }
        
        res.status(200).json({
            period: `${daysNum} days`,
            trends
        });
    });
}

export default new MetricsController();