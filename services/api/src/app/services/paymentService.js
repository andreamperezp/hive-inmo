import dbManager from '../../database/manager.js';
const { Payment, PaymentProof, UserSubscription, SubscriptionPlan, User, AdPayment } = dbManager.models;
import { Op } from 'sequelize';
import uploadToS3 from '../middlewares/uploadToS3.js';
import subscriptionService from './subscriptionService.js';
import notificationService from './notificationService.js';
import { preferenceClient, paymentClient, merchantOrderClient, preApprovalClient, MP_CONFIG, IS_SANDBOX } from '../config/mercadoPago.js';

class PaymentService {
    /**
     * Crear pago por transferencia
     */
    async createTransferPayment(userId, paymentType, referenceId, amount, currency = 'ARS') {
        // Verificar que no exista pago pendiente para la misma referencia
        const existingPayment = await Payment.findOne({
            where: {
                userId,
                referenceId,
                paymentType,
                status: 'pending'
            }
        });

        if (existingPayment) {
            throw new Error('Pending payment already exists for this reference');
        }

        // Crear pago
        const payment = await Payment.create({
            userId,
            paymentType,
            referenceId,
            amount,
            currency,
            paymentMethod: 'transfer',
            status: 'pending'
        });

        return {
            paymentId: payment.id,
            amount: payment.amount,
            currency: payment.currency,
            status: payment.status,
            message: 'Payment created. Please upload transfer proof.'
        };
    }

    /**
     * Subir comprobante de pago
     */
    async uploadProof(paymentId, userId, proofFile) {
        const payment = await Payment.findOne({
            where: { id: paymentId, userId }
        });

        if (!payment) {
            throw new Error('Payment not found');
        }

        if (payment.status !== 'pending') {
            throw new Error('Payment is not pending');
        }

        // Upload a S3
        const proofUrl = await uploadToS3('payment-proofs', proofFile, `${userId}-${paymentId}`);

        // Crear registro de comprobante
        await PaymentProof.create({
            paymentId,
            fileUrl: proofUrl
        });

        // Actualizar payment con URL
        await payment.update({ proofUrl });

        return {
            message: 'Proof uploaded successfully',
            proofUrl
        };
    }

    /**
     * Aprobar pago (admin)
     */
    async approvePayment(paymentId, adminId) {
        const payment = await Payment.findByPk(paymentId, {
            include: [{ model: User, as: 'user' }]
        });

        if (!payment) {
            throw new Error('Payment not found');
        }

        if (payment.status !== 'pending') {
            throw new Error('Payment is not pending');
        }

        // Actualizar estado del pago
        await payment.update({ status: 'approved' });

        // Actualizar comprobante con revisor
        const proof = await PaymentProof.findOne({ where: { paymentId } });
        if (proof) {
            await proof.update({
                reviewedBy: adminId,
                reviewedAt: new Date()
            });
        }

        // Procesar según tipo de pago
        if (payment.paymentType === 'subscription') {
            await subscriptionService.activateSubscription(payment.referenceId);
        } else if (payment.paymentType === 'ad_creation') {
            // Notificar a microservicio ADS
            await this._notifyAdsService(payment);
        }

        return {
            message: 'Payment approved successfully',
            paymentId: payment.id,
            type: payment.paymentType
        };
    }

    /**
     * Rechazar pago (admin)
     */
    async rejectPayment(paymentId, adminId, reason) {
        const payment = await Payment.findByPk(paymentId);

        if (!payment) {
            throw new Error('Payment not found');
        }

        if (payment.status !== 'pending') {
            throw new Error('Payment is not pending');
        }

        // Actualizar estado del pago
        await payment.update({
            status: 'rejected',
            metadata: { ...payment.metadata, rejectionReason: reason }
        });

        // Actualizar comprobante
        const proof = await PaymentProof.findOne({ where: { paymentId } });
        if (proof) {
            await proof.update({
                reviewedBy: adminId,
                reviewedAt: new Date(),
                rejectionReason: reason
            });
        }

        // Si es suscripción, cancelar
        if (payment.paymentType === 'subscription') {
            await UserSubscription.update(
                { status: 'cancelled' },
                { where: { id: payment.referenceId } }
            );
        }

        return {
            message: 'Payment rejected',
            reason
        };
    }

