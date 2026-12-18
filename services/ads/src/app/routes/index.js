import { Router } from 'express';
import minutePlaybackRoutes from './minutePlaybackRoutes.js';
import userAdRoutes from './userAdRoutes.js';
import adminAdRoutes from './adminAdRoutes.js';
import pricingRoutes from './pricingRoutes.js';
import internalRoutes from './internalRoutes.js';

export default (io) => {
    const router = Router();

    // Sistema de reproducción por minutos
    router.use('/ads', minutePlaybackRoutes);
    
    // Rutas simplificadas para usuarios
    router.use('/user/ads', userAdRoutes);
    
    // Rutas simplificadas para administradores
    router.use('/admin', adminAdRoutes);
    
    // Rutas de precios
    router.use('/pricing', pricingRoutes);
    
    // Rutas internas (protegidas)
    router.use('/', internalRoutes);

    return router;
};