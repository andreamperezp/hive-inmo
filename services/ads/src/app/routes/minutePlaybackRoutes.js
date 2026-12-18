import { Router } from 'express';
import minutePlaybackController from '../controllers/minutePlaybackController.js';
import adAllPositionsController from '../controllers/adAllPositionsController.js';

const router = Router();

// Obtener anuncio actual basado en sistema de minutos
router.get('/minute-position/:position/now', minutePlaybackController.getCurrentAdForMinute);

// Obtener anuncios de todas las posiciones
router.get('/all-positions/now', adAllPositionsController.getAllPositionsNow);

// Estado del sistema de reproducción por minutos
router.get('/minute-playback/status', minutePlaybackController.getMinutePlaybackStatus);

// Obtener programación de minutos por adId
router.get('/minute-schedule', minutePlaybackController.getMinuteSchedule);

export default router;