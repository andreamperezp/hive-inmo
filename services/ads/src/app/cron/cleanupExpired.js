import cron from 'node-cron';
import databaseManager from '../../database/manager.js';

const { AdPackage, MinuteSlot } = databaseManager.models;

class CleanupExpiredJob {
    constructor() {
        this.isRunning = false;
    }

    /**
     * Inicializar cron job - diario a las 02:00 UTC
     */
    start() {
        // Ejecutar diariamente a las 02:00 UTC
        cron.schedule('0 2 * * *', async () => {
            if (this.isRunning) {
                console.log('⚠️ CleanupExpired job ya está ejecutándose, saltando...');
                return;
            }

            this.isRunning = true;
            console.log('🧹 Iniciando limpieza de anuncios expirados...');
            
            try {
                await this.cleanupAll();
                console.log('✅ Limpieza completada');
            } catch (error) {
                console.error('❌ Error en limpieza:', error.message);
            } finally {
                this.isRunning = false;
            }
        }, {
            scheduled: true,
            timezone: "UTC"
        });

        console.log('📅 Cron job CleanupExpired iniciado (diario 02:00 UTC)');
    }

    /**
     * Limpiar anuncios expirados
     */
    async cleanupAll() {
        const now = new Date();
        
        // Marcar paquetes expirados
        const [expiredCount] = await AdPackage.scope('all').update(
            { status: 'expired' },
            {
                where: {
                    expiresAt: { [databaseManager.sequelize.Sequelize.Op.lt]: now },
                    status: 'active'
                }
            }
        );
        
        console.log(`📊 Paquetes marcados como expirados: ${expiredCount}`);
        
        // Limpiar slots de paquetes expirados (liberar minutos)
        const freedSlots = await MinuteSlot.update(
            { packageId: null },
            {
                where: {
                    packageId: {
                        [databaseManager.sequelize.Sequelize.Op.in]: 
                            databaseManager.sequelize.literal(`(
                                SELECT id FROM ad_packages 
                                WHERE status = 'expired' OR status = 'cancelled'
                            )`)
                    }
                }
            }
        );
        
        console.log(`🔓 Slots liberados: ${freedSlots[0]}`);
        
        return {
            expiredAds: expiredCount,
            freedSlots: freedSlots[0],
            message: 'Cleanup completed successfully'
        };
    }

    /**
     * Ejecutar manualmente (para testing)
     */
    async runManually() {
        if (this.isRunning) {
            throw new Error('Job already running');
        }

        this.isRunning = true;
        try {
            return await this.cleanupAll();
        } finally {
            this.isRunning = false;
        }
    }
}

export default new CleanupExpiredJob();