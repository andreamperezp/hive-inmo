import databaseManager from '../../database/manager.js';
import { formatMinuteScheduleResponse } from '../utils/responseFormatter.js';

const { AdPackage, AdPosition, HouseAd, MinuteSlot } = databaseManager.models;

class MinutePlaybackService {
    /**
     * Obtener anuncio actual para un minuto específico
     */
    async getCurrentAdForMinute(position) {
        const positionNum = parseInt(position);

        // Validar posición
        const positionData = await AdPosition.findOne({
            where: { positionNumber: positionNum, isActive: true }
        });
        if (!positionData) {
            throw new Error('Position not found or inactive');
        }

        // Calcular minuto actual
        const now = new Date();
        const minuteOfDay = now.getHours() * 60 + now.getMinutes();
        const remainingSeconds = 60 - now.getSeconds();

        // Buscar slot activo para anuncios pagados
        const today = new Date().toISOString().split('T')[0];
        const slot = await MinuteSlot.findOne({
            where: {
                position: positionNum,
                minuteOfDay,
                slotDate: today
            },
            include: [{
                model: AdPackage,
                as: 'package',
                where: { status: 'active', paymentStatus: 'paid' },
                required: false
            }]
        });

        const activePackage = slot?.package;

        // Si hay anuncio pagado activo, mostrarlo
        if (activePackage) {
            return this._buildClientAdData(activePackage, positionData, minuteOfDay, remainingSeconds);
        }
        
        // Si no hay anuncio pagado, mostrar anuncio propio de hive por defecto
        return await this._buildHouseAdData(positionData, minuteOfDay, remainingSeconds);
    }

    /**
     * Obtener estado del sistema de reproducción
     */
    async getMinutePlaybackStatus() {
        const now = new Date();
        const minuteOfDay = now.getHours() * 60 + now.getMinutes();
        const currentTimeSlot = this.getTimeSlotForMinute(minuteOfDay);

        const status = {
            timestamp: now.toISOString(),
            current_minute: minuteOfDay,
            current_time_slot: currentTimeSlot,
            time_slot_name: this.getTimeSlotName(currentTimeSlot),
            positions: {}
        };

        const activePositions = await AdPosition.findAll({ where: { isActive: true } });

        for (const position of activePositions) {
            try {
                const positionStatus = await this._getPositionStatus(position, minuteOfDay);
                status.positions[position.positionNumber] = positionStatus;
            } catch (error) {
                status.positions[position.positionNumber] = { error: error.message };
            }
        }

        return status;
    }

    /**
     * Obtener programación de minutos por adId
     */
    async getMinuteSchedule(adId, date) {
        const targetDate = date || new Date().toISOString().split('T')[0];

        // Verificar anuncio
        const adPackage = await AdPackage.findByPk(adId);
        if (!adPackage) {
            throw new Error('Ad package not found');
        }

        // Validar posición
        const positionData = await AdPosition.findOne({
            where: { positionNumber: adPackage.position }
        });
        if (!positionData) {
            throw new Error('Position not found');
        }

        // Obtener slots asignados
        const adSlots = await MinuteSlot.findAll({
            where: {
                position: adPackage.position,
                slotDate: targetDate,
                packageId: adId
            },
            attributes: ['minuteOfDay', 'timeSlot'],
            order: [['minuteOfDay', 'ASC']]
        });

        if (adSlots.length === 0) {
            const totalSlots = await MinuteSlot.count({
                where: {
                    position: adPackage.position,
                    slotDate: targetDate
                }
            });

            const message = totalSlots === 0 
                ? `No slots generated for date ${targetDate}. Slots are auto-generated for current/near dates only.`
                : 'Ad exists but no slots assigned for this date (check payment status or ad scheduling)';

            return formatMinuteScheduleResponse(adPackage, positionData, targetDate, [], totalSlots, message);
        }

        return formatMinuteScheduleResponse(adPackage, positionData, targetDate, adSlots);
    }

    /**
     * Construir datos de anuncio de cliente
     */
    _buildClientAdData(activePackage, positionData, minuteOfDay, remainingSeconds) {
        return {
            ad_id: activePackage.id,
            asset_url: activePackage.assetUrl,
            click_url: activePackage.clickUrl || null,
            duration: 60,
            remaining_seconds: remainingSeconds,
            position: positionData.positionNumber,
            position_name: positionData.name,
            dimensions: positionData.dimensions,
            is_house: false,
            package_title: activePackage.title,
            minute_of_day: minuteOfDay,
            time_slot: this.getTimeSlotForMinute(minuteOfDay)
        };
    }

    /**
     * Construir datos de anuncio propio de hive con rotación
     */
    async _buildHouseAdData(positionData, minuteOfDay, remainingSeconds) {
        const houseAds = await HouseAd.findAll({ where: { isActive: true } });
        if (!houseAds || houseAds.length === 0) {
            throw new Error('house ads not found');
        }

        // Rotación basada en minuto del día para distribución uniforme
        const selectedAd = houseAds[minuteOfDay % houseAds.length];
        const assetUrl = this._selectAssetByDimensions(selectedAd, positionData.dimensions);

        return {
            ad_id: selectedAd.id,
            asset_url: assetUrl,
            click_url: selectedAd.clickUrl,
            duration: 60,
            remaining_seconds: remainingSeconds,
            position: positionData.positionNumber,
            position_name: positionData.name,
            dimensions: positionData.dimensions,
            is_house: true,
            minute_of_day: minuteOfDay,
            time_slot: this.getTimeSlotForMinute(minuteOfDay)
        };
    }

    /**
     * Seleccionar asset según dimensiones
     */
    _selectAssetByDimensions(houseAd, dimensions) {
        switch (dimensions) {
            case '257x257': return houseAd.assetUrl257x257;
            case '393x524': return houseAd.assetUrl393x524;
            case '600x126': return houseAd.assetUrl600x126;
            default: return houseAd.assetUrl257x257;
        }
    }

    /**
     * Obtener estado de una posición específica
     */
    async _getPositionStatus(position, minuteOfDay) {
        const today = new Date().toISOString().split('T')[0];
        const slot = await MinuteSlot.findOne({
            where: {
                position: position.positionNumber,
                minuteOfDay,
                slotDate: today
            },
            include: [{
                model: AdPackage,
                as: 'package',
                where: { status: 'active', paymentStatus: 'paid' },
                required: false
            }]
        });

        const activePackage = slot?.package;

        return {
            position_name: position.name,
            dimensions: position.dimensions,
            has_active_package: !!activePackage,
            is_house: !activePackage,
            package_title: activePackage?.title || 'hive',
            minute_of_day: minuteOfDay,
            time_slot: this.getTimeSlotForMinute(minuteOfDay)
        };
    }

    /**
     * Obtener franja horaria para un minuto
     */
    getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }

    /**
     * Obtener nombre de franja horaria
     */
    getTimeSlotName(timeSlot) {
        const names = {
            1: '00:00-05:59 (Madrugada)',
            2: '06:00-11:59 (Mañana)',
            3: '12:00-17:59 (Tarde)',
            4: '18:00-23:59 (Noche)'
        };
        return names[timeSlot] || 'Desconocido';
    }
}

export default new MinutePlaybackService();