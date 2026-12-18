import { asyncHandler } from '../utils/asyncHandler.js';
import minutePlaybackService from '../services/minutePlaybackService.js';

class MinutePlaybackController {
    /**
     * Obtener anuncio actual basado en sistema de minutos
     * GET /api/v1/ads/minute-position/:position/now
     */
    getCurrentAdForMinute = asyncHandler(async (req, res) => {
        const { position } = req.params;
        const adData = await minutePlaybackService.getCurrentAdForMinute(position);
        res.status(200).json(adData);
    });

    /**
     * Estado del sistema de reproducción por minutos
     * GET /api/v1/ads/minute-playback/status
     */
    getMinutePlaybackStatus = asyncHandler(async (req, res) => {
        const status = await minutePlaybackService.getMinutePlaybackStatus();
        res.status(200).json(status);
    });

    /**
     * Obtener programación de minutos por adId
     * GET /api/v1/ads/minute-schedule?adId=xxx
     */
    getMinuteSchedule = asyncHandler(async (req, res) => {
        const { date, adId } = req.query;

        if (!adId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'adId parameter is required'
            });
        }

        const schedule = await minutePlaybackService.getMinuteSchedule(adId, date);
        res.status(200).json(schedule);
    });




}

export default new MinutePlaybackController();