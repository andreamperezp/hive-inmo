/**
 * Formatear respuesta de anuncio
 */
export const formatAdResponse = (ad) => {
    // Usar startDate de la BD si existe, sino calcular
    const endDate = new Date(ad.expiresAt);
    const startDate = ad.startDate ? new Date(ad.startDate) : (() => {
        const calculated = new Date(endDate);
        calculated.setDate(endDate.getDate() - ad.contractDays);
        return calculated;
    })();
    
    const response = {
        id: ad.id,
        title: ad.title,
        assetUrl: ad.assetUrl,
        clickUrl: ad.clickUrl,
        position: ad.position,
        dailyMinutes: ad.dailyMinutes,
        status: ad.dynamicStatus || ad.status,
        paymentStatus: ad.paymentStatus,
        paymentDate: ad.paymentStatus === 'paid' && ad.updated_at ? new Date(ad.updated_at).toISOString().split('T')[0] : null,
        isPaused: ad.isPaused,
        totalPrice: ad.totalPrice,
        duration: {
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
            totalDays: ad.contractDays
        }
    };

    // Agregar datos del usuario si están disponibles
    if (ad.userData) {
        response.user = {
            id: ad.userData.id,
            name: ad.userData.name,
            email: ad.userData.email,
            avatarUrl: ad.userData.avatarUrl,
            role: ad.userData.role
        };
    }

    return response;
};

/**
 * Formatear lista de anuncios con paginación
 */
export const formatAdsListResponse = (result) => {
    const formattedAds = result.data.map(formatAdResponse);
    
    if (result.pagination) {
        return {
            ads: formattedAds,
            pagination: result.pagination
        };
    }
    
    return {
        ads: formattedAds,
        total: result.total
    };
};

/**
 * Formatear respuesta de programación de minutos
 */
export const formatMinuteScheduleResponse = (adPackage, positionData, targetDate, adSlots = [], totalSlots = 0, message = null) => {
    const startDate = new Date(adPackage.created_at);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + adPackage.contractDays);

    const minutes = adSlots.map(slot => slot.minuteOfDay);
    const timeSlotGroups = {};
    
    adSlots.forEach(slot => {
        if (!timeSlotGroups[slot.timeSlot]) {
            timeSlotGroups[slot.timeSlot] = [];
        }
        timeSlotGroups[slot.timeSlot].push(slot.minuteOfDay);
    });

    const response = {
        position: adPackage.position,
        position_name: positionData.name,
        date: targetDate,
        ad_id: adPackage.id,
        ad_title: adPackage.title,
        ad_status: adPackage.status,
        payment_status: adPackage.paymentStatus,
        daily_minutes: adPackage.dailyMinutes,
        contract_days: adPackage.contractDays,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        total_minutes: minutes.length
    };

    if (adSlots.length > 0) {
        response.minutes = minutes;
        response.time_slot_distribution = timeSlotGroups;
    } else {
        response.total_slots_for_date = totalSlots;
        response.minutes = [];
        if (message) response.message = message;
    }

    return response;
};

/**
 * Formatear respuesta de créditos
 */
export const formatCreditsResponse = (creditsData) => {
    return {
        totalMinutes: creditsData.totalMinutes,
        creditCount: creditsData.creditCount,
        credits: creditsData.credits.map(credit => ({
            id: credit.id,
            remainingMinutes: credit.remainingMinutes,
            position: credit.position,
            cancelledAd: credit.cancelledAd ? {
                title: credit.cancelledAd.title,
                createdAt: credit.cancelledAd.created_at
            } : null,
            createdAt: credit.created_at
        }))
    };
};

/**
 * Formatear respuesta de estadísticas
 */
export const formatStatsResponse = (stats) => {
    return {
        adId: stats.adId,
        date: stats.date,
        totalMinutesToday: stats.totalMinutesToday,
        minutesPerPosition: stats.minutesPerPosition,
        slotsByTimeSlot: stats.slotsByTimeSlot,
        upcomingMinutes: stats.upcomingMinutes
    };
};

/**
 * Formatear respuesta de disponibilidad
 */
export const formatAvailabilityResponse = (position, dailyMinutes, dateRange, availability) => {
    return {
        position,
        dailyMinutes,
        dateRange,
        unavailableDates: availability.unavailableDates.map(date => date.toISOString().split('T')[0]),
        totalDaysChecked: availability.totalDaysChecked,
        unavailableDaysCount: availability.unavailableDaysCount,
        availableDaysCount: availability.totalDaysChecked - availability.unavailableDaysCount
    };
};

/**
 * Formatear respuesta de dashboard admin
 */
export const formatDashboardResponse = (dashboard) => {
    return {
        summary: dashboard.summary,
        occupancy: {
            date: dashboard.occupancy.date,
            byPosition: Object.keys(dashboard.occupancy.byPosition).reduce((acc, pos) => {
                const posData = dashboard.occupancy.byPosition[pos];
                acc[pos] = {
                    total: posData.total,
                    occupied: posData.occupied,
                    available: posData.available,
                    occupancyRate: parseFloat(posData.occupancyRate)
                };
                return acc;
            }, {})
        }
    };
};

/**
 * Formatear respuesta de pricing
 */
export const formatPricingResponse = (pricing) => {
    // Para múltiples posiciones, retornar desglose completo
    if (pricing.positions && Array.isArray(pricing.positions)) {
        return {
            positions: pricing.positions.map(p => ({
                position: p.position,
                dailyMinutes: p.dailyMinutes,
                pricePerMinute: parseFloat(p.pricePerMinute),
                totalPrice: parseFloat(p.totalPrice)
            }))
        };
    }
    
    if (Array.isArray(pricing)) {
        return pricing.map(p => ({
            position: p.position,
            dailyMinutes: p.dailyMinutes,
            contractDays: p.contractDays,
            pricePerMinute: parseFloat(p.pricePerMinute),
            totalPrice: parseFloat(p.totalPrice)
        }));
    }
    
    return {
        position: pricing.position,
        dailyMinutes: pricing.dailyMinutes,
        contractDays: pricing.contractDays,
        pricePerMinute: parseFloat(pricing.pricePerMinute || 0),
        totalPrice: parseFloat(pricing.totalPrice)
    };
};

/**
 * Formatear respuesta de posiciones con precios
 */
export const formatPositionsResponse = (positions) => {
    return positions.map(position => ({
        id: position.id,
        positionNumber: position.positionNumber,
        name: position.name,
        dimensions: position.dimensions,
        basePrice: parseFloat(position.basePrice),
        isActive: position.isActive
    }));
};

/**
 * Formatear respuesta de anuncio de posición
 */
export const formatPositionAdResponse = (adData) => {
    return {
        ad_id: adData.ad_id,
        asset_url: adData.asset_url,
        click_url: adData.click_url,
        duration: adData.duration,
        remaining_seconds: adData.remaining_seconds,
        position: adData.position,
        position_name: adData.position_name,
        dimensions: adData.dimensions,
        is_apia: adData.is_apia,
        package_title: adData.package_title || 'APIA Institucional',
        minute_of_day: adData.minute_of_day,
        time_slot: adData.time_slot
    };
};

/**
 * Formatear respuesta de todas las posiciones
 */
export const formatAllPositionsResponse = (data) => {
    return {
        positions: data.positions.map(formatPositionAdResponse),
        current_minute: data.current_minute,
        time_slot: data.time_slot,
        timestamp: data.timestamp
    };
};