import dbManager from '../../database/manager.js';
const { Payment, UserSubscription, User, SubscriptionPlan } = dbManager.models;
import { preApprovalClient } from '../config/mercadoPago.js';
import subscriptionService from './subscriptionService.js';
import notificationService from './notificationService.js';
import { Op } from 'sequelize';

class SubscriptionSyncService {
    /**
     * Sincronizar estado de suscripción con MercadoPago
     */
    async syncSubscriptionStatus(subscriptionId) {
        if (process.env.NODE_ENV === 'development') {
            console.log('🔄 [SYNC] Sincronizando suscripción:', subscriptionId);
        }

        const payment = await Payment.findOne({
            where: {
                referenceId: subscriptionId,
                paymentType: 'subscription',
                paymentMethod: 'preapproval'
            }
        });

        if (!payment?.metadata?.preapprovalId) {
            if (process.env.NODE_ENV === 'development') {
                console.log('⚠️ [SYNC] No hay preapproval para sincronizar');
            }
            return { synced: false, reason: 'No preapproval found' };
        }

        try {
            const preapproval = await preApprovalClient.get({
                id: payment.metadata.preapprovalId
            });

            if (process.env.NODE_ENV === 'development') {
                console.log('📊 [SYNC] Estado en MP:', {
                    id: preapproval.id,
                    status: preapproval.status,
                    next_payment_date: preapproval.next_payment_date,
                    summarized: preapproval.summarized
                });
            }

            const subscription = await UserSubscription.findByPk(subscriptionId);
            if (!subscription) {
                throw new Error('Subscription not found');
            }

            if (preapproval.status === 'cancelled') {
                const plan = await SubscriptionPlan.findByPk(subscription.planId);
                const planName = plan?.name || 'Plan actual';
                const user = await User.findByPk(subscription.userId);

                if (user && user.planActual !== 'free') {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('📉 [SYNC] Suscripción cancelada en MP - Forzando degradación a FREE');
                    }
                    await subscriptionService._assignFreePlan(subscription.userId);
                }

                if (subscription.status !== 'cancelled') {
                    await subscription.update({
                        status: 'cancelled',
                        cancelledAt: new Date()
                    });
                    if (process.env.NODE_ENV === 'development') {
                        console.log('❌ [SYNC] Estado local actualizado a CANCELLED');
                    }
                }

                return { synced: true, action: 'cancelled' };
            }

            if (preapproval.status === 'paused') {
                const user = await User.findByPk(subscription.userId);

                if (user && user.planActual !== 'free') {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('📉 [SYNC] Suscripción pausada en MP - Forzando degradación a FREE');
                    }
                    await subscriptionService._assignFreePlan(subscription.userId);
                }

                if (subscription.status !== 'paused') {
                    await subscription.update({
                        status: 'paused'
                    });
                    if (process.env.NODE_ENV === 'development') {
                        console.log('⏸️ [SYNC] Estado local actualizado a PAUSED');
                    }
                }

                return { synced: true, action: 'paused' };
            }

            const semaphore = preapproval.summarized?.semaphore;
            if (['yellow', 'red'].includes(semaphore)) {
                if (process.env.NODE_ENV === 'development') {
                    console.log(`🔴 [SYNC] Cobros con problemas detectados (${semaphore})`);
                }

                // Actualizar metadata siempre
                await subscription.update({
                    metadata: {
                        ...subscription.metadata,
                        failedPayments: preapproval.summarized.pending_charge_quantity || 0,
                        semaphore,
                        lastSyncDate: new Date()
                    }
                });

                // Si es RED, forzar degradación si no es free
                if (semaphore === 'red') {
                    const user = await User.findByPk(subscription.userId);

                    if (user && user.planActual !== 'free') {
                        if (process.env.NODE_ENV === 'development') {
                            console.log('📉 [SYNC] Semáforo ROJO - Forzando degradación a FREE');
                        }
                        await subscriptionService._assignFreePlan(subscription.userId);

                        if (subscription.status === 'active') {
                            await subscription.update({ status: 'payment_failed' });
                        }
                    }
                }

                return { synced: true, action: 'payment_failed', semaphore };
            }

            if (preapproval.status === 'pending' && subscription.status === 'pending') {
                const createdAt = new Date(preapproval.date_created);
                const hoursSinceCreation = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);

