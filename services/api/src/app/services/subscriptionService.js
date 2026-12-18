import dbManager from '../../database/manager.js';
const { SubscriptionPlan, UserSubscription, User, Payment } = dbManager.models;
import { Op } from 'sequelize';
import { clearPlanLevelsCache } from '../utils/subscriptionHelper.js';
import { IS_SANDBOX } from '../config/mercadoPago.js';
import notificationService from './notificationService.js';

class SubscriptionService {
    /**
     * Crear suscripción (inicia proceso de pago)
     */
    async createSubscription(userId, planId) {
        // Verificar que el plan existe y está activo
        const plan = await SubscriptionPlan.findOne({
            where: { id: planId, isActive: true }
        });

        if (!plan) {
            throw new Error('Plan not found or inactive');
        }

        // Verificar si ya tiene suscripción activa o pendiente
        const existingSubscription = await UserSubscription.findOne({
            where: {
                userId,
                [Op.or]: [
                    { status: 'active', endDate: { [Op.gte]: new Date() } },
                    { status: 'pending', planId }
                ]
            },
            include: [{ model: SubscriptionPlan, as: 'plan' }]
        });

        if (process.env.NODE_ENV === 'development') {
            console.log('🔍 [SUBSCRIPTION] Verificando suscripción existente:', {
                found: !!existingSubscription,
                status: existingSubscription?.status,
                planId: existingSubscription?.planId,
                targetPlanId: planId,
                match: existingSubscription?.planId === planId
            });
        }

        // Si tiene suscripción pendiente para el mismo plan, verificar si puede reutilizar
        if (existingSubscription && existingSubscription.status === 'pending' && existingSubscription.planId === planId) {
            if (process.env.NODE_ENV === 'development') {
                console.log('♻️ [SUBSCRIPTION] Verificando suscripción pendiente:', existingSubscription.id);
            }

            // Buscar el pago pendiente asociado
            const pendingPayment = await Payment.findOne({
                where: {
                    userId,
                    paymentType: 'subscription',
                    referenceId: existingSubscription.id,
                    status: 'pending'
                },
                order: [['created_at', 'DESC']]
            });

            if (pendingPayment?.metadata?.preapprovalId) {
                // Verificar si el precio del plan cambió
                const paymentAmount = parseFloat(pendingPayment.amount);
                const currentPlanPrice = parseFloat(plan.price);

                if (paymentAmount === currentPlanPrice) {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('✅ [SUBSCRIPTION] Precio sin cambios, reutilizando link existente');
                    }
                    return {
                        subscriptionId: existingSubscription.id,
                        planName: plan.name,
                        price: plan.price,
                        currency: plan.currency,
                        durationDays: plan.durationDays,
                        preapprovalId: pendingPayment.metadata.preapprovalId,
                        initPoint: `https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=${pendingPayment.metadata.preapprovalId}`,
                        externalReference: existingSubscription.id
                    };
                } else {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('⚠️ [SUBSCRIPTION] Precio cambió de', paymentAmount, 'a', currentPlanPrice, '- Cancelando pago anterior');
                    }
                    // Cancelar pago anterior y eliminar suscripción pendiente
                    await pendingPayment.update({ status: 'expired' });
                    await existingSubscription.destroy();
                    // Crear nueva suscripción con precio actualizado
                    existingSubscription = null; // Forzar creación de nueva suscripción
                }
            }
        }

        // Si tiene suscripción activa, detectar tipo de cambio
        if (existingSubscription && existingSubscription.status === 'active') {
            const currentPriority = existingSubscription.plan.priority;
            const newPriority = plan.priority;
            const isSamePlan = existingSubscription.planId === planId;

            // Permitir cambio desde plan gratuito (NO cancelar hasta confirmar pago)
            if (existingSubscription.plan.key === 'free') {
                if (process.env.NODE_ENV === 'development') {
                    console.log('🆓 [SUBSCRIPTION] Upgrade desde plan gratuito - Plan free se mantiene hasta confirmar pago');
                }
                // NO cancelar aquí - se cancela en webhook cuando pago sea aprobado
            }
            // Mismo plan o plan diferente = Actualizar preapproval
            else if (existingSubscription.plan.key !== 'free') {
                const changeType = isSamePlan ? 'cambio de tarjeta' : (newPriority > currentPriority ? 'upgrade' : 'downgrade');
                if (process.env.NODE_ENV === 'development') {
                    console.log(`🔄 [SUBSCRIPTION] ${changeType} detectado: ${existingSubscription.plan.name} → ${plan.name}`);
                }

                // Intentar actualizar preapproval existente
                const updatedPreapprovalId = await this._updateCurrentPreapproval(userId, existingSubscription, plan);

                if (updatedPreapprovalId) {
                    console.log('✅ [SUBSCRIPTION] Preapproval actualizado, esperando confirmación');

                    // Guardar metadata del cambio pendiente en Payment
                    await Payment.update(
                        {
                            metadata: {
                                preapprovalId: updatedPreapprovalId,
                                targetPlanId: planId,
                                currentPlanId: existingSubscription.planId,
                                upgradeType: isSamePlan ? 'card_change' : 'plan_change',
                                pendingConfirmation: true
                            }
                        },
                        {
                            where: {
                                userId,
                                referenceId: existingSubscription.id,
                                paymentType: 'subscription',
                                status: 'approved'
                            }
                        }
                    );

                    const message = isSamePlan
                        ? `Card update initiated for ${plan.name}. Complete payment to confirm. Current plan remains active until confirmed.`
                        : `Plan ${changeType} to ${plan.name}. Complete payment to confirm. Current plan remains active until confirmed.`;

                    return {
                        subscriptionId: existingSubscription.id,
                        planName: plan.name,
                        price: plan.price,
                        currency: plan.currency,
                        durationDays: plan.durationDays,
                        preapprovalId: updatedPreapprovalId,
                        initPoint: `https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=${updatedPreapprovalId}`,
                        externalReference: existingSubscription.id,
                        operationType: isSamePlan ? 'card_change' : changeType,
                        pendingConfirmation: true,
                        message
                    };
                }
                // Si no se pudo actualizar, continuar con flujo normal (crear nuevo)
            }
        }

        // Obtener datos del usuario
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Si es plan gratuito, activar inmediatamente
        if (plan.key === 'free' || parseFloat(plan.price) === 0) {
            const startDate = new Date();
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + plan.durationDays);

            const subscription = await UserSubscription.create({
                userId,
                planId,
                status: 'active',
                startDate,
                endDate,
                autoRenew: true
            });

            return {
                subscriptionId: subscription.id,
                planName: plan.name,
                price: plan.price,
                currency: plan.currency,
                durationDays: plan.durationDays,
                status: 'active',
                message: 'Free plan activated immediately'
            };
        }

        // Para planes de pago, crear nueva suscripción si no existe una pendiente válida
        let subscription;
        if (existingSubscription?.status === 'pending') {
            subscription = existingSubscription;
        } else {
            subscription = await UserSubscription.create({
                userId,
                planId,
                status: 'pending'
            });
        }

        // Crear preapproval usando el nuevo sistema de pagos
        let preapproval;
        try {
            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [SUBSCRIPTION] Importando paymentService...');
            }
            const paymentService = await import('./paymentService.js');
            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [SUBSCRIPTION] Llamando createPlanPreapproval:', { userId, planId, subscriptionId: subscription.id });
            }
            preapproval = await paymentService.default.createPlanPreapproval(userId, planId, subscription.id, user.email);
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [SUBSCRIPTION] Preapproval recibido:', preapproval);
            }
        } catch (error) {
            console.error('❌ [SUBSCRIPTION] Payment service error:', error.message);
            console.error('❌ [SUBSCRIPTION] Stack trace:', error.stack);

            // Eliminar suscripción creada si falla el pago
            await subscription.destroy();
            throw new Error('Failed to create preapproval');
        }

        // Detectar tipo de operación para mensaje
        let operationType = 'subscription';
        let message = 'Subscription created successfully';

        if (existingSubscription) {
            const isSamePlan = existingSubscription.planId === planId;
            const isUpgrade = plan.priority > existingSubscription.plan.priority;

            if (isSamePlan) {
                operationType = 'card_change';
                message = `Card change initiated for ${plan.name}. Complete payment with new card.`;
            } else if (isUpgrade) {
                operationType = 'upgrade';
                message = `Upgrade to ${plan.name} initiated. Complete payment to activate.`;
            } else {
                operationType = 'downgrade';
                message = `Downgrade to ${plan.name} initiated. Complete payment to activate.`;
            }
        }

        return {
            subscriptionId: subscription.id,
            planName: plan.name,
            price: plan.price,
            currency: plan.currency,
            durationDays: plan.durationDays,
            preapprovalId: preapproval.preapprovalId,
            initPoint: preapproval.initPoint,
            externalReference: preapproval.externalReference,
            operationType,
            message
        };
    }

    /**
     * Obtener suscripción actual del usuario (activa) con plan pendiente si existe
     */
    async getActiveSubscription(userId) {
        // Buscar suscripción activa primero
        let activeSubscription = await UserSubscription.findOne({
            where: {
                userId,
                status: 'active',
                endDate: { [Op.gte]: new Date() }
            },
            include: [{
                model: SubscriptionPlan,
                as: 'plan'
            }]
        });

        // Buscar suscripción pendiente (upgrade en proceso)
        const pendingSubscription = await UserSubscription.findOne({
            where: {
                userId,
                status: 'pending'
            },
            include: [{
                model: SubscriptionPlan,
                as: 'plan'
            }],
            order: [['created_at', 'DESC']]
        });

        // Si no hay suscripción activa, construir desde User.planActual
        if (!activeSubscription) {
            const user = await User.findByPk(userId);

            if (!user) {
                return null;
            }

            // Buscar el plan correspondiente al planActual del usuario
            const currentPlan = await SubscriptionPlan.findOne({
                where: { key: user.planActual || 'free' }
            });

            // Si no hay plan actual, buscar plan free por defecto
            if (!currentPlan) {
                const freePlan = await SubscriptionPlan.findOne({
                    where: { key: 'free' }
                });

                if (!freePlan) {
                    return null;
                }

                // Retornar plan free con pendiente si existe
                return {
                    id: null,
                    userId: user.id,
                    status: 'active',
                    startDate: user.created_at,
                    endDate: null,
                    autoRenew: false,
                    plan: {
                        id: freePlan.id,
                        name: freePlan.name,
                        key: freePlan.key,
                        features: freePlan.features
                    },
                    pendingPlan: pendingSubscription ? {
                        id: pendingSubscription.plan.id,
                        name: pendingSubscription.plan.name,
                        key: pendingSubscription.plan.key,
                        features: pendingSubscription.plan.features
                    } : null
                };
            }

            // Construir respuesta con plan actual del usuario
            const response = {
                id: null,
                userId: user.id,
                status: 'active',
                startDate: user.planPaymentDate || user.created_at,
                endDate: null, // Plan permanente desde User
                autoRenew: false,
                plan: {
                    id: currentPlan.id,
                    name: currentPlan.name,
                    key: currentPlan.key,
                    features: currentPlan.features
                }
            };

            // Agregar pendingPlan si existe
            if (pendingSubscription) {
                response.pendingPlan = {
                    id: pendingSubscription.plan.id,
                    name: pendingSubscription.plan.name,
                    key: pendingSubscription.plan.key,
                    features: pendingSubscription.plan.features
                };
            } else {
                response.pendingPlan = null;
            }

            return response;
        }

        // Si hay suscripción activa, retornarla con pendingPlan
        const response = {
            id: activeSubscription.id,
            userId: activeSubscription.userId,
            status: activeSubscription.status,
            startDate: activeSubscription.startDate,
            endDate: activeSubscription.endDate,
            autoRenew: activeSubscription.autoRenew,
            plan: {
                id: activeSubscription.plan.id,
                name: activeSubscription.plan.name,
                key: activeSubscription.plan.key,
                features: activeSubscription.plan.features
            }
        };

        // Agregar pendingPlan si existe
        if (pendingSubscription) {
            response.pendingPlan = {
                id: pendingSubscription.plan.id,
                name: pendingSubscription.plan.name,
                key: pendingSubscription.plan.key,
                features: pendingSubscription.plan.features
            };
        } else {
            response.pendingPlan = null;
        }

        return response;
    }

    /**
     * Activar suscripción (después de pago aprobado)
     */
    async activateSubscription(subscriptionId) {
        if (process.env.NODE_ENV === 'development') {
            console.log('🔄 [ACTIVATE-SUBSCRIPTION] Iniciando activación para subscriptionId:', subscriptionId);
        }

        const subscription = await UserSubscription.findByPk(subscriptionId, {
            include: [{ model: SubscriptionPlan, as: 'plan' }]
        });

        if (!subscription) {
            console.error('❌ [ACTIVATE-SUBSCRIPTION] Suscripción no encontrada:', subscriptionId);
            throw new Error('Subscription not found');
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [ACTIVATE-SUBSCRIPTION] Suscripción encontrada:', {
                id: subscription.id,
                userId: subscription.userId,
                planId: subscription.planId,
                planName: subscription.plan.name,
                currentStatus: subscription.status
            });
        }

        if (subscription.status === 'active') {
            if (process.env.NODE_ENV === 'development') {
                console.log('⚠️ [ACTIVATE-SUBSCRIPTION] Suscripción ya está activa');
            }
            throw new Error('Subscription already active');
        }

        // Cancelar todas las suscripciones activas anteriores del usuario
        const previousActiveSubscriptions = await UserSubscription.findAll({
            where: {
                userId: subscription.userId,
                status: 'active',
                id: { [Op.ne]: subscriptionId }
            }
        });

        if (previousActiveSubscriptions.length > 0) {
            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [ACTIVATE-SUBSCRIPTION] Cancelando suscripciones anteriores:', previousActiveSubscriptions.length);
            }
            for (const prevSub of previousActiveSubscriptions) {
                await prevSub.update({
                    status: 'cancelled',
                    cancelledAt: new Date()
                });
                if (process.env.NODE_ENV === 'development') {
                    console.log('✅ [ACTIVATE-SUBSCRIPTION] Suscripción cancelada:', prevSub.id);
                }
            }
        }

        // Calcular fechas
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + subscription.plan.durationDays);

        if (process.env.NODE_ENV === 'development') {
            console.log('📅 [ACTIVATE-SUBSCRIPTION] Fechas calculadas:', {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                durationDays: subscription.plan.durationDays
            });
        }

        // Actualizar suscripción
        await subscription.update({
            status: 'active',
            startDate,
            endDate
        });
        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [ACTIVATE-SUBSCRIPTION] Suscripción actualizada a active');
        }

        // Actualizar planPaymentDate y planActual del usuario
        const user = await User.findByPk(subscription.userId);
        if (user) {
            await user.update({
                planPaymentDate: startDate,
                planActual: subscription.plan.key
            });
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [ACTIVATE-SUBSCRIPTION] Usuario actualizado:', {
                    id: user.id,
                    planActual: subscription.plan.key,
                    planPaymentDate: startDate
                });
            }
        } else {
            console.warn('⚠️ [ACTIVATE-SUBSCRIPTION] Usuario no encontrado:', subscription.userId);
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [ACTIVATE-SUBSCRIPTION] Activación completada exitosamente');
        }
        return {
            subscriptionId: subscription.id,
            status: 'active',
            startDate,
            endDate
        };
    }

    /**
     * Obtener historial de suscripciones con pagos
     */
    async getSubscriptionHistory(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        // Obtener suscripción activa
        const activeSubscription = await UserSubscription.findOne({
            where: {
                userId,
                status: 'active',
                endDate: { [Op.gte]: new Date() }
            },
            include: [{ model: SubscriptionPlan, as: 'plan' }]
        });

        // Obtener historial de pagos aprobados
        const { count: paymentCount, rows: payments } = await Payment.findAndCountAll({
            where: {
                userId,
                paymentType: 'subscription',
                status: 'approved'
            },
            include: [{
                model: UserSubscription,
                as: 'subscription',
                include: [{ model: SubscriptionPlan, as: 'plan' }]
            }],
            order: [['created_at', 'DESC']],
            limit,
            offset
        });

        return {
            currentSubscription: activeSubscription ? {
                plan: {
                    name: activeSubscription.plan.name,
                    key: activeSubscription.plan.key,
                    price: activeSubscription.plan.price,
                    currency: activeSubscription.plan.currency
                },
                nextBillingDate: activeSubscription.endDate,
                amount: activeSubscription.plan.price
            } : null,
            paymentHistory: payments.map(payment => ({
                date: payment.created_at,
                amount: payment.amount,
                currency: payment.currency,
                membershipPeriod: {
                    from: payment.subscription.startDate,
                    to: payment.subscription.endDate
                },
                plan: {
                    name: payment.subscription.plan.name,
                    key: payment.subscription.plan.key
                }
            })),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: paymentCount,
                pages: Math.ceil(paymentCount / limit)
            }
        };
    }

    /**
     * Upgrade/Downgrade de suscripción con cambio de preapproval
     */
    async upgradeSubscription(userId, newPlanId) {
        const transaction = await dbManager.sequelize.transaction();

        try {
            // 1. Obtener suscripción actual activa
            const currentSubscription = await UserSubscription.findOne({
                where: {
                    userId,
                    status: 'active',
                    endDate: { [Op.gte]: new Date() }
                },
                include: [{ model: SubscriptionPlan, as: 'plan' }],
                transaction
            });

            if (!currentSubscription) {
                throw new Error('No active subscription found');
            }

            // 2. Obtener nuevo plan
            const newPlan = await SubscriptionPlan.findOne({
                where: { id: newPlanId, isActive: true },
                transaction
            });

            if (!newPlan) {
                throw new Error('Target plan not found or inactive');
            }

            // 3. Si es el mismo plan, es cambio de tarjeta
            const isCardChange = newPlan.id === currentSubscription.planId;

            if (isCardChange) {
                console.log('💳 [UPGRADE] Cambio de tarjeta detectado para plan:', newPlan.name);
            }

            // 4. Obtener usuario
            const user = await User.findByPk(userId, { transaction });
            if (!user) {
                throw new Error('User not found');
            }

            // 5. Intentar actualizar preapproval existente
            const updatedPreapprovalId = await this._updateCurrentPreapproval(userId, currentSubscription, newPlan);

            if (updatedPreapprovalId) {
                console.log('✅ [UPGRADE] Preapproval actualizado, esperando confirmación de pago');

                // Guardar metadata del cambio pendiente
                await Payment.update(
                    {
                        metadata: {
                            preapprovalId: updatedPreapprovalId,
                            targetPlanId: newPlanId,
                            currentPlanId: currentSubscription.planId,
                            upgradeType: isCardChange ? 'card_change' : 'plan_change',
                            pendingConfirmation: true
                        }
                    },
                    {
                        where: {
                            userId,
                            referenceId: currentSubscription.id,
                            paymentType: 'subscription',
                            status: 'approved'
                        },
                        transaction
                    }
                );

                await transaction.commit();

                const message = isCardChange
                    ? `Card change initiated for ${newPlan.name}. Complete payment to confirm. Current plan remains active until confirmed.`
                    : `Plan change to ${newPlan.name} initiated. Complete payment to confirm. Current ${currentSubscription.plan.name} remains active until confirmed.`;

                return {
                    subscriptionId: currentSubscription.id,
                    currentPlan: currentSubscription.plan.name,
                    targetPlan: newPlan.name,
                    price: newPlan.price,
                    currency: newPlan.currency,
                    preapprovalId: updatedPreapprovalId,
                    initPoint: `https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=${updatedPreapprovalId}`,
                    isCardChange,
                    pendingConfirmation: true,
                    message
                };
            }

            // Si no se pudo actualizar, crear nuevo preapproval
            console.log('⚠️ [UPGRADE] No se pudo actualizar preapproval, creando nuevo...');

            // 6. Cancelar SOLO suscripciones pendientes anteriores (NO las activas)
            await UserSubscription.update(
                { status: 'cancelled', cancelledAt: new Date() },
                {
                    where: {
                        userId,
                        status: 'pending'  // ✅ SOLO pendientes, NO activas
                    },
                    transaction
                }
            );

            console.log('✅ [UPGRADE] Plan actual se mantiene activo hasta confirmar pago');

            // 7. Crear nueva suscripción pendiente con el nuevo plan
            const newSubscription = await UserSubscription.create({
                userId,
                planId: newPlanId,
                status: 'pending'
            }, { transaction });

            // 8. Crear nuevo preapproval
            let preapproval;
            try {
                const paymentService = await import('./paymentService.js');
                preapproval = await paymentService.default.createPlanPreapproval(
                    userId,
                    newPlanId,
                    newSubscription.id,
                    user.email
                );
            } catch (error) {
                console.error('❌ [UPGRADE] Error creando preapproval:', error.message);
                throw new Error('Failed to create new subscription preapproval');
            }

            await transaction.commit();

            const message = isCardChange
                ? `Card change initiated for ${newPlan.name}. Complete payment with new card. Current subscription will remain active until confirmed.`
                : `Upgrade to ${newPlan.name} initiated. Complete payment to activate. Current ${currentSubscription.plan.name} will remain active until new plan is confirmed.`;

            return {
                subscriptionId: newSubscription.id,
                currentPlan: currentSubscription.plan.name,
                newPlan: newPlan.name,
                price: newPlan.price,
                currency: newPlan.currency,
                preapprovalId: preapproval.preapprovalId,
                initPoint: preapproval.initPoint,
                isCardChange,
                message
            };

        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Cancelar preapproval en MercadoPago
     */
    async _cancelPreapproval(userId, subscriptionId) {
        try {
            // Buscar payment activo con preapprovalId
            const currentPayment = await Payment.findOne({
                where: {
                    userId,
                    referenceId: subscriptionId,
                    paymentType: 'subscription',
                    status: 'approved'
                },
                order: [['created_at', 'DESC']]
            });

            if (currentPayment?.metadata?.preapprovalId) {
                console.log('🔄 [CANCEL-PREAPPROVAL] Cancelando preapproval en MP:', currentPayment.metadata.preapprovalId);

                const { preApprovalClient } = await import('../config/mercadoPago.js');

                try {
                    // Cancelar preapproval en MercadoPago
                    await preApprovalClient.update({
                        id: currentPayment.metadata.preapprovalId,
                        body: {
                            status: 'cancelled'
                        }
                    });

                    console.log('✅ [CANCEL-PREAPPROVAL] Preapproval cancelado exitosamente en MP');
                } catch (mpError) {
                    console.warn('⚠️ [CANCEL-PREAPPROVAL] Error cancelando preapproval en MP:', mpError.message);
                    // No lanzar error, continuar con cancelación local
                }
            } else {
                console.log('ℹ️ [CANCEL-PREAPPROVAL] No se encontró preapprovalId para cancelar');
            }
        } catch (error) {
            console.error('❌ [CANCEL-PREAPPROVAL] Error:', error.message);
            // No lanzar error, continuar con cancelación local
        }
    }

    /**
     * Actualizar preapproval existente (upgrade/downgrade/cambio de tarjeta)
     * NOTA: NO cancela el anterior hasta que el nuevo sea autorizado
     */
    async _updateCurrentPreapproval(userId, currentSubscription, newPlan) {
        try {
            // Buscar payment activo con preapprovalId
            const currentPayment = await Payment.findOne({
                where: {
                    userId,
                    referenceId: currentSubscription.id,
                    paymentType: 'subscription',
                    status: 'approved'
                },
                order: [['created_at', 'DESC']]
            });

            if (currentPayment?.metadata?.preapprovalId) {
                console.log('ℹ️ [UPDATE-PREAPPROVAL] Preapproval anterior encontrado:', currentPayment.metadata.preapprovalId);
                console.log('✅ [UPDATE-PREAPPROVAL] Se mantendrá activo hasta que el nuevo pago sea autorizado');

                // Guardar preapprovalId anterior para cancelarlo después
                // NO cancelar aquí - se cancela en webhook cuando nuevo pago sea autorizado
                return null; // Forzar creación de nuevo preapproval
            }

            return null;
        } catch (error) {
            console.error('❌ [UPDATE-PREAPPROVAL] Error:', error.message);
            return null;
        }
    }

    /**
     * Calcular prorrateado para upgrade
     */
    _calculateProration(currentSubscription, newPlan) {
        const now = new Date();
        const endDate = new Date(currentSubscription.endDate);

        // Días restantes en la suscripción actual
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

        if (daysRemaining <= 0) {
            return parseFloat(newPlan.price); // Suscripción expirada, pagar precio completo
        }

        // Costo diario de cada plan
        const currentDailyCost = parseFloat(currentSubscription.plan.price) / currentSubscription.plan.durationDays;
        const newDailyCost = parseFloat(newPlan.price) / newPlan.durationDays;

        // Diferencia por días restantes
        const proratedDifference = (newDailyCost - currentDailyCost) * daysRemaining;

        return Math.max(0, Math.round(proratedDifference * 100) / 100); // Redondear a 2 decimales
    }

    /**
     * Crear pago para upgrade
     */
    async _createUpgradePayment(userId, subscriptionId, amount, newPlan, transaction) {
        // Crear registro de pago
        const payment = await Payment.create({
            userId,
            paymentType: 'subscription',
            referenceId: subscriptionId,
            amount,
            currency: newPlan.currency,
            paymentMethod: 'checkout',
            status: 'pending',
            metadata: {
                upgradeType: 'plan_upgrade',
                targetPlanId: newPlan.id,
                originalSubscriptionId: subscriptionId
            }
        }, { transaction });

        // Crear preferencia de Mercado Pago
        let preference;
        try {
            const paymentService = await import('./paymentService.js');
            preference = await paymentService.default.createUpgradePreference(
                userId,
                newPlan.id,
                subscriptionId,
                amount
            );

            // Actualizar payment con datos de MP
            await payment.update({
                externalPaymentId: preference.externalReference,
                metadata: {
                    ...payment.metadata,
                    preferenceId: preference.preferenceId
                }
            }, { transaction });

        } catch (error) {
            console.error('Error creating upgrade preference:', error);
            // Fallback para desarrollo
            preference = {
                preferenceId: `upgrade-${subscriptionId}-${Date.now()}`,
                initPoint: 'https://www.mercadopago.com.ar/checkout/test',
                externalReference: `upgrade_${subscriptionId}`
            };
        }

        return {
            subscriptionId,
            planName: newPlan.name,
            upgradeType: 'paid',
            amount,
            currency: newPlan.currency,
            preferenceId: preference.preferenceId,
            initPoint: preference.initPoint,
            externalReference: preference.externalReference,
            message: 'Upgrade payment created successfully'
        };
    }

    /**
     * Procesar upgrade después de pago aprobado
     */
    async processUpgradePayment(paymentData) {
        const { originalSubscriptionId, targetPlanId } = paymentData.metadata;

        const transaction = await dbManager.sequelize.transaction();

        try {
            // Actualizar suscripción al nuevo plan
            const subscription = await UserSubscription.findByPk(originalSubscriptionId, {
                transaction
            });

            if (!subscription) {
                throw new Error('Original subscription not found');
            }

            await subscription.update({
                planId: targetPlanId
            }, { transaction });

            // Obtener el nuevo plan para saber su key
            const newPlan = await SubscriptionPlan.findByPk(targetPlanId, { transaction });

            // Actualizar planActual del usuario
            const user = await User.findByPk(subscription.userId, { transaction });
            if (user && newPlan) {
                await user.update({
                    planActual: newPlan.key
                }, { transaction });
            }

            // Marcar pago como completado
            await Payment.update(
                { status: 'approved' },
                {
                    where: {
                        referenceId: originalSubscriptionId,
                        paymentType: 'subscription',
                        status: 'pending'
                    },
                    transaction
                }
            );

            await transaction.commit();
            return { success: true, subscriptionId: originalSubscriptionId };

        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Cancelar suscripción y cambiar a plan gratuito inmediatamente
     */
    async cancelSubscription(userId) {
        const subscription = await UserSubscription.findOne({
            where: {
                userId,
                status: 'active',
                endDate: { [Op.gte]: new Date() }
            },
            include: [{
                model: SubscriptionPlan,
                as: 'plan'
            }]
        });

        if (!subscription) {
            throw new Error('No active subscription found');
        }

        // No permitir cancelar plan gratuito
        if (subscription.plan.key === 'free') {
            throw new Error('Free plan cannot be cancelled');
        }

        // Cancelar preapproval en MercadoPago
        await this._cancelPreapproval(userId, subscription.id);

        // Cancelar suscripción actual
        await subscription.update({
            status: 'cancelled',
            cancelledAt: new Date()
        });

        // Asignar plan gratuito inmediatamente
        await this._assignFreePlan(userId);

        // Obtener plan gratuito para respuesta
        const freePlan = await SubscriptionPlan.findOne({
            where: { key: 'free', isActive: true }
        });

        return {
            message: 'Subscription cancelled successfully. Free plan activated immediately.',
            cancelledAt: subscription.cancelledAt,
            previousPlan: {
                id: subscription.plan.id,
                name: subscription.plan.name,
                key: subscription.plan.key
            },
            currentPlan: freePlan ? {
                id: freePlan.id,
                name: freePlan.name,
                key: freePlan.key
            } : null
        };
    }

    /**
     * Verificar suscripciones expiradas con período de gracia de 7 días
     */
    async checkExpiredSubscriptions() {
        const now = new Date();
        const gracePeriodEnd = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 días atrás

        // Buscar suscripciones que vencieron hace más de 7 días
        const expiredSubscriptions = await UserSubscription.findAll({
            where: {
                status: 'active',
                endDate: { [Op.lt]: gracePeriodEnd } // Vencidas hace más de 7 días
            },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'email', 'firstName']
            }]
        });

        let assignedFreeCount = 0;

        for (const subscription of expiredSubscriptions) {
            await subscription.update({ status: 'expired' });

            // Asignar plan gratuito después del período de gracia
            await this._assignFreePlan(subscription.userId);
            assignedFreeCount++;

            if (process.env.NODE_ENV === 'development') {
                console.log(`❌ [SUBSCRIPTION] Expired after grace period (7 days) and assigned free plan:`, {
                    userId: subscription.userId,
                    email: subscription.user?.email,
                    endDate: subscription.endDate,
                    daysExpired: Math.floor((now - new Date(subscription.endDate)) / (1000 * 60 * 60 * 24)),
                    wasCancelled: !!subscription.cancelledAt
                });
            }
        }

        return {
            expired: expiredSubscriptions.length,
            assignedToFree: assignedFreeCount
        };
    }

    /**
     * Asignar plan gratuito a usuario
     */
    async _assignFreePlan(userId) {
        const freePlan = await SubscriptionPlan.findOne({
            where: { key: 'free', isActive: true }
        });

        if (!freePlan) {
            console.error('Free plan not found');
            return;
        }

        // Cancelar todas las suscripciones activas anteriores
        await UserSubscription.update(
            { status: 'cancelled', cancelledAt: new Date() },
            {
                where: {
                    userId,
                    status: 'active'
                }
            }
        );

        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + freePlan.durationDays);

        await UserSubscription.create({
            userId,
            planId: freePlan.id,
            status: 'active',
            startDate,
            endDate,
            autoRenew: true
        });

        // Actualizar planPaymentDate y planActual del usuario
        const user = await User.findByPk(userId);
        if (user) {
            await user.update({
                planPaymentDate: startDate,
                planActual: freePlan.key
            });
        }
    }

    // ========== ADMIN METHODS ==========

    /**
     * Crear plan (admin)
     */
    async createPlan(planData) {
        const { name, key, price, currency, durationDays, priority, features } = planData;

        // Verificar que el key no exista
        const existingPlan = await SubscriptionPlan.findOne({ where: { key } });
        if (existingPlan) {
            throw new Error('Plan key already exists');
        }

        const plan = await SubscriptionPlan.create({
            name,
            key,
            price,
            currency: currency || 'ARS',
            durationDays,
            priority: priority || 0,
            features: features || {},
            isActive: true
        });

        // Limpiar cache de niveles
        clearPlanLevelsCache();

        return plan;
    }

    /**
     * Actualizar plan (admin)
     */
    async updatePlan(planId, updateData) {
        const plan = await SubscriptionPlan.findByPk(planId);

        if (!plan) {
            throw new Error('Plan not found');
        }

        // Validar previousPrice si se proporciona
        if (updateData.previousPrice !== undefined) {
            const currentPrice = updateData.price || plan.price;
            if (updateData.previousPrice !== null && parseFloat(updateData.previousPrice) < parseFloat(currentPrice)) {
                throw new Error('Previous price cannot be lower than current price');
            }
        }

        // Procesar features con nueva estructura
        if (updateData.features) {
            updateData.features = this._processFeatures(updateData.features);
        }

        await plan.update(updateData);

        // Limpiar cache de niveles
        clearPlanLevelsCache();

        return plan;
    }

    /**
     * Desactivar plan (admin)
     */
    async deactivatePlan(planId) {
        const plan = await SubscriptionPlan.findByPk(planId);

        if (!plan) {
            throw new Error('Plan not found');
        }

        await plan.update({ isActive: false });

        // Limpiar cache de niveles
        clearPlanLevelsCache();

        return { message: 'Plan deactivated successfully' };
    }

    /**
     * Listar todos los planes (admin)
     */
    async getAllPlans(includeInactive = false) {
        const where = includeInactive ? {} : { isActive: true };

        const plans = await SubscriptionPlan.findAll({
            where,
            order: [['priority', 'ASC']]
        });

        return plans;
    }

    /**
     * Listar planes activos (público)
     */
    async getActivePlans() {
        const plans = await SubscriptionPlan.findAll({
            where: { isActive: true },
            attributes: ['id', 'name', 'key', 'price', 'previousPrice', 'currency', 'durationDays', 'features'],
            order: [['priority', 'ASC']]
        });

        return plans;
    }

    /**
     * Obtener detalle de plan
     */
    async getPlanById(planId) {
        const plan = await SubscriptionPlan.findOne({
            where: { id: planId, isActive: true }
        });

        if (!plan) {
            throw new Error('Plan not found');
        }

        return plan;
    }

    /**
     * Procesar features para soportar estructura con enabled y text
     */
    _processFeatures(features) {
        const processedFeatures = {};

        for (const [key, value] of Object.entries(features)) {
            if (typeof value === 'boolean') {
                // Formato anterior: solo boolean
                processedFeatures[key] = {
                    enabled: value,
                    text: this._getDefaultFeatureText(key)
                };
            } else if (typeof value === 'object' && value !== null) {
                // Formato nuevo: objeto con enabled y text
                processedFeatures[key] = {
                    enabled: value.enabled !== undefined ? value.enabled : true,
                    text: value.text || this._getDefaultFeatureText(key)
                };
            } else {
                // Otros tipos: convertir a string como texto
                processedFeatures[key] = {
                    enabled: true,
                    text: String(value)
                };
            }
        }

        return processedFeatures;
    }

    /**
     * Obtener texto por defecto para features
     */
    _getDefaultFeatureText(featureKey) {
        const defaultTexts = {
            maxAds: 'Anuncios ilimitados',
            adDuration: 'Duración extendida de anuncios',
            premiumAds: 'Anuncios premium destacados',
            fullProfile: 'Perfil completo y personalizable',
            advancedTools: 'Herramientas avanzadas de gestión',
            premiumEvents: 'Acceso a eventos premium',
            eventDiscounts: 'Descuentos especiales en eventos',
            fileVersioning: 'Control de versiones de archivos',
            unlimitedFiles: 'Almacenamiento ilimitado de archivos',
            bonusConsultancy: 'Consultoría especializada incluida',
            accessCommunities: 'Acceso completo a comunidades',
            networkingReports: 'Reportes avanzados de networking',
            unlimitedMessages: 'Mensajería ilimitada',
            accessPersonalInfo: 'Acceso a información personal de contactos'
        };

        return defaultTexts[featureKey] || 'Funcionalidad premium';
    }
}

export default new SubscriptionService();
