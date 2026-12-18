import databaseManager from '../../database/manager.js';
import { Op } from 'sequelize';
import uploadToS3 from '../middlewares/uploadToS3.js';

const { AdPackage, MinuteSlot, ClientCredit } = databaseManager.models;

class AdSimpleService {
    /**
     * Crear nuevo anuncio - SIN asignar slots (se asignan al confirmar pago)
     */
    async createAd(clientId, adData) {
        const { title, assetFile, clickUrl, position, contractDays, dailyMinutes = 80, startDate } = adData;

        // Validaciones rápidas primero
        if (contractDays < 15) {
            throw new Error('Minimum contract duration is 15 days');
        }

        // Validar capacidad disponible (sin reservar)
        const dates = this.generateDateRange(startDate, contractDays);
        const slotsPerFranja = (dailyMinutes / 80) * 20;
        
        const unavailableDates = await this.checkBulkDateCapacity(position, slotsPerFranja, dates);
        if (unavailableDates.length > 0) {
            throw new Error(`INSUFFICIENT_CAPACITY_DATES:${JSON.stringify({
                position,
                dailyMinutes,
                unavailableDates,
                message: `Fechas sin capacidad suficiente: ${unavailableDates.join(', ')}`
            })}`);
        }

        // Upload asset a S3
        const assetUrl = await uploadToS3('ads', assetFile, `${clientId}-${Date.now()}`);

        // Calcular fecha de expiración
        const expiresAt = new Date(new Date(startDate).getTime() + (contractDays - 1) * 24 * 60 * 60 * 1000);
        
        // Calcular precio total
        const totalPrice = await this.calculateAdPrice(dailyMinutes, contractDays, position);

        // ✅ CREAR ANUNCIO SIN ASIGNAR SLOTS (paymentStatus: 'pending')
        const adPackage = await AdPackage.create({
            clientId,
            title,
            assetUrl,
            clickUrl,
            position,
            contractDays,
            dailyMinutes,
            totalPrice,
            startDate,
            expiresAt,
            paymentStatus: 'pending' // ✅ Estado inicial: pendiente de pago
        });

        console.log('✅ [CREATE-AD] Anuncio creado sin slots asignados:', adPackage.id);
        return adPackage;
    }

    /**
     * 🚀 NUEVA FUNCIÓN OPTIMIZADA: Asignación directa con SQL
     */
    async assignSlotsOptimized(packageId, position, slotsPerFranja, dates, transaction) {
        // 1. Asegurar que existen slots para todas las fechas
        await this.ensureSlotsExist(position, dates, transaction);
        
        // 2. Asignar slots con SQL directo (mucho más rápido)
        await databaseManager.sequelize.query(`
            WITH random_slots AS (
                SELECT id, slot_date, time_slot,
                       ROW_NUMBER() OVER (PARTITION BY slot_date, time_slot ORDER BY RANDOM()) as rn
                FROM minute_slots 
                WHERE position = :position 
                AND slot_date IN (:dates)
                AND package_id IS NULL
            )
            UPDATE minute_slots 
            SET package_id = :packageId
            WHERE id IN (
                SELECT id FROM random_slots 
                WHERE rn <= :slotsPerFranja
            )
        `, {
            replacements: { packageId, position, dates, slotsPerFranja },
            transaction
        });
    }

    /**
     * 🚀 OPTIMIZADO: Asegurar slots existen (método anterior como fallback)
     */
    async ensureSlotsExist(position, dates, transaction) {
        const existingDates = await MinuteSlot.findAll({
            attributes: ['slotDate'],
            where: { position, slotDate: { [Op.in]: dates } },
            group: ['slotDate'],
            raw: true,
            transaction
        });

        const existingDateSet = new Set(existingDates.map(row => row.slotDate));
        const datesToGenerate = dates.filter(date => !existingDateSet.has(date));

        if (datesToGenerate.length > 0) {
            await this.generateSlotsInBatch(position, datesToGenerate, transaction);
        }
    }

