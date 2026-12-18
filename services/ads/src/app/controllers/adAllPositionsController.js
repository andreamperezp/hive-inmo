import { asyncHandler } from '../utils/asyncHandler.js';
import { formatAllPositionsResponse } from '../utils/responseFormatter.js';
import databaseManager from '../../database/manager.js';

const { AdPackage, AdPosition, ApiaAd, MinuteSlot } = databaseManager.models;

class AdAllPositionsController {
    /**
     * Obtener anuncios actuales para todas las posiciones
     * GET /ads/all-positions/now
     */
    getAllPositionsNow = asyncHandler(async (req, res) => {
        const activePositions = [1, 2, 3, 4];
        const now = new Date();
        const minuteOfDay = now.getHours() * 60 + now.getMinutes();
        const remainingSeconds = 60 - now.getSeconds();
        const today = now.toISOString().split('T')[0];

        const positions = await Promise.all(
            activePositions.map(position => this._getPositionAd(position, minuteOfDay, remainingSeconds, today))
        );

        const responseData = {
            positions,
            current_minute: minuteOfDay,
            time_slot: this._getTimeSlotForMinute(minuteOfDay),
            timestamp: now.toISOString()
        };

        res.status(200).json(formatAllPositionsResponse(responseData));
    });

    async _getPositionAd(position, minuteOfDay, remainingSeconds, today) {
        try {
            const positionData = await AdPosition.findOne({
                where: { positionNumber: position, isActive: true }
            });

            if (!positionData) throw new Error(`Position ${position} not found`);

            const slot = await MinuteSlot.findOne({
                where: { position, minuteOfDay, slotDate: today },
                include: [{ model: AdPackage, as: 'package', where: { status: 'active', paymentStatus: 'paid' }, required: false }]
            });

            const activePackage = slot?.package;

            if (activePackage) {
                return {
                    position, ad_id: activePackage.id, asset_url: activePackage.assetUrl,
                    click_url: activePackage.clickUrl || null, duration: 60, remaining_seconds: remainingSeconds,
                    position_name: positionData.name, dimensions: positionData.dimensions, is_apia: false,
                    package_title: activePackage.title, minute_of_day: minuteOfDay,
                    time_slot: this._getTimeSlotForMinute(minuteOfDay)
                };
            } else {
                // Obtener todos los anuncios APIA y aplicar rotación por posición
                const apiaAds = await ApiaAd.findAll({ where: { isActive: true } });
                const rotationIndex = (minuteOfDay + position - 1) % (apiaAds.length || 1);
                const selectedAd = apiaAds && apiaAds.length > 0 ? apiaAds[rotationIndex] : null;
                const assetUrl = this._selectAssetByDimensions(selectedAd, positionData.dimensions);

                return {
                    position, ad_id: selectedAd?.id || 'apia-default',
                    asset_url: assetUrl || 'https://apia-ads-bucket.s3.amazonaws.com/apia-default.jpg',
                    click_url: selectedAd?.clickUrl || 'https://apia.grupodelsud.com', duration: 60,
                    remaining_seconds: remainingSeconds, position_name: positionData.name,
                    dimensions: positionData.dimensions, is_apia: true, package_title: 'APIA Institucional',
                    minute_of_day: minuteOfDay, time_slot: this._getTimeSlotForMinute(minuteOfDay)
                };
            }
        } catch (error) {
            return {
                position, ad_id: 'apia-error', asset_url: 'https://apia-ads-bucket.s3.amazonaws.com/apia-default.jpg',
                click_url: 'https://apia.grupodelsud.com', duration: 60, remaining_seconds: remainingSeconds,
                position_name: `Posición ${position}`, dimensions: '257x257', is_apia: true,
                package_title: 'APIA Institucional', minute_of_day: minuteOfDay,
                time_slot: this._getTimeSlotForMinute(minuteOfDay)
            };
        }
    }

    _selectAssetByDimensions(apiaAd, dimensions) {
        if (!apiaAd) return null;
        switch (dimensions) {
            case '257x257': return apiaAd.assetUrl257x257;
            case '393x524': return apiaAd.assetUrl393x524;
            case '600x126': return apiaAd.assetUrl600x126;
            default: return apiaAd.assetUrl257x257;
        }
    }

    _getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }


}

export default new AdAllPositionsController();