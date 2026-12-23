import { Router } from 'express';
import { authenticateToken, requireRole } from '../middlewares/auth.js';
import adService from '../services/adService.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const checkId = (req, res, next) =>
    UUID.test(req.params.id) ? next() : res.status(422).json({ error: 'Validation Error', message: 'Invalid id' });

const handle = (fn) => async (req, res, next) => {
    try {
        await fn(req, res);
    } catch (error) {
        if (error.name === 'AdValidationError') {
            return res.status(422).json({ error: 'Validation Error', message: 'Revisá los campos marcados', fields: error.fields });
        }
        if (error.message === 'Ad not found') return res.status(404).json({ error: 'Not Found', message: error.message });
        if (error.message === 'Default ad') {
            return res.status(422).json({ error: 'Validation Error', message: 'El anuncio por defecto no se puede pausar ni eliminar: solo cambiarlo' });
        }
        if (error.message === 'Invalid event') return res.status(422).json({ error: 'Validation Error', message: error.message });
        next(error);
    }
};

// ----- Usuarios: anuncios vigentes y métricas -----
export const publicAdRoutes = Router();
publicAdRoutes.use(authenticateToken);
publicAdRoutes.get('/active', handle(async (req, res) => {
    res.status(200).json({ data: await adService.active() });
}));
publicAdRoutes.post('/:id/impression', checkId, handle(async (req, res) => {
    await adService.track(req.params.id, 'impression');
    res.status(204).end();
}));
publicAdRoutes.post('/:id/click', checkId, handle(async (req, res) => {
    await adService.track(req.params.id, 'click');
    res.status(204).end();
}));

// ----- Panel: gestión de anuncios (solo super_admin) -----
export const adminAdRoutes = Router();
adminAdRoutes.use(authenticateToken);
adminAdRoutes.use(requireRole(['super_admin']));
adminAdRoutes.get('/', handle(async (req, res) => {
    res.status(200).json(await adService.list({ status: req.query.status }));
}));
adminAdRoutes.get('/ending-soon', handle(async (req, res) => {
    res.status(200).json({ count: await adService.endingSoonCount() });
}));
adminAdRoutes.get('/:id', checkId, handle(async (req, res) => {
    res.status(200).json({ data: await adService.get(req.params.id) });
}));
adminAdRoutes.post('/', handle(async (req, res) => {
    res.status(201).json({ data: await adService.create(req.body || {}, req.user.userId) });
}));
adminAdRoutes.put('/:id', checkId, handle(async (req, res) => {
    res.status(200).json({ data: await adService.update(req.params.id, req.body || {}) });
}));
adminAdRoutes.patch('/:id/pause', checkId, handle(async (req, res) => {
    res.status(200).json({ data: await adService.setPaused(req.params.id, req.body?.paused) });
}));
adminAdRoutes.delete('/:id', checkId, handle(async (req, res) => {
    await adService.remove(req.params.id);
    res.status(204).end();
}));