    /**
     * 🚀 OPTIMIZADO: Asignar slots con menos queries (método anterior)
     */
    async assignSlotsToMultipleDays(packageId, position, slotsPerFranja, startDate, contractDays, transaction) {
        const dates = this.generateDateRange(startDate, contractDays);

        // 🚀 OPTIMIZACIÓN 1: Verificar capacidad en lote
        const unavailableDates = await this.checkBulkDateCapacity(position, slotsPerFranja, dates);
        if (unavailableDates.length > 0) {
            throw new Error(`INSUFFICIENT_CAPACITY_DATES:${JSON.stringify({
                position,
                dailyMinutes: slotsPerFranja * 4,
                unavailableDates,
                message: `Las siguientes fechas no tienen capacidad suficiente: ${unavailableDates.join(', ')}`
            })}`);
        }

        // 🚀 OPTIMIZACIÓN 2: Identificar fechas sin slots en una query
        const existingDates = await MinuteSlot.findAll({
            attributes: ['slotDate'],
            where: { position, slotDate: { [Op.in]: dates } },
            group: ['slotDate'],
            raw: true,
            transaction
        });

        const existingDateSet = new Set(existingDates.map(row => row.slotDate));
        const datesToGenerate = dates.filter(date => !existingDateSet.has(date));

        // 🚀 OPTIMIZACIÓN 3: Generar slots en lotes
        if (datesToGenerate.length > 0) {
            await this.generateSlotsInBatch(position, datesToGenerate, transaction);
        }

        // 🚀 OPTIMIZACIÓN 4: Asignar slots por franja en paralelo
        const timeSlots = [
            { start: 0, end: 359 },
            { start: 360, end: 719 },
            { start: 720, end: 1079 },
            { start: 1080, end: 1439 }
        ];

        const assignmentPromises = timeSlots.map(slot => 
            this.assignSlotsByTimeSlot(packageId, position, slotsPerFranja, dates, slot, transaction)
        );

        await Promise.all(assignmentPromises);
    }

    /**
     * Obtener minutos disponibles en franja
     */
    async getAvailableMinutesInSlot(position, startMinute, endMinute, date) {
        const slots = await MinuteSlot.findAll({
            where: {
                position,
                minuteOfDay: { [Op.between]: [startMinute, endMinute] },
                slotDate: date,
                packageId: null
            },
            attributes: ['minuteOfDay']
        });

        return slots.map(slot => slot.minuteOfDay);
    }

    /**
     * Seleccionar minutos aleatoriamente
     */
    selectRandomMinutes(availableMinutes, count) {
        const shuffled = [...availableMinutes].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }

    /**
     * Generar sugerencias de disponibilidad
     */
    generateAvailabilitySuggestions(availability) {
        const suggestions = [];

        // Calcular minutos disponibles totales
        const totalDisponibles = availability.reduce((sum, slot) => sum + slot.disponibles, 0);

        // Sugerir opciones viables (múltiplos de 80)
        const opcionesViables = [];
        for (let minutos = 80; minutos <= totalDisponibles; minutos += 80) {
            opcionesViables.push(minutos);
        }

        if (opcionesViables.length > 0) {
            suggestions.push(`Puedes crear anuncios de: ${opcionesViables.join(', ')} minutos diarios`);
        }

        // Encontrar franja con más disponibilidad
        const franjaConMasDisponibilidad = availability.reduce((max, current) =>
            current.disponibles > max.disponibles ? current : max
        );

        suggestions.push(`Franja con más disponibilidad: ${franjaConMasDisponibilidad.franja} (${franjaConMasDisponibilidad.disponibles} minutos)`);

        return suggestions;
    }

    /**
     * Obtener disponibilidad de fechas para DayPicker (Optimizado)
     */
    async getDateAvailability(position, dailyMinutes, startDate, endDate) {
        const slotsPerFranja = (dailyMinutes / 80) * 20;

        // Query agregada optimizada - Contar slots disponibles (packageId IS NULL)
        const availability = await MinuteSlot.findAll({
            attributes: [
                'slotDate',
                'timeSlot',
                [databaseManager.sequelize.fn('COUNT',
                    databaseManager.sequelize.literal('CASE WHEN package_id IS NULL THEN 1 END')
                ), 'availableSlots']
            ],
            where: {
                position,
                slotDate: { [Op.between]: [startDate, endDate] }
            },
            group: ['slotDate', 'timeSlot'],
            raw: true
        });

        // Procesar resultados
        const unavailableDates = [];
        const dateStats = {};

        // Agrupar por fecha
        availability.forEach(row => {
            const availableSlots = parseInt(row.availableSlots) || 0;
            if (!dateStats[row.slotDate]) dateStats[row.slotDate] = {};
            dateStats[row.slotDate][row.timeSlot] = availableSlots;
        });

        // Generar todas las fechas del rango para verificar
        const currentDate = new Date(startDate);
        const finalDate = new Date(endDate);
        const allDates = [];

        while (currentDate <= finalDate) {
            allDates.push(currentDate.toISOString().split('T')[0]);
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Verificar capacidad por fecha
        allDates.forEach(dateStr => {
            const franjas = dateStats[dateStr] || {};

            // Si no hay datos para esta fecha, significa que no hay slots generados
            // Por lo tanto, la fecha está disponible (se generarán automáticamente)
            if (Object.keys(franjas).length === 0) {
                return; // Fecha disponible
            }

            // Verificar que todas las 4 franjas tengan capacidad suficiente
            const hasCapacity = [1, 2, 3, 4].every(timeSlot =>
                (franjas[timeSlot] || 0) >= slotsPerFranja
            );

            if (!hasCapacity) {
                unavailableDates.push(new Date(dateStr));
            }
        });

        return {
            unavailableDates,
            totalDaysChecked: allDates.length,
            unavailableDaysCount: unavailableDates.length
        };
    }

    /**
     * 🚀 OPTIMIZADO: Verificar capacidad de múltiples fechas
     */
    async checkBulkDateCapacity(position, slotsPerFranja, dates) {
        const capacityData = await MinuteSlot.findAll({
            attributes: [
                'slotDate',
                'timeSlot',
                [databaseManager.sequelize.fn('COUNT', '*'), 'totalSlots'],
                [databaseManager.sequelize.fn('COUNT', 
                    databaseManager.sequelize.literal('CASE WHEN package_id IS NULL THEN 1 END')
                ), 'availableSlots']
            ],
            where: { position, slotDate: { [Op.in]: dates } },
            group: ['slotDate', 'timeSlot'],
            raw: true
        });

        const dateCapacity = {};
        capacityData.forEach(row => {
            if (!dateCapacity[row.slotDate]) dateCapacity[row.slotDate] = {};
            dateCapacity[row.slotDate][row.timeSlot] = parseInt(row.availableSlots) || 0;
        });

        const unavailableDates = [];
        dates.forEach(date => {
            const franjas = dateCapacity[date] || {};
            
            // Si no hay datos, fecha disponible
            if (Object.keys(franjas).length === 0) return;
            
            // Verificar capacidad en las 4 franjas
            const hasCapacity = [1, 2, 3, 4].every(timeSlot => 
                (franjas[timeSlot] || 0) >= slotsPerFranja
            );
            
            if (!hasCapacity) {
                unavailableDates.push(date);
            }
        });

        return unavailableDates;
    }

    /**
     * 🚀 OPTIMIZADO: Generar slots para múltiples fechas con chunks MÁS PEQUEÑOS
     */
    async generateSlotsInBatch(position, dates, transaction) {
        const slotsToCreate = [];
        
        dates.forEach(date => {
            for (let minute = 0; minute < 1440; minute++) {
                slotsToCreate.push({
                    position,
                    minuteOfDay: minute,
                    timeSlot: this.getTimeSlotForMinute(minute),
                    packageId: null,
                    slotDate: date,
                    distributionType: 'standard'
                });
            }
        });

        // 🚀 OPTIMIZACIÓN: Chunks más pequeños para evitar bloqueos
        const chunkSize = 1000; // Reducido de 5000 a 1000
        for (let i = 0; i < slotsToCreate.length; i += chunkSize) {
            const chunk = slotsToCreate.slice(i, i + chunkSize);
            await MinuteSlot.bulkCreate(chunk, { 
                transaction,
                ignoreDuplicates: true,
                logging: false // Desactivar logs para performance
            });
            
            // 🚀 PAUSA entre chunks para no bloquear
            if (i + chunkSize < slotsToCreate.length) {
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        }
    }

    /**
     * 🚀 OPTIMIZADO: Asignar slots por franja horaria
     */
    async assignSlotsByTimeSlot(packageId, position, slotsPerFranja, dates, timeSlot, transaction) {
        const availableMinutes = await MinuteSlot.findAll({
            attributes: ['minuteOfDay', 'slotDate'],
            where: {
                position,
                minuteOfDay: { [Op.between]: [timeSlot.start, timeSlot.end] },
                slotDate: { [Op.in]: dates },
                packageId: null
            },
            transaction
        });

        // Agrupar por fecha
        const minutesByDate = {};
        availableMinutes.forEach(slot => {
            if (!minutesByDate[slot.slotDate]) minutesByDate[slot.slotDate] = [];
            minutesByDate[slot.slotDate].push(slot.minuteOfDay);
        });

        // Asignar para cada fecha
        const updatePromises = dates.map(date => {
            const available = minutesByDate[date] || [];
            if (available.length >= slotsPerFranja) {
                const selected = this.selectRandomMinutes(available, slotsPerFranja);
                return MinuteSlot.update(
                    { packageId },
                    {
                        where: {
                            position,
                            minuteOfDay: { [Op.in]: selected },
                            slotDate: date,
                            packageId: null
                        },
                        transaction
                    }
                );
            }
        }).filter(Boolean);

        await Promise.all(updatePromises);
    }

    /**
     * Generar rango de fechas
     */
    generateDateRange(startDate, contractDays) {
        const dates = [];
        const currentDate = new Date(startDate);
        
        for (let i = 0; i < contractDays; i++) {
            dates.push(currentDate.toISOString().split('T')[0]);
            currentDate.setDate(currentDate.getDate() + 1);
        }
        
        return dates;
    }

    /**
     * Obtener franja horaria para un minuto específico
     */
    getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }

    /**
     * Calcular estado dinámico basado en fechas
     */
    calculateDynamicStatus(ad) {
        // Si está cancelado, mantener ese estado
        if (ad.status === 'cancelled') {
            return 'cancelled';
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        

        
        const startDate = new Date(ad.startDate || ad.created_at);
        startDate.setHours(0, 0, 0, 0);
        
        const endDate = new Date(ad.expiresAt);
        endDate.setHours(23, 59, 59, 999);

        // Pendiente: antes de la fecha de inicio
        if (today < startDate) {
            return 'pending';
        }
        
        // Activo: dentro del rango de fechas
        if (today >= startDate && today <= endDate) {
    return ad.paymentStatus === 'paid' ? 'active' : 'pending';
}
        
        // Inactivo: después de la fecha de fin
        if (today > endDate) {
            return 'inactive';
        }
        
        return 'pending'; // fallback
    }

    /**
     * Obtener datos del usuario desde el backend
     */
    async getUserData(clientId) {
        try {
            const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
            const apiVersion = process.env.VERSION || '1';
            const security = process.env.SECURITY_KEY || 'apia-microservice-secret';
            
            const url = `${backendUrl}/api/v${apiVersion}/users/get-users-chat?security=${security}&id=${clientId}`;
            const response = await fetch(url);
            
            // Si el usuario no existe (404), retornar null sin error
            if (response.status === 404) {
                return null;
            }
            
            if (!response.ok) {
                console.warn(`Failed to fetch user ${clientId}: ${response.status}`);
                return null;
            }
            
            const data = await response.json();
            return data.user || null;
        } catch (error) {
            console.error('Error fetching user data:', error);
            return null;
        }
    }

    /**
     * Listar anuncios con filtros (paginación opcional)
     */
    async getAds(clientId = null, filters = {}, pagination = null) {
        const { dateFrom, dateTo, status, paymentStatus } = filters;

        const where = {};

        if (clientId) where.clientId = clientId;
        if (paymentStatus) where.paymentStatus = paymentStatus;

        // Filtro por rango de fechas - anuncios activos en el período
        if (dateFrom || dateTo) {
            const conditions = [];

            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                fromDate.setHours(0, 0, 0, 0);
                conditions.push({ expiresAt: { [Op.gte]: fromDate } });
            }

            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999);
                conditions.push({ created_at: { [Op.lte]: toDate } });
            }

            if (conditions.length > 0) {
                where[Op.and] = conditions;
            }
        }

        // Configuración de query base
        const queryConfig = {
            where,
            order: [['created_at', 'DESC']]
        };

        // Ejecutar query sin paginación para aplicar filtros dinámicos
        const allAds = await AdPackage.scope('all').findAll(queryConfig);

        // Calcular estado dinámico y obtener datos de usuario
        const adsWithData = await Promise.all(allAds.map(async (ad) => {
            const adData = ad.get({ plain: true });
            adData.dynamicStatus = this.calculateDynamicStatus(ad);
            const userData = await this.getUserData(ad.clientId);
            adData.userData = userData;
            // Actualizar title si tiene userData
            if (userData && adData.title.includes('undefined')) {
                adData.title = `Anuncio de ${userData.name}`;
            }
            return adData;
        }));

        // Filtrar por estado dinámico si se especifica
        const filteredAds = status 
            ? adsWithData.filter(ad => ad.dynamicStatus === status)
            : adsWithData;

        // Aplicar paginación después de filtros
        const hasPagination = pagination && (pagination.page || pagination.limit);
        
        if (hasPagination) {
            const { page = 1, limit = 10 } = pagination;
            const offset = (page - 1) * limit;
            const paginatedAds = filteredAds.slice(offset, offset + parseInt(limit));
            
            return {
                data: paginatedAds,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: filteredAds.length,
                    pages: Math.ceil(filteredAds.length / limit)
                }
            };
        }

        return {
            data: filteredAds,
            total: filteredAds.length
        };
    }

    /**
     * Obtener anuncio por ID
     */
    async getAdById(adId, clientId = null) {
        const where = { id: adId };
        if (clientId) where.clientId = clientId;

        const ad = await AdPackage.scope('all').findOne({ where });
        if (!ad) {
            throw new Error('Ad not found');
        }

        return ad;
    }

    /**
     * Actualizar anuncio
     */
    async updateAd(adId, clientId, updateData) {
        const { title, assetFile, clickUrl } = updateData;

        const ad = await this.getAdById(adId, clientId);

        const updates = {};
        if (title) updates.title = title;
        if (clickUrl) updates.clickUrl = clickUrl;

        // Si hay nuevo asset, subirlo
        if (assetFile) {
            updates.assetUrl = await uploadToS3('ads', assetFile, `${clientId}-${Date.now()}`);
        }

        await ad.update(updates);
        return ad.reload();
    }



    /**
     * Cancelar anuncio y calcular minutos a favor
     */
    async deleteAd(adId, clientId = null) {
        const ad = await this.getAdById(adId, clientId);

        const transaction = await databaseManager.sequelize.transaction();

        try {
            // Calcular minutos restantes (solo fechas futuras)
            const today = new Date().toISOString().split('T')[0];
            const remainingSlots = await MinuteSlot.count({
                where: {
                    packageId: adId,
                    slotDate: { [Op.gt]: today }
                },
                transaction
            });

            // Crear crédito SOLO si el anuncio está pagado y hay minutos restantes
            let creditGenerated = false;
            if (remainingSlots > 0 && ad.paymentStatus === 'paid') {
                await ClientCredit.create({
                    clientId: ad.clientId,
                    cancelledAdId: adId,
                    remainingMinutes: remainingSlots,
                    position: ad.position
                }, { transaction });
                creditGenerated = true;
            }

            // Liberar todos los slots asignados
            await MinuteSlot.update(
                { packageId: null },
                {
                    where: { packageId: adId },
                    transaction
                }
            );

            // Marcar como cancelado
            await ad.update({ status: 'cancelled' }, { transaction });

            await transaction.commit();

            return {
                ad,
                remainingMinutes: ad.paymentStatus === 'paid' ? remainingSlots : 0,
                creditGenerated
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Obtener créditos disponibles del cliente
     */
    async getClientCredits(clientId) {
        const credits = await ClientCredit.findAll({
            where: {
                clientId,
                isUsed: false
            },
            include: [{
                model: AdPackage,
                as: 'cancelledAd',
                attributes: ['title', 'created_at'],
                required: false
            }],
            order: [['created_at', 'ASC']]
        });

        const totalMinutes = credits.reduce((sum, credit) => sum + credit.remainingMinutes, 0);

        return {
            credits,
            totalMinutes,
            creditCount: credits.length
        };
    }

    /**
     * Obtener estadísticas de anuncio
     */
    async getAdStats(adId, clientId) {
        const ad = await this.getAdById(adId, clientId);
        const today = new Date().toISOString().split('T')[0];

        // Obtener slots asignados para hoy
        const assignedSlots = await MinuteSlot.findAll({
            where: {
                packageId: adId,
                slotDate: today
            },
            attributes: ['position', 'minuteOfDay', 'timeSlot']
        });

        // Agrupar por franja horaria
        const slotsByTimeSlot = assignedSlots.reduce((acc, slot) => {
            if (!acc[slot.timeSlot]) acc[slot.timeSlot] = [];
            acc[slot.timeSlot].push(slot.minuteOfDay);
            return acc;
        }, {});

        // Calcular tiempo total de visualización (minutos asignados)
        const totalMinutesToday = assignedSlots.length;
        const minutesPerPosition = {};

        assignedSlots.forEach(slot => {
            if (!minutesPerPosition[slot.position]) minutesPerPosition[slot.position] = 0;
            minutesPerPosition[slot.position]++;
        });

        return {
            adId,
            date: today,
            totalMinutesToday,
            minutesPerPosition,
            slotsByTimeSlot: {
                1: slotsByTimeSlot[1] || [], // 00:00-05:59
                2: slotsByTimeSlot[2] || [], // 06:00-11:59
                3: slotsByTimeSlot[3] || [], // 12:00-17:59
                4: slotsByTimeSlot[4] || []  // 18:00-23:59
            },
            upcomingMinutes: this.getUpcomingMinutes(assignedSlots)
        };
    }

    /**
     * Obtener próximos minutos de reproducción
     */
    getUpcomingMinutes(assignedSlots) {
        const now = new Date();
        const currentMinute = (now.getHours() * 60) + now.getMinutes();

        return assignedSlots
            .filter(slot => slot.minuteOfDay > currentMinute)
            .sort((a, b) => a.minuteOfDay - b.minuteOfDay)
            .slice(0, 10) // Próximos 10 minutos
            .map(slot => ({
                minute: slot.minuteOfDay,
                time: this.minuteToTime(slot.minuteOfDay),
                position: slot.position
            }));
    }

    /**
     * Convertir minuto del día a formato HH:MM
     */
    minuteToTime(minute) {
        const hours = Math.floor(minute / 60);
        const mins = minute % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    }

    /**
     * Crear preferencia de pago en el backend principal
     */
    async createPaymentPreference(ad) {
        try {
            const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
            const totalPrice = await this.calculateAdPrice(ad.dailyMinutes, ad.contractDays, ad.position);
            
            const paymentData = {
                adId: ad.id,
                clientId: ad.clientId,
                title: ad.title,
                totalPrice,
                currency: 'ARS',
                duration: ad.contractDays
            };

            if (process.env.NODE_ENV === 'development') {
                console.log('🔄 Calling payment service:', `${backendUrl}/api/v1/ads/payments/create`);
                console.log('📋 Payment data:', JSON.stringify(paymentData, null, 2));
            }

            const response = await fetch(`${backendUrl}/api/v1/ads/payments/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(paymentData)
            });

            if (process.env.NODE_ENV === 'development') {
                console.log('📡 Response status:', response.status);
            }
            
            if (!response.ok) {
                const errorText = await response.text();
                if (process.env.NODE_ENV === 'development') {
                    console.error('❌ Payment service error:', errorText);
                }
                throw new Error(`Payment service error: ${response.status} - ${errorText}`);
            }

            const result = await response.json();
            if (process.env.NODE_ENV === 'development') {
                console.log('✅ Payment service response:', JSON.stringify(result, null, 2));
            }
            
            // Formatear respuesta según entorno
            return this.formatPaymentResponse(result);
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.error('❌ Error creating payment preference:', error.message);
            }
            
            // Respuesta de fallback
            const fallbackResponse = {
                paymentId: 'test-payment-id',
                mercadoPago: {
                    preferenceId: 'test-preference-id',
                    initPoint: 'https://www.mercadopago.com.ar/checkout/test',
                    sandboxInitPoint: 'https://sandbox.mercadopago.com.ar/checkout/test'
                }
            };
            
            return this.formatPaymentResponse(fallbackResponse);
        }
    }

    /**
     * Formatear respuesta de pago según entorno
     */
    formatPaymentResponse(paymentData) {
        const isProduction = process.env.NODE_ENV === 'production';
        
        return {
            paymentId: paymentData.paymentId,
            mercadoPago: {
                preferenceId: paymentData.mercadoPago.preferenceId,
                initPoint: isProduction 
                    ? paymentData.mercadoPago.initPoint 
                    : paymentData.mercadoPago.sandboxInitPoint
            }
        };
    }

    /**
     * Calcular precio del anuncio usando el servicio de pricing
     */
    async calculateAdPrice(dailyMinutes, contractDays, position) {
        try {
            const pricingService = await import('./pricingService.js');
            const calculation = await pricingService.default.calculateSinglePosition(position, dailyMinutes, contractDays);
            return calculation.totalPrice;
        } catch (error) {
            console.error('❌ [AD-PRICE] Error calculando precio:', error);
            // Fallback al cálculo anterior
            const basePrice = 50;
            const positionMultiplier = position === 1 ? 2 : position === 2 ? 1.5 : 1;
            const fallbackPrice = dailyMinutes * contractDays * basePrice * positionMultiplier;
            return fallbackPrice;
        }
    }

    /**
     * Confirmar pago de anuncio desde MercadoPago
     * ✅ AQUÍ SE ASIGNAN LOS SLOTS (después del pago aprobado)
     */
    async confirmAdPayment(paymentData) {
        console.log('🔔 [CONFIRM-PAYMENT] Iniciando confirmación:', paymentData);
        
        const { external_reference, status, transaction_amount, id: mpPaymentId } = paymentData;
        const [_, adPackageId] = external_reference.split("_");
        
        console.log('🔍 [CONFIRM-PAYMENT] Buscando anuncio:', adPackageId);
        const adPackage = await AdPackage.findByPk(adPackageId);
        if (!adPackage) {
            console.error('❌ [CONFIRM-PAYMENT] Anuncio no encontrado:', adPackageId);
            throw new Error('Ad package not found');
        }

        console.log('✅ [CONFIRM-PAYMENT] Anuncio encontrado:', {
            id: adPackage.id,
            currentPaymentStatus: adPackage.paymentStatus,
            receivedStatus: status
        });

        const transaction = await databaseManager.sequelize.transaction();
        
        try {
            // Backend envía 'paid' cuando está aprobado
            if (status === 'paid' || status === 'approved') {
                console.log('💰 [CONFIRM-PAYMENT] Pago aprobado, asignando slots...');
                
                // ✅ ASIGNAR SLOTS SOLO DESPUÉS DE PAGO APROBADO
                const dates = this.generateDateRange(adPackage.startDate || new Date(), adPackage.contractDays);
                const slotsPerFranja = (adPackage.dailyMinutes / 80) * 20;
                
                console.log('📅 [CONFIRM-PAYMENT] Asignando slots:', { dates: dates.length, slotsPerFranja });
                await this.assignSlotsOptimized(adPackage.id, adPackage.position, slotsPerFranja, dates, transaction);
                
                // Actualizar estado del pago
                await adPackage.update({
                    paymentStatus: 'paid',
                    mpPaymentId: mpPaymentId
                }, { transaction });
                
                await transaction.commit();
                console.log('✅ [CONFIRM-PAYMENT] Slots asignados y pago confirmado');
                return { message: 'Ad payment confirmed and slots assigned' };
                
            } else if (['rejected', 'cancelled'].includes(status)) {
                console.log('⚠️ [CONFIRM-PAYMENT] Pago rechazado/cancelado:', status);
                await adPackage.update({ paymentStatus: status }, { transaction });
                await transaction.commit();
            } else {
                console.log('⚠️ [CONFIRM-PAYMENT] Status no reconocido:', status);
            }

            return { message: 'Ad payment status updated' };
        } catch (error) {
            console.error('❌ [CONFIRM-PAYMENT] Error en transacción:', error);
            await transaction.rollback();
            throw error;
        }
    }
}

export default new AdSimpleService();