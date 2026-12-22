import { Op, fn, col, literal } from 'sequelize';
import dbManager from '../../database/manager.js';
import uploadToS3 from '../middlewares/uploadToS3.js';

const { Ad, AdDailyStat } = dbManager.models;

export const PLACEMENTS = ['feed', 'sidebar'];
export const FEED_AD_EVERY = 5; // un anuncio cada 5 publicaciones

// Fecha de hoy en Argentina (YYYY-MM-DD), para que el anuncio se prenda y apague a medianoche local.
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());

const statusOf = (ad, day = today()) => {
    if (ad.endsAt < day) return 'finished';
    if (ad.paused) return 'paused';
    if (ad.startsAt > day) return 'scheduled';
    return 'active';
};

const domainOf = (url) => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

const toAdmin = (ad) => {
    const j = ad.toJSON();
    return {
        id: j.id, placement: j.placement, advertiser: j.advertiser, body: j.body, title: j.title,
        ctaText: j.ctaText, linkUrl: j.linkUrl, imageUrl: j.imageUrl, startsAt: j.startsAt, endsAt: j.endsAt,
        paused: j.paused, impressions: j.impressions, clicks: j.clicks,
        ctr: j.impressions ? Math.round((j.clicks / j.impressions) * 1000) / 10 : null,
        status: statusOf(j), createdAt: j.created_at
    };
};

const toPublic = (ad) => ({
    id: ad.id, placement: ad.placement, advertiser: ad.advertiser, body: ad.body, title: ad.title,
    ctaText: ad.ctaText, linkUrl: ad.linkUrl, domain: domainOf(ad.linkUrl), imageUrl: ad.imageUrl
});

const httpUrl = (v) => {
    try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol); } catch { return false; }
};
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

const validationError = (fields) => {
    const err = new Error('Validation failed');
    err.name = 'AdValidationError';
    err.fields = fields;
    return err;
};

// Valida y arma los datos. "partial" para ediciones.
const buildData = async (input = {}, { partial = false } = {}) => {
    const d = {};
    const errors = {};
    const take = (k, max) => {
        if (input[k] === undefined) { if (!partial) errors[k] = 'Requerido'; return; }
        const v = String(input[k] ?? '').trim();
        if (!v) { errors[k] = 'Requerido'; return; }
        if (max && v.length > max) { errors[k] = `Máximo ${max} caracteres`; return; }
        d[k] = v;
    };
    if (input.placement !== undefined || !partial) {
        if (!PLACEMENTS.includes(input.placement)) errors.placement = 'Elegí dónde se muestra';
        else d.placement = input.placement;
    }
    take('advertiser', 120);
    take('title', 120);
    if (input.body !== undefined) {
        const b = String(input.body || '').trim();
        if (b.length > 600) errors.body = 'Máximo 600 caracteres'; else d.body = b || null;
    }
    const placement = d.placement || input.placement;
    if (!partial && placement === 'feed' && !d.body && !errors.body) errors.body = 'Requerido';
    if (input.ctaText !== undefined) {
        const c = String(input.ctaText || '').trim();
        if (c.length > 40) errors.ctaText = 'Máximo 40 caracteres'; else d.ctaText = c || 'Ver más';
    }
    if (input.linkUrl !== undefined || !partial) {
        const l = String(input.linkUrl || '').trim();
        if (!httpUrl(l)) errors.linkUrl = 'Tiene que empezar con http:// o https://'; else d.linkUrl = l;
    }
    for (const k of ['startsAt', 'endsAt']) {
        if (input[k] !== undefined || !partial) {
            if (!isDate(input[k])) errors[k] = 'Fecha inválida'; else d[k] = input[k];
        }
    }
    if (input.image) {
        try {
            d.imageUrl = await uploadToS3('ads', input.image, `ad-${(d.advertiser || 'anuncio').slice(0, 30)}`);
        } catch (e) {
            errors.image = e.message || 'No pudimos subir la imagen';
        }
    } else if (!partial) {
        errors.image = 'Requerida';
    }
    return { d, errors };
};

const adService = {
    async list({ status } = {}) {
        const ads = await Ad.findAll({ order: [['starts_at', 'DESC'], ['created_at', 'DESC']] });
        const items = ads.map(toAdmin);
        const counts = { all: items.length, active: 0, scheduled: 0, paused: 0, finished: 0 };
        items.forEach((i) => { counts[i.status] += 1; });
        const day = today();
        const monthStart = `${day.slice(0, 8)}01`;
        const [month] = await AdDailyStat.findAll({
            attributes: [[fn('COALESCE', fn('SUM', col('impressions')), 0), 'impressions'], [fn('COALESCE', fn('SUM', col('clicks')), 0), 'clicks']],
            where: { day: { [Op.gte]: monthStart } },
            raw: true
        });
        return {
            data: status && status !== 'all' ? items.filter((i) => i.status === status) : items,
            counts,
            month: { impressions: Number(month?.impressions || 0), clicks: Number(month?.clicks || 0) }
        };
    },

    async get(id) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        return toAdmin(ad);
    },

    async create(input, adminId) {
        const { d, errors } = await buildData(input);
        if (!errors.endsAt && !errors.startsAt && d.endsAt < d.startsAt) errors.endsAt = 'Tiene que ser igual o posterior al inicio';
        if (Object.keys(errors).length) throw validationError(errors);
        const ad = await Ad.create({ ...d, createdBy: adminId });
        return toAdmin(ad);
    },

    async update(id, input) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        const { d, errors } = await buildData(input, { partial: true });
        const starts = d.startsAt || ad.startsAt;
        const ends = d.endsAt || ad.endsAt;
        if (!errors.endsAt && ends < starts) errors.endsAt = 'Tiene que ser igual o posterior al inicio';
        const placement = d.placement || ad.placement;
        const body = d.body !== undefined ? d.body : ad.body;
        if (placement === 'feed' && !body) errors.body = 'Requerido';
        if (Object.keys(errors).length) throw validationError(errors);
        await ad.update(d);
        return toAdmin(ad);
    },

    async setPaused(id, paused) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        await ad.update({ paused: !!paused });
        return toAdmin(ad);
    },

    async remove(id) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        await AdDailyStat.destroy({ where: { adId: id } });
        await ad.destroy();
    },

    // Anuncios vigentes hoy, mezclados para rotar entre anunciantes.
    async active() {
        const day = today();
        const ads = await Ad.findAll({
            where: { paused: false, startsAt: { [Op.lte]: day }, endsAt: { [Op.gte]: day } }
        });
        const shuffle = (arr) => arr.map((a) => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
        const all = shuffle(ads.map(toPublic));
        return {
            feed: all.filter((a) => a.placement === 'feed'),
            sidebar: all.filter((a) => a.placement === 'sidebar'),
            feedEvery: FEED_AD_EVERY
        };
    },

    async track(id, kind) {
        if (!['impression', 'click'].includes(kind)) throw new Error('Invalid event');
        const ad = await Ad.findByPk(id, { attributes: ['id'] });
        if (!ad) throw new Error('Ad not found');
        const field = kind === 'click' ? 'clicks' : 'impressions';
        await Ad.increment(field, { by: 1, where: { id } });
        const day = today();
        const [stat] = await AdDailyStat.findOrCreate({ where: { adId: id, day }, defaults: { adId: id, day } });
        await stat.increment(field, { by: 1 });
    }
};

export default adService;
