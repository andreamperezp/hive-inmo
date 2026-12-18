import cron from 'node-cron';
import subscriptionSyncService from '../services/subscriptionSyncService.js';

/**
 * Cron para sincronizar suscripciones con MercadoPago
 * Se ejecuta cada 3 minutos
 */
export const subscriptionSyncCron = cron.schedule('*/3 * * * *', async () => {
    if (process.env.NODE_ENV === 'development') {
        console.log('🕐 [CRON] Iniciando sincronización de suscripciones (cada 3 min)...');
    }
    
    try {
        // 1. Sincronizar suscripciones activas con preapproval approved
        const syncResults = await subscriptionSyncService.syncAllActiveSubscriptions();
        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [CRON] Sincronización activas completada:', syncResults);
        }
        
        // 2. Verificar suscripciones potencialmente canceladas (fallback webhooks)
        const cancelledResults = await subscriptionSyncService.syncPotentiallyCancelledSubscriptions();
        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [CRON] Verificación de canceladas:', cancelledResults);
        }
        
        // 3. Verificar suscripciones vencidas (fallback)
        const expiredResults = await subscriptionSyncService.checkExpiredSubscriptions();
        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [CRON] Verificación de vencimientos:', expiredResults);
        }
        
    } catch (error) {
        console.error('❌ [CRON] Error en sincronización:', error);
    }
}, {
    scheduled: true,
    timezone: "America/Argentina/Buenos_Aires"
});

/**
 * Iniciar cron jobs
 */
export const startCronJobs = () => {
    subscriptionSyncCron.start();
    console.log('✅ [CRON] Cron jobs iniciados');
};

/**
 * Detener cron jobs
 */
export const stopCronJobs = () => {
    subscriptionSyncCron.stop();
    if (process.env.NODE_ENV === 'development') {
        console.log('⏹️ [CRON] Cron jobs detenidos');
    }
};
