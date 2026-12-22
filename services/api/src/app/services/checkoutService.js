import dbManager from '../../database/manager.js';
const { Payment, ProcessedWebhook, SubscriptionPlan } = dbManager.models;
import subscriptionService from './subscriptionService.js';
import { paymentClient, preferenceClient } from '../config/mercadoPago.js';

class CheckoutService {
    /**
     * Iniciar checkout con MercadoPago
     */
    async initiateCheckout(userId, paymentType, referenceId, amount, currency = 'ARS') {
        // Crear pago en estado pending
        const payment = await Payment.create({
            userId,
            paymentType,
            referenceId,
            amount,
            currency,
            paymentMethod: 'checkout',
            status: 'pending'
        });

        // Generar external_reference único
        const externalRef = `${paymentType}_${referenceId}_${Date.now()}`;
        
        // Crear preferencia MercadoPago
        const preferenceData = {
            items: [{
                id: referenceId,
                title: paymentType === 'subscription' ? 'Suscripción hive' : 'Pago hive',
                quantity: 1,
                currency_id: currency,
                unit_price: parseFloat(amount)
            }],
            external_reference: externalRef,
            notification_url: `${process.env.BACKEND_URL}/api/v1/payments/webhook`,
            back_urls: {
                success: `${process.env.FRONTEND_URL}/payment/success`,
                failure: `${process.env.FRONTEND_URL}/payment/failure`,
                pending: `${process.env.FRONTEND_URL}/payment/pending`
            }
        };

        const preference = await preferenceClient.create({ body: preferenceData });
        
        // Actualizar payment con external_reference
        await payment.update({ externalPaymentId: externalRef });

        return {
            paymentId: payment.id,
            preferenceId: preference.id,
            initPoint: preference.init_point,
            externalReference: externalRef
        };
    }

    /**
     * Procesar webhook de MercadoPago
     */
    async processWebhook(payload) {
        const { type, data } = payload;

        if (type !== 'payment') {
            return { message: 'Event type not supported' };
        }

        // Verificar si ya fue procesado (idempotencia)
        const processed = await ProcessedWebhook.findOne({
            where: { externalId: data.id.toString() }
        });

        if (processed) {
            return { message: 'Webhook already processed' };
        }

        try {
            // Obtener datos del pago desde MercadoPago
            const paymentData = await paymentClient.get({ id: data.id });
            const { status, external_reference } = paymentData;

            // Buscar pago en BD
            const payment = await Payment.findOne({
                where: { externalPaymentId: external_reference }
            });

            if (!payment) {
                console.warn(`Payment not found for external_reference: ${external_reference}`);
                return { message: 'Payment not found' };
            }

            // Procesar según estado
            if (status === 'approved') {
                await payment.update({ status: 'approved' });
                
                // Si es suscripción, activar
                if (payment.paymentType === 'subscription') {
                    await subscriptionService.activateSubscription(payment.referenceId);
                }
            } else if (['rejected', 'cancelled'].includes(status)) {
                await payment.update({ status: 'rejected' });
            }

            // Marcar como procesado
            await ProcessedWebhook.create({
                externalId: data.id.toString(),
                eventType: type,
                status: 'processed'
            });

            return { message: 'Webhook processed successfully' };
        } catch (error) {
            console.error('Webhook processing error:', error);
            throw error;
        }
    }
}

export default new CheckoutService();