                if (hoursSinceCreation > 24) {
                    await subscription.update({
                        status: 'expired',
                        cancelledAt: new Date()
                    });

                    const user = await User.findByPk(subscription.userId);
                    if (user) {
                        await user.update({ planActual: 'free' });
                        if (process.env.NODE_ENV === 'development') {
                            console.log('📉 [SYNC] Usuario cambiado a plan gratuito por suscripción expirada');
                        }
                    }

                    if (process.env.NODE_ENV === 'development') {
                        console.log('⏰ [SYNC] Suscripción pendiente expirada (>24h sin pago)');
                    }
                    return { synced: true, action: 'expired_pending' };
                }
            }

            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [SYNC] Suscripción sincronizada correctamente');
            }
            return { synced: true, action: 'no_changes' };

        } catch (error) {
            console.error('❌ [SYNC] Error sincronizando:', error.message);
            return { synced: false, error: error.message };
        }
    }

    /**
     * Sincronizar todas las suscripciones activas con preapproval
     */
    async syncAllActiveSubscriptions() {
        if (process.env.NODE_ENV === 'development') {
            console.log('🔄 [SYNC-ALL] Iniciando sincronización masiva...');
        }

        const activeSubscriptions = await UserSubscription.findAll({
            where: {
                [Op.or]: [
                    { status: 'active' },
                    { status: 'paused' }
                ]
            },
            include: [
                {
                    model: Payment,
                    as: 'payments',
                    where: {
                        paymentMethod: 'preapproval',
                        status: 'approved'
                    },
                    required: true
                },
                {
                    model: User,
                    as: 'user',
                    required: false
                }
            ]
        });

        const subscriptionsToSync = activeSubscriptions.filter(sub => {
            if (sub.status === 'paused' && sub.user?.planActual === 'free') return false;
            return true;
        });

        if (process.env.NODE_ENV === 'development') {
            console.log(`📊 [SYNC-ALL] ${subscriptionsToSync.length} suscripciones a sincronizar (activas/pausadas)`);
        }

        const results = {
            total: activeSubscriptions.length,
            synced: 0,
            failed: 0,
            cancelled: 0,
            payment_failed: 0
        };

        for (const subscription of subscriptionsToSync) {
            const result = await this.syncSubscriptionStatus(subscription.id);

            if (result.synced) {
                results.synced++;
                if (result.action === 'cancelled') results.cancelled++;
                if (result.action === 'payment_failed') results.payment_failed++;
                if (result.action === 'paused') results.paused = (results.paused || 0) + 1;
            } else {
                results.failed++;
            }
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [SYNC-ALL] Sincronización completada:', results);
        }
        return results;
    }

    /**
     * Sincronizar suscripciones que pueden estar canceladas en MP
     * pero aún activas en BD (fallback para webhooks perdidos)
     */
    async syncPotentiallyCancelledSubscriptions() {
        if (process.env.NODE_ENV === 'development') {
            console.log('🔍 [SYNC-CANCELLED] Buscando suscripciones potencialmente canceladas...');
        }

        const activeSubscriptions = await UserSubscription.findAll({
            where: { status: 'active' },
            include: [
                {
                    model: Payment,
                    as: 'payments',
                    where: {
                        paymentMethod: 'preapproval',
                        status: { [Op.in]: ['approved', 'rejected'] }
                    },
                    required: true
                },
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'planActual']
                }
            ]
        });

        if (process.env.NODE_ENV === 'development') {
            console.log(`📊 [SYNC-CANCELLED] ${activeSubscriptions.length} suscripciones a verificar`);
        }

        const results = {
            total: activeSubscriptions.length,
            checked: 0,
            cancelled: 0,
            failed: 0
        };

        for (const subscription of activeSubscriptions) {
            try {
                const result = await this.syncSubscriptionStatus(subscription.id);
                results.checked++;

                if (result.action === 'cancelled') {
                    results.cancelled++;
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`❌ [SYNC-CANCELLED] Suscripción cancelada detectada: ${subscription.id}`);
                    }
                }
            } catch (error) {
                results.failed++;
                if (process.env.NODE_ENV === 'development') {
                    console.error(`❌ [SYNC-CANCELLED] Error verificando ${subscription.id}:`, error.message);
                }
            }
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [SYNC-CANCELLED] Verificación completada:', results);
        }
        return results;
    }

    /**
     * Verificar suscripciones vencidas (fallback)
     */
    async checkExpiredSubscriptions() {
        if (process.env.NODE_ENV === 'development') {
            console.log('⏰ [EXPIRED] Verificando suscripciones vencidas...');
        }

        const expiredSubscriptions = await UserSubscription.findAll({
            where: {
                status: 'active',
                endDate: { [Op.lt]: new Date() }
            },
            include: [{ model: User, as: 'user' }]
        });

        if (process.env.NODE_ENV === 'development') {
            console.log(`📊 [EXPIRED] ${expiredSubscriptions.length} suscripciones vencidas`);
        }

        for (const subscription of expiredSubscriptions) {
            const syncResult = await this.syncSubscriptionStatus(subscription.id);

            if (!syncResult.synced) {
                await subscription.update({
                    status: 'expired',
                    cancelledAt: new Date()
                });

                const user = await User.findByPk(subscription.userId);
                if (user) {
                    await user.update({ planActual: 'free' });
                    if (process.env.NODE_ENV === 'development') {
                        console.log('📉 [EXPIRED] Usuario cambiado a plan gratuito');
                    }
                }
                if (process.env.NODE_ENV === 'development') {
                    console.log('⏰ [EXPIRED] Suscripción marcada como expirada:', subscription.id);
                }
            }
        }

        return { checked: expiredSubscriptions.length };
    }
}

export default new SubscriptionSyncService();