    /**
     * Obtener pagos pendientes (admin)
     */
    async getPendingPayments(page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        const { count, rows } = await Payment.findAndCountAll({
            where: { status: 'pending' },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'email', 'firstName', 'lastName']
                }
            ],
            order: [['created_at', 'ASC']],
            limit,
            offset
        });

        return {
            data: rows,
            pagination: {
                page,
                limit,
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Crear pago para anuncio (integración con ADS)
     */
    async createAdPayment(userId, adId, amount, adData = {}) {
        // Buscar suscripción existente del usuario
        const existingSubscription = await UserSubscription.findOne({
            where: { userId },
            order: [['created_at', 'DESC']]
        });

        if (!existingSubscription) {
            throw new Error('User must have an active subscription to create ads');
        }

        const payment = await Payment.create({
            userId,
            paymentType: 'ad_creation',
            referenceId: existingSubscription.id, // Usar suscripción (foreign key válida)
            amount,
            currency: 'ARS',
            paymentMethod: 'transfer',
            status: 'pending',
            metadata: {
                adData,
                adId, // Identificador único del anuncio
                isAdPayment: true
            }
        });

        return {
            paymentId: payment.id,
            amount: payment.amount,
            currency: payment.currency,
            status: payment.status,
            message: 'Payment created. Please upload transfer proof.'
        };
    }

    /**
     * Obtener estado de pago de anuncio
     */
    async getAdPaymentStatus(adId) {
        const payment = await Payment.findOne({
            where: {
                paymentType: 'ad_creation',
                'metadata.adId': adId
            },
            order: [['created_at', 'DESC']]
        });

        if (!payment) {
            return { status: 'not_found' };
        }

        return {
            paymentId: payment.id,
            status: payment.status,
            amount: payment.amount,
            currency: payment.currency,
            proofUrl: payment.proofUrl
        };
    }

    /**
     * Obtener historial de pagos del usuario
     */
    async getUserPayments(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        const { count, rows } = await Payment.findAndCountAll({
            where: { userId },
            order: [['created_at', 'DESC']],
            limit,
            offset
        });

        return {
            data: rows,
            pagination: {
                page,
                limit,
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Crear suscripción recurrente con Preapproval
     * NOTA: Usuario debe completar datos de tarjeta en el checkout de MercadoPago
     */
    async createPlanPreapproval(userId, planId, subscriptionId, payerEmail) {
        if (process.env.NODE_ENV === 'development') {
            console.log('💳 [PAYMENT-SERVICE] createPlanPreapproval llamado:', { userId, planId, subscriptionId });
        }

        if (!subscriptionId) {
            throw new Error('subscriptionId is required for plan payments');
        }

        const plan = await SubscriptionPlan.findByPk(planId);
        if (!plan) {
            throw new Error('Plan not found');
        }

        const subscription = await UserSubscription.findOne({
            where: { id: subscriptionId, userId }
        });

        if (!subscription) {
            throw new Error('Subscription not found or unauthorized');
        }

        const existingPayment = await Payment.findOne({
            where: {
                userId,
                referenceId: subscriptionId,
                paymentType: 'subscription',
                status: 'pending'
            }
        });

        if (existingPayment && existingPayment.metadata?.preapprovalId) {
            if (process.env.NODE_ENV === 'development') {
                console.log('♻️ [PAYMENT-SERVICE] Reutilizando preapproval existente:', existingPayment.metadata.preapprovalId);
            }
            return {
                preapprovalId: existingPayment.metadata.preapprovalId,
                initPoint: `https://www.mercadopago.com.ar/subscription/checkout?preapproval_id=${existingPayment.metadata.preapprovalId}`,
                externalReference: subscriptionId
            };
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('📝 [PAYMENT-SERVICE] External ref (subscriptionId):', subscriptionId);
        }

        const { getPayerEmail, getPreapprovalStartDate } = await import('../config/mercadoPago.js');
        const finalPayerEmail = getPayerEmail(payerEmail);
        const startDate = getPreapprovalStartDate();

        if (process.env.NODE_ENV === 'development') {
            console.log('📧 [PAYMENT] Email usado:', finalPayerEmail);
            console.log('⏰ [PAYMENT] start_date:', startDate);
        }

        const preapprovalData = {
            reason: `Suscripción ${plan.name}`,
            external_reference: subscriptionId,
            payer_email: finalPayerEmail,
            auto_recurring: {
                frequency: MP_CONFIG.PREAPPROVAL_CONFIG.frequency,
                frequency_type: MP_CONFIG.PREAPPROVAL_CONFIG.frequency_type,
                start_date: startDate,
                transaction_amount: parseFloat(plan.price),
                currency_id: plan.currency
            },
            back_url: MP_CONFIG.PAYMENT_REDIRECT_URLS.PLANS.success
        };

        if (process.env.NODE_ENV === 'development') {
            console.log('🔄 [PAYMENT-SERVICE] Creando preapproval MP...');
            console.log('📋 [PAYMENT-SERVICE] Datos:', JSON.stringify(preapprovalData, null, 2));
        }

        let preapproval;
        try {
            preapproval = await preApprovalClient.create({ body: preapprovalData });
        } catch (mpError) {
            console.error('❌ [PAYMENT-SERVICE] Error de MercadoPago:', {
                message: mpError.message,
                cause: mpError.cause,
                status: mpError.status,
                statusCode: mpError.statusCode
            });
            throw mpError;
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [PAYMENT-SERVICE] Preapproval creado:', {
                id: preapproval.id,
                init_point: preapproval.init_point,
                status: preapproval.status
            });
        }

        await Payment.create({
            userId,
            paymentType: 'subscription',
            referenceId: subscriptionId,
            amount: plan.price,
            currency: plan.currency,
            paymentMethod: 'preapproval',
            status: 'pending',
            externalPaymentId: subscriptionId, // Mismo que external_reference
            metadata: {
                preapprovalId: preapproval.id,
                planId: planId,
                userId: userId // Para tracking
            }
        });

        return {
            preapprovalId: preapproval.id,
            initPoint: preapproval.init_point,
            externalReference: subscriptionId
        };
    }

    /**
     * Crear preferencia MercadoPago para upgrade de plan
     */
    async createUpgradePreference(userId, newPlanId, subscriptionId, amount) {
        const plan = await SubscriptionPlan.findByPk(newPlanId);
        if (!plan) {
            throw new Error('Plan not found');
        }

        const externalRef = `upgrade_${subscriptionId}_${Date.now()}`;

        const preferenceData = {
            items: [{
                id: `upgrade_${plan.id}`,
                title: `Upgrade a ${plan.name}`,
                description: `Diferencia de upgrade a plan ${plan.name}`,
                quantity: 1,
                currency_id: plan.currency,
                unit_price: parseFloat(amount)
            }],
            back_urls: {
                success: MP_CONFIG.PAYMENT_REDIRECT_URLS.PLANS.success,
                failure: MP_CONFIG.PAYMENT_REDIRECT_URLS.PLANS.failure,
                pending: MP_CONFIG.PAYMENT_REDIRECT_URLS.PLANS.pending
            },
            auto_return: "approved",
            external_reference: externalRef,
            notification_url: MP_CONFIG.WEBHOOK_URL
        };

        const preference = await preferenceClient.create({ body: preferenceData });

        // Determinar initPoint según entorno (detectado automáticamente del token)
        const initPoint = IS_SANDBOX ?
            (preference.sandbox_init_point || preference.init_point) :
            preference.init_point;

        return {
            preferenceId: preference.id,
            initPoint,
            externalReference: externalRef
        };
    }

    /**
     * Crear preferencia MercadoPago para anuncio
     */
    async createAdPreference(userId, adId, amount, adData = {}) {
        // Verificar si ya existe un pago pendiente para este anuncio específico
        const existingAdPayment = await AdPayment.findOne({
            where: {
                userId,
                adsServiceId: adId,
                status: 'pending'
            }
        });

        if (existingAdPayment) {
            const externalRef = `ad_${adId}_${existingAdPayment.id}`;
            return {
                preferenceId: existingAdPayment.mercadoPagoId,
                initPoint: `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=${existingAdPayment.mercadoPagoId}`,
                externalReference: externalRef
            };
        }

        const externalRef = `ad_${adId}_${Date.now()}`;

        const user = await User.findByPk(userId);

        // Usar helper de configuración para email
        const { getPayerEmail } = await import('../config/mercadoPago.js');
        const payerEmail = getPayerEmail(user?.email);

        const preferenceData = {
            items: [{
                id: `ad_${adId}`,
                title: adData.title || 'Anuncio Publicitario',
                description: `Pago de anuncio - ${adData.title || 'Anuncio'}`,
                quantity: 1,
                currency_id: 'ARS',
                unit_price: parseFloat(amount)
            }],
            payer: {
                email: payerEmail
            },
            back_urls: {
                success: MP_CONFIG.PAYMENT_REDIRECT_URLS.ADS.success,
                failure: MP_CONFIG.PAYMENT_REDIRECT_URLS.ADS.failure,
                pending: MP_CONFIG.PAYMENT_REDIRECT_URLS.ADS.pending
            },
            auto_return: MP_CONFIG.PREFERENCE_CONFIG.auto_return,
            external_reference: externalRef,
            notification_url: MP_CONFIG.WEBHOOK_URL,
            payment_methods: {
                installments: MP_CONFIG.PREFERENCE_CONFIG.installments
            }
        };

        const preference = await preferenceClient.create({ body: preferenceData });
        if (process.env.NODE_ENV === 'development') {
            console.log('📤 [PAYMENT-SERVICE] Preferencia creada:', { id: preference.id, initPoint: preference.init_point, sandboxLimit: preference.sandbox_init_point });
        }

        await AdPayment.create({
            userId,
            title: adData.title || 'Anuncio Publicitario',
            description: adData.description || `Pago de anuncio - ${adData.title || 'Anuncio'}`,
            duration: adData.duration || 15,
            totalPrice: amount,
            currency: 'ARS',
            status: 'pending',
            mercadoPagoId: preference.id,
            adsServiceId: adId
        });

        // Determinar initPoint según entorno (detectado automáticamente del token)
        const initPoint = IS_SANDBOX ?
            (preference.sandbox_init_point || preference.init_point) :
            preference.init_point;

        return {
            preferenceId: preference.id,
            initPoint,
            externalReference: externalRef
        };
    }

    /**
     * Procesar webhook de MercadoPago
     */
    async processWebhook(payload) {
        // Manejar diferentes formatos de webhook
        let type, dataId;

        if (payload.type && payload.data) {
            type = payload.type;
            dataId = payload.data.id;
        } else if (payload.topic && payload.resource) {
            type = payload.topic;
            // Si resource es URL, extraer ID; si es string directo, usar como ID
            const resourceMatch = payload.resource.match(/\/(\d+)$/);
            dataId = resourceMatch ? resourceMatch[1] : payload.resource;
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('📝 [WEBHOOK] Procesando payload:', { type, dataId, action: payload.action, id: payload.id });
        }

        if (type === 'preapproval' || type === 'subscription_preapproval' || type === 'subscription_authorized_payment') {
            return await this.processPreapprovalWebhook(dataId);
        }

        if (type === 'payment') {
            try {
                if (process.env.NODE_ENV === 'development') {
                    console.log('🔍 [WEBHOOK] Consultando pago en MercadoPago:', dataId);
                }
                const paymentData = await paymentClient.get({ id: dataId });
                const { status, external_reference, transaction_amount, status_detail, preapproval_id } = paymentData;

                if (process.env.NODE_ENV === 'development') {
                    console.log('📊 [WEBHOOK] Datos del pago:', {
                        id: dataId,
                        status,
                        external_reference,
                        transaction_amount,
                        status_detail,
                        preapproval_id
                    });
                }

                if (preapproval_id && status === 'approved') {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('🔄 [WEBHOOK] Cobro recurrente detectado, extendiendo suscripción...');
                    }
                    return await this._processRecurringPayment(preapproval_id, dataId, transaction_amount);
                }

                if (external_reference?.startsWith('plan_')) {
                    return await this._processPlanPayment(external_reference, status, transaction_amount, dataId);
                } else if (external_reference?.startsWith('upgrade_')) {
                    return await this._processUpgradePayment(external_reference, status, transaction_amount, dataId);
                } else if (external_reference?.startsWith('ad_')) {
                    return await this._processAdPayment(external_reference, status, transaction_amount, dataId);
                } else if (external_reference?.startsWith('sub_')) {
                    return await this._processSubscriptionPayment(external_reference, status, transaction_amount, dataId);
                }
            } catch (error) {
                throw error;
            }
        } else if (type === 'merchant_order') {
            try {
                if (process.env.NODE_ENV === 'development') {
                    console.log('🔍 [WEBHOOK] Procesando merchant order:', dataId);
                }

                const merchantOrder = await merchantOrderClient.get({ merchantOrderId: dataId });
                if (process.env.NODE_ENV === 'development') {
                    console.log('📊 [WEBHOOK] Merchant order obtenida:', merchantOrder);
                }

                if (merchantOrder.payments && merchantOrder.payments.length > 0) {
                    for (const payment of merchantOrder.payments) {
                        const paymentData = await paymentClient.get({ id: payment.id });
                        const { status, external_reference, transaction_amount } = paymentData;

                        if (process.env.NODE_ENV === 'development') {
                            console.log('📊 [WEBHOOK] Procesando pago de merchant order:', {
                                paymentId: payment.id,
                                status,
                                external_reference
                            });
                        }

                        if (external_reference) {
                            if (external_reference.startsWith('plan_')) {
                                await this._processPlanPayment(external_reference, status, transaction_amount, payment.id);
                            } else if (external_reference.startsWith('upgrade_')) {
                                await this._processUpgradePayment(external_reference, status, transaction_amount, payment.id);
                            } else if (external_reference.startsWith('ad_')) {
                                await this._processAdPayment(external_reference, status, transaction_amount, payment.id);
                            } else if (external_reference.startsWith('sub_')) {
                                await this._processSubscriptionPayment(external_reference, status, transaction_amount, payment.id);
                            }
                        }
                    }
                } else {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('⏳ [WEBHOOK] Merchant order sin pagos aún:', {
                            orderId: dataId,
                            status: merchantOrder.order_status,
                            external_reference: merchantOrder.external_reference
                        });
                    }
                }

                return { message: 'Merchant order processed successfully' };
            } catch (error) {
                console.error('❌ [WEBHOOK] Error procesando merchant order:', error);

                if (error.code === 'caller_collector_mismatch') {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('⚠️ [WEBHOOK] Error de autorización MP (normal en sandbox)');
                    }
                } else {
                    console.error('❌ [WEBHOOK] Error inesperado:', error.message);
                }

                if (process.env.NODE_ENV === 'development') {
                    console.log('🔄 [WEBHOOK] Delegando al fallback debido a error');
                }
                return { message: 'Merchant order delegated to fallback due to error' };
            }
        }


        if (process.env.NODE_ENV === 'development') {
            console.log('⚠️ [WEBHOOK] Tipo no soportado:', type);
        }
        return { message: 'Webhook processed' };
    }

    /**
     * Procesar webhook de preapproval
     */
    async processPreapprovalWebhook(preapprovalId) {
        if (process.env.NODE_ENV === 'development') {
            console.log('🔔 [PREAPPROVAL-WEBHOOK] Iniciando procesamiento:', preapprovalId);
            console.log('🔄 [PREAPPROVAL-WEBHOOK] Consultando preapproval en MercadoPago...');
        }
        const preapproval = await preApprovalClient.get({ id: preapprovalId });
        if (process.env.NODE_ENV === 'development') {
            console.log('📊 [PREAPPROVAL-WEBHOOK] Datos recibidos:', {
                id: preapproval.id,
                status: preapproval.status,
                external_reference: preapproval.external_reference,
                transaction_amount: preapproval.auto_recurring?.transaction_amount,
                payer_id: preapproval.payer_id,
                next_payment_date: preapproval.next_payment_date
            });
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('🔍 [PREAPPROVAL-WEBHOOK] Buscando payment en BD con external_reference:', preapproval.external_reference);
        }
        const payment = await Payment.findOne({
            where: { externalPaymentId: preapproval.external_reference }
        });

        if (!payment) {
            console.error('❌ [PREAPPROVAL-WEBHOOK] Payment no encontrado para external_reference:', preapproval.external_reference);
            throw new Error('Payment not found');
        }

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [PREAPPROVAL-WEBHOOK] Payment encontrado:', {
                paymentId: payment.id,
                userId: payment.userId,
                referenceId: payment.referenceId,
                currentStatus: payment.status,
                currentAmount: payment.amount
            });
        }

        const newAmount = preapproval.auto_recurring?.transaction_amount;
        const hasPendingChange = payment.metadata?.pendingConfirmation && payment.metadata?.targetPlanId;

        if (hasPendingChange && preapproval.status === 'authorized') {
            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [PREAPPROVAL-WEBHOOK] Cambio de plan pendiente detectado, aplicando...');
            }

            const targetPlanId = payment.metadata.targetPlanId;
            const subscription = await UserSubscription.findByPk(payment.referenceId);

            if (subscription) {
                const oldPlan = await SubscriptionPlan.findByPk(subscription.planId);
                const newPlan = await SubscriptionPlan.findByPk(targetPlanId);

                if (newPlan) {
                    await subscription.update({ planId: targetPlanId });

                    const user = await User.findByPk(payment.userId);
                    if (user) {
                        await user.update({ planActual: newPlan.key });
                    }

                    await payment.update({
                        metadata: {
                            ...payment.metadata,
                            pendingConfirmation: false,
                            confirmedAt: new Date().toISOString()
                        }
                    });

                    if (process.env.NODE_ENV === 'development') {
                        console.log('✅ [PREAPPROVAL-WEBHOOK] Plan actualizado:', {
                            oldPlan: oldPlan?.name,
                            newPlan: newPlan.name
                        });
                    }

                    if (payment.metadata.upgradeType !== 'card_change') {
                        const isUpgrade = newPlan.priority > (oldPlan?.priority || 0);
                        if (isUpgrade) {
                            await notificationService.paymentSubscriptionUpgrade(
                                payment.userId,
                                oldPlan?.name || 'Plan anterior',
                                newPlan.name,
                                newPlan.price,
                                newPlan.currency
                            );
                        } else {
                            await notificationService.paymentSubscriptionDowngrade(
                                payment.userId,
                                oldPlan?.name || 'Plan anterior',
                                newPlan.name
                            );
                        }
                    }

                    return { message: 'Plan change confirmed and applied successfully' };
                }
            }
        }

        if (newAmount && parseFloat(newAmount) !== parseFloat(payment.amount)) {
            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [PREAPPROVAL-WEBHOOK] Cambio de precio detectado:', {
                    oldAmount: payment.amount,
                    newAmount
                });
            }

            await payment.update({ amount: newAmount });

            const newPlan = await SubscriptionPlan.findOne({
                where: { price: newAmount, isActive: true }
            });

            if (newPlan) {
                const subscription = await UserSubscription.findByPk(payment.referenceId);
                if (subscription && subscription.planId !== newPlan.id) {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('🔄 [PREAPPROVAL-WEBHOOK] Actualizando plan de suscripción:', {
                            oldPlanId: subscription.planId,
                            newPlanId: newPlan.id
                        });
                    }
                    await subscription.update({ planId: newPlan.id });

                    const user = await User.findByPk(payment.userId);
                    if (user) {
                        await user.update({ planActual: newPlan.key });
                    }
                }
            }

            return { message: 'Preapproval price updated successfully' };
        }

        if (preapproval.status === 'authorized') {
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [PREAPPROVAL-WEBHOOK] Status AUTHORIZED - Activando suscripción...');
            }

            await payment.update({
                status: 'approved',
                metadata: { ...payment.metadata, preapprovalId }
            });
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [PREAPPROVAL-WEBHOOK] Payment actualizado a approved');
            }

            const previousActivePayment = await Payment.findOne({
                where: {
                    userId: payment.userId,
                    paymentType: 'subscription',
                    status: 'approved',
                    id: { [Op.ne]: payment.id }
                },
                order: [['created_at', 'DESC']]
            });

            if (previousActivePayment?.metadata?.preapprovalId) {
                if (process.env.NODE_ENV === 'development') {
                    console.log('🔄 [PREAPPROVAL-WEBHOOK] Cancelando preapproval anterior:', previousActivePayment.metadata.preapprovalId);
                }
                try {
                    await preApprovalClient.update({
                        id: previousActivePayment.metadata.preapprovalId,
                        body: { status: 'cancelled' }
                    });
                    if (process.env.NODE_ENV === 'development') {
                        console.log('✅ [PREAPPROVAL-WEBHOOK] Preapproval anterior cancelado en MP');
                    }
                } catch (mpError) {
                    console.warn('⚠️ [PREAPPROVAL-WEBHOOK] Error cancelando preapproval anterior:', mpError.message);
                }
            }

            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 [PREAPPROVAL-WEBHOOK] Llamando activateSubscription con subscriptionId:', payment.referenceId);
            }
            await subscriptionService.activateSubscription(payment.referenceId);
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [PREAPPROVAL-WEBHOOK] Suscripción activada exitosamente');
            }

            const subscription = await UserSubscription.findByPk(payment.referenceId, {
                include: [{ model: SubscriptionPlan, as: 'plan' }]
            });
            if (subscription && subscription.plan) {
                await notificationService.paymentSubscriptionApproved(
                    payment.userId,
                    subscription.plan.name,
                    payment.amount,
                    payment.currency
                );
            }

            return { message: 'Subscription activated successfully' };
        } else if (['cancelled', 'paused'].includes(preapproval.status)) {
            if (process.env.NODE_ENV === 'development') {
                console.log('⚠️ [PREAPPROVAL-WEBHOOK] Status:', preapproval.status, '- Verificando razón de cancelación...');
            }

            const pendingSubscription = await UserSubscription.findOne({
                where: {
                    userId: payment.userId,
                    status: 'pending',
                    id: { [Op.ne]: payment.referenceId } // Diferente a la actual
                },
                order: [['created_at', 'DESC']]
            });

            if (pendingSubscription) {
                if (process.env.NODE_ENV === 'development') {
                    console.log('🔄 [PREAPPROVAL-WEBHOOK] Upgrade/downgrade detectado - NO asignar plan gratuito');
                    console.log('✅ [PREAPPROVAL-WEBHOOK] Plan actual se mantiene hasta confirmar nuevo pago');
                }
                await payment.update({ status: 'rejected' });
                return { message: 'Preapproval cancelled as part of plan change' };
            }

            const isFundsFailure =
                preapproval.reason === 'insufficient_amount' ||
                preapproval.status_detail === 'payment_failed' ||
                (preapproval.summarized?.charged_quantity === 0 &&
                    preapproval.summarized?.pending_charge_quantity > 0);

            const isUserCancellation =
                preapproval.reason === 'user_cancellation' ||
                preapproval.status_detail === 'cancelled_by_payer' ||
                (preapproval.status === 'cancelled' && !isFundsFailure);

            if (process.env.NODE_ENV === 'development') {
                if (isFundsFailure) {
                    console.log('💰 [PREAPPROVAL-WEBHOOK] Cancelación por falta de fondos detectada');
                } else if (isUserCancellation) {
                    console.log('👤 [PREAPPROVAL-WEBHOOK] Cancelación manual del usuario detectada');
                } else {
                    console.log('⚠️ [PREAPPROVAL-WEBHOOK] Cancelación por MercadoPago (razón desconocida)');
                }
            }

            if (process.env.NODE_ENV === 'development') {
                console.log('⚠️ [PREAPPROVAL-WEBHOOK] Cancelación real - Procesando...');
            }
            await payment.update({
                status: 'rejected',
                metadata: {
                    ...payment.metadata,
                    cancelReason: isFundsFailure ? 'insufficient_funds' :
                        isUserCancellation ? 'user_cancellation' : 'cancelled_by_mp',
                    cancelledAt: new Date().toISOString()
                }
            });

            const subscription = await UserSubscription.findByPk(payment.referenceId, {
                include: [{ model: SubscriptionPlan, as: 'plan' }]
            });

            if (subscription) {
                const user = await User.findByPk(payment.userId);
                const shouldDowngrade = user && user.planActual !== 'free';

                if (shouldDowngrade || subscription.status === 'active') {
                    const oldPlanName = subscription.plan?.name || 'Plan anterior';

                    if (!['cancelled', 'expired'].includes(subscription.status)) {
                        await subscription.update({
                            status: 'cancelled',
                            cancelledAt: new Date()
                        });
                    }

                    if (shouldDowngrade) {
                        if (process.env.NODE_ENV === 'development') {
                            console.log('🆓 [PREAPPROVAL-WEBHOOK] Asignando plan gratuito al usuario...');
                        }
                        await subscriptionService._assignFreePlan(payment.userId);
                        if (process.env.NODE_ENV === 'development') {
                            console.log('✅ [PREAPPROVAL-WEBHOOK] Plan gratuito asignado');
                        }
                    }
                }
            }

            if (process.env.NODE_ENV === 'development') {
                console.log('✅ [PREAPPROVAL-WEBHOOK] Suscripción cancelada y plan gratuito asignado');
            }
        } else {
            if (process.env.NODE_ENV === 'development') {
                console.log('ℹ️ [PREAPPROVAL-WEBHOOK] Status no procesado:', preapproval.status);
            }
        }

        return { message: 'Preapproval status updated' };
    }

    /**
     * Procesar pago de plan (compatibilidad)
     */
    async _processPlanPayment(externalRef, status, amount, mpPaymentId) {
        const payment = await Payment.findOne({
            where: { externalPaymentId: externalRef }
        });

        if (!payment) {
            throw new Error('Payment not found');
        }

        if (status === 'approved') {
            await payment.update({
                status: 'approved',
                metadata: { ...payment.metadata, mpPaymentId }
            });

            await subscriptionService.activateSubscription(payment.referenceId);

            // Notificar al usuario
            const subscription = await UserSubscription.findByPk(payment.referenceId, {
                include: [{ model: SubscriptionPlan, as: 'plan' }]
            });
            if (subscription) {
                await notificationService.paymentSubscriptionApproved(
                    payment.userId,
                    subscription.plan.name,
                    amount,
                    payment.currency
                );
            }

            return { message: 'Plan activated successfully' };
        } else if (status === 'refunded') {
            // Devolución de dinero - cancelar suscripción
            await payment.update({ status: 'refunded' });

            const subscription = await UserSubscription.findByPk(payment.referenceId);
            if (subscription) {
                await subscription.update({
                    status: 'cancelled',
                    cancelledAt: new Date()
                });
            }
            return { message: 'Payment refunded, subscription cancelled' };
        } else if (['rejected', 'cancelled'].includes(status)) {
            console.log('❌ [WEBHOOK] Pago rechazado/cancelado:', { externalRef, status, mpPaymentId });
            await payment.update({
                status: 'rejected',
                metadata: { ...payment.metadata, mpPaymentId, failureReason: status }
            });

            // Cancelar suscripción pendiente
            const subscription = await UserSubscription.findByPk(payment.referenceId);
            if (subscription && subscription.status === 'pending') {
                await subscription.update({
                    status: 'cancelled',
                    cancelledAt: new Date()
                });
                console.log('⚠️ [WEBHOOK] Suscripción pendiente cancelada por pago fallido');
            }

            // Notificar al usuario del fallo
            await notificationService.paymentFailed(
                payment.userId,
                'subscription',
                status === 'rejected' ? 'Payment rejected' : 'Payment cancelled'
            );
        }

        return { message: 'Payment status updated' };
    }

    /**
     * Procesar pago de upgrade
     */
    async _processUpgradePayment(externalRef, status, amount, mpPaymentId) {
        const payment = await Payment.findOne({
            where: { externalPaymentId: externalRef }
        });

        if (!payment) {
            throw new Error('Upgrade payment not found');
        }

        if (status === 'approved') {
            await payment.update({
                status: 'approved',
                metadata: { ...payment.metadata, mpPaymentId }
            });

            // Procesar upgrade usando subscriptionService
            await subscriptionService.processUpgradePayment(payment.metadata);

            // Notificar al usuario
            const subscription = await UserSubscription.findByPk(payment.referenceId, {
                include: [{ model: SubscriptionPlan, as: 'plan' }]
            });
            if (subscription && payment.metadata?.oldPlanName) {
                await notificationService.paymentSubscriptionUpgrade(
                    payment.userId,
                    payment.metadata.oldPlanName,
                    subscription.plan.name,
                    amount,
                    payment.currency
                );
            }

            return { message: 'Upgrade processed successfully' };
        } else if (['rejected', 'cancelled'].includes(status)) {
            console.log('❌ [WEBHOOK] Upgrade rechazado/cancelado:', { externalRef, status, mpPaymentId });
            await payment.update({
                status: 'rejected',
                metadata: { ...payment.metadata, mpPaymentId, failureReason: status }
            });
        }

        return { message: 'Upgrade payment status updated' };
    }

    /**
     * Procesar pago de anuncio
     */
    async _processAdPayment(externalRef, status, amount, mpPaymentId) {
        const [_, adId] = externalRef.split('_');

        const adPayment = await AdPayment.findOne({
            where: { adsServiceId: adId }
        });

        if (!adPayment) {
            console.error('❌ [WEBHOOK-ADS] AdPayment no encontrado en BD:', { adsServiceId: adId });
            throw new Error('Ad payment not found');
        }

        console.log('✅ [WEBHOOK-ADS] Payment encontrado:', { id: adPayment.id, currentStatus: adPayment.status, newStatus: status });

        if (status === 'approved') {
            await adPayment.update({
                status: 'approved',
                approvedAt: new Date()
            });

            await this._notifyAdsService(adPayment);

            // Notificar al usuario
            await notificationService.paymentAdApproved(
                adPayment.userId,
                adPayment.title,
                amount,
                adPayment.currency
            );

            return { message: 'Ad payment processed successfully' };
        } else if (['rejected', 'cancelled'].includes(status)) {
            console.log('❌ [WEBHOOK-ADS] Pago de anuncio rechazado:', { adId, status, mpPaymentId });
            await adPayment.update({
                status: 'rejected',
                rejectedAt: new Date()
            });
            // Notificar al microservicio ADS del fallo
            await this._notifyAdsService(adPayment);

            // Notificar al usuario del fallo
            await notificationService.paymentFailed(
                adPayment.userId,
                'ad',
                status === 'rejected' ? 'Payment rejected' : 'Payment cancelled'
            );
        }

        return { message: 'Ad payment status updated' };
    }

    /**
     * Procesar pago de suscripción (compatibilidad anterior)
     */
    async _processSubscriptionPayment(externalRef, status, amount, mpPaymentId) {
        const subscriptionId = externalRef.replace('sub_', '');

        if (status === 'approved') {
            await subscriptionService.activateSubscription(subscriptionId);

            return { message: 'Subscription activated successfully' };
        } else if (['rejected', 'cancelled'].includes(status)) {
            // Actualizar estado de suscripción
            const subscription = await UserSubscription.findByPk(subscriptionId);
            if (subscription) {
                await subscription.update({ status: 'cancelled' });
            }
        }

        return { message: 'Subscription payment status updated' };
    }

    /**
     * Procesar cobro recurrente de suscripción
     */
    async _processRecurringPayment(preapprovalId, mpPaymentId, amount) {
        if (process.env.NODE_ENV === 'development') {
            console.log('💳 [RECURRING] Procesando cobro recurrente:', { preapprovalId, mpPaymentId, amount });
        }

        const payment = await Payment.findOne({
            where: {
                paymentType: 'subscription',
                status: 'approved'
            },
            include: [{
                model: UserSubscription,
                as: 'subscription',
                where: { status: 'active' }
            }]
        });

        if (!payment?.metadata?.preapprovalId || payment.metadata.preapprovalId !== preapprovalId) {
            // Buscar por metadata
            const payments = await Payment.findAll({
                where: {
                    paymentType: 'subscription',
                    status: 'approved'
                }
            });

            const matchingPayment = payments.find(p => p.metadata?.preapprovalId === preapprovalId);
            if (!matchingPayment) {
                console.error('❌ [RECURRING] Payment no encontrado para preapprovalId:', preapprovalId);
                return { message: 'Payment not found' };
            }
        }

        const subscription = await UserSubscription.findByPk(payment.referenceId, {
            include: [{ model: SubscriptionPlan, as: 'plan' }]
        });

        if (!subscription) {
            console.error('❌ [RECURRING] Suscripción no encontrada:', payment.referenceId);
            return { message: 'Subscription not found' };
        }

        // Extender suscripción por el período del plan
        const newEndDate = new Date(subscription.endDate);
        newEndDate.setDate(newEndDate.getDate() + subscription.plan.durationDays);

        await subscription.update({ endDate: newEndDate });

        if (process.env.NODE_ENV === 'development') {
            console.log('✅ [RECURRING] Suscripción extendida:', {
                subscriptionId: subscription.id,
                oldEndDate: subscription.endDate,
                newEndDate,
                amount
            });
        }

        return { message: 'Subscription renewed successfully' };
    }

    /**
     * Buscar suscripciones en MercadoPago
     */
    async searchSubscriptionsInMP(filters = {}) {
        try {
            const params = {};

            if (filters.payerId) params.payer_id = filters.payerId;
            if (filters.payerEmail) params.payer_email = filters.payerEmail;
            if (filters.status) params.status = filters.status;

            if (filters.status) params.status = filters.status;

            if (process.env.NODE_ENV === 'development') {
                console.log('🔍 [MP-SEARCH] Buscando suscripciones:', params);
            }

            const response = await preApprovalClient.search({
                options: params
            });

            if (process.env.NODE_ENV === 'development') {
                console.log('📊 [MP-SEARCH] Resultados:', {
                    total: response.paging?.total || 0,
                    results: response.results?.length || 0
                });
            }

            return response;
        } catch (error) {
            console.error('❌ [MP-SEARCH] Error buscando suscripciones:', error);
            throw error;
        }
    }

    /**
     * Verificar estado de suscripción en MercadoPago
     */
    async checkSubscriptionStatusInMP(preapprovalId) {
        try {
            const preapproval = await preApprovalClient.get({ id: preapprovalId });

            return {
                id: preapproval.id,
                status: preapproval.status,
                nextPaymentDate: preapproval.next_payment_date,
                summarized: preapproval.summarized,
                externalReference: preapproval.external_reference
            };
        } catch (error) {
            console.error('❌ [MP-CHECK] Error verificando suscripción:', error);
            throw error;
        }
    }

    /**
     * Notificar a microservicio ADS
     */
    async _notifyAdsService(adPayment) {
        try {
            const adsServiceUrl = process.env.ADS_SERVICE_URL;

            if (!adsServiceUrl) {
                console.warn('ADS_SERVICE_URL not configured');
                return;
            }

            // Mapear status de ad_payments a paymentStatus del microservicio ADS
            const paymentStatus = adPayment.status === 'approved' ? 'paid' : adPayment.status;

            if (process.env.NODE_ENV === 'development') {
                console.log('📤 [WEBHOOK-ADS] Notificando al microservicio ADS:', {
                    adsServiceId: adPayment.adsServiceId,
                    status: adPayment.status,
                    paymentStatus,
                    amount: adPayment.totalPrice
                });
            }

            const response = await fetch(`${adsServiceUrl}/api/v1/internal/payments/confirm`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Internal-API-Key': process.env.ADS_INTERNAL_API_KEY
                },
                body: JSON.stringify({
                    external_reference: `ad_${adPayment.adsServiceId}_${adPayment.id}`,
                    status: paymentStatus,  // ✅ Enviar 'paid' cuando está approved
                    transaction_amount: adPayment.totalPrice,
                    id: adPayment.mercadoPagoId
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ [WEBHOOK-ADS] Error notificando ADS service:', response.status, errorText);
            } else {
                if (process.env.NODE_ENV === 'development') {
                    console.log('✅ [WEBHOOK-ADS] Microservicio ADS notificado exitosamente');
                }
            }
        } catch (error) {
            console.error('❌ [WEBHOOK-ADS] Error notificando ADS service:', error);
        }
    }
}

export default new PaymentService();
