import { Op, fn, col, literal } from 'sequelize';
import dbManager from '../../database/manager.js';
import uploadToS3 from '../middlewares/uploadToS3.js';

const { Ad, AdDailyStat } = dbManager.models;

export const PLACEMENTS = ['feed', 'left', 'right_top', 'right_bottom'];
export const FEED_EVERY_OPTIONS = [3, 5, 10];
const DEFAULT_FEED_EVERY = 5;
export const ENDING_SOON_DAYS = 3;

// Espacios de la página de inicio, con la medida de imagen recomendada
export const SLOTS = {
    left: { label: 'Banner largo · izquierda', size: '300 × 600' },
    right_top: { label: 'Cuadrado · derecha arriba', size: '600 × 600' },
    right_bottom: { label: 'Cuadrado · derecha abajo', size: '600 × 600' },
    feed: { label: 'Feed', size: '1200 × 660' }
};

// Anuncios propios de hive que ocupan cada espacio cuando no hay otro vigente.
// Las imágenes viven en la web (apps/front/public/ads).
const DEFAULT_ADS = {
    left: { advertiser: 'hive', title: 'Sumá a tus colegas', body: null, ctaText: 'Ver mi red', linkUrl: '/red', imageUrl: '/ads/default-left.svg' },
    right_top: { advertiser: 'hive', title: 'Sumate a una comunidad', body: null, ctaText: 'Ver comunidades', linkUrl: '/comunidades', imageUrl: '/ads/default-right-top.svg' },
    right_bottom: { advertiser: 'hive', title: 'Completá tu perfil', body: null, ctaText: 'Ir a mi perfil', linkUrl: '/perfil', imageUrl: '/ads/default-right-bottom.svg' },
    feed: { advertiser: 'hive', title: 'Creá tu comunidad', body: 'Juntá a los colegas de tu zona o de tu rubro en una comunidad de hive.', ctaText: 'Ver comunidades', linkUrl: '/comunidades', imageUrl: '/ads/default-feed.svg', feedEvery: DEFAULT_FEED_EVERY }
};

const DAY_MS = 24 * 60 * 60 * 1000;
const ms = (d) => (d ? new Date(d).getTime() : null);

const statusOf = (ad, now = Date.now()) => {
    if (ad.isDefault) return 'default';
    if (ms(ad.endsAt) < now) return 'finished';
    if (ad.paused) return 'paused';
    if (ms(ad.startsAt) > now) return 'scheduled';
    return 'active';
};

// Cuánto falta para que termine un anuncio activo (solo si es dentro de ENDING_SOON_DAYS)
const endingInfo = (ad, now = Date.now()) => {
    if (statusOf(ad, now) !== 'active') return null;
    const left = ms(ad.endsAt) - now;
    if (left > ENDING_SOON_DAYS * DAY_MS) return null;
    const hours = Math.max(1, Math.ceil(left / (60 * 60 * 1000)));
    return hours < 24 ? { hours } : { days: Math.floor(left / DAY_MS) };
};

const domainOf = (url) => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

const toAdmin = (ad) => {
    const j = ad.toJSON();
    return {
        id: j.id, placement: j.placement, advertiser: j.advertiser, body: j.body, title: j.title,
        ctaText: j.ctaText, linkUrl: j.linkUrl, imageUrl: j.imageUrl, startsAt: j.startsAt, endsAt: j.endsAt,
        paused: j.paused, impressions: j.impressions, clicks: j.clicks, isDefault: j.isDefault,
        ctr: j.impressions ? Math.round((j.clicks / j.impressions) * 1000) / 10 : null,
        status: statusOf(j), endingSoon: endingInfo(j), createdAt: j.created_at
    };
};

const toPublic = (ad) => ({
    id: ad.id, placement: ad.placement, advertiser: ad.advertiser, body: ad.body, title: ad.title,
    ctaText: ad.ctaText, linkUrl: ad.linkUrl, domain: domainOf(ad.linkUrl), imageUrl: ad.imageUrl
});

// Link externo (http/https) o una sección de hive ("/comunidades")
const httpUrl = (v) => {
    if (/^\/[\w\-/]*$/.test(v)) return true;
    try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol); } catch { return false; }
};
// Fecha y hora en formato ISO (con zona horaria)
const toDate = (v) => {
    if (!v) return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
};

const validationError = (fields) => {
    const err = new Error('Validation failed');
    err.name = 'AdValidationError';
    err.fields = fields;
    return err;
};

// Valida y arma los datos. "partial" para ediciones.
const buildData = async (input = {}, { partial = false, isDefault = false } = {}) => {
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
    if (isDefault) delete d.placement; // el anuncio por defecto no cambia de espacio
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
    if (!isDefault) {
        for (const k of ['startsAt', 'endsAt']) {
            if (input[k] !== undefined || !partial) {
                const v = toDate(input[k]);
                if (!v) errors[k] = 'Fecha y hora inválidas'; else d[k] = v;
            }
        }
    }
    if (isDefault && input.feedEvery !== undefined) {
        const n = Number(input.feedEvery);
        if (!FEED_EVERY_OPTIONS.includes(n)) errors.feedEvery = 'Elegí cada cuántas publicaciones'; else d.feedEvery = n;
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

const checkDates = (starts, ends, errors) => {
    if (errors.startsAt || errors.endsAt || !starts || !ends) return;
    if (ms(ends) <= ms(starts)) errors.endsAt = 'Tiene que ser posterior al inicio';
    else if (ms(ends) <= Date.now()) errors.endsAt = 'Tiene que ser una fecha y hora futura';
};

// Cada espacio tiene siempre su anuncio por defecto: si falta, se crea.
const ensureDefaults = async () => {
    const existing = await Ad.findAll({ where: { isDefault: true }, attributes: ['placement'], raw: true });
    const have = new Set(existing.map((a) => a.placement));
    for (const placement of PLACEMENTS) {
        if (!have.has(placement)) await Ad.create({ placement, isDefault: true, ...DEFAULT_ADS[placement] });
    }
};

const adService = {
    async list({ status } = {}) {
        await ensureDefaults();
        const ads = await Ad.findAll({ order: [['starts_at', 'DESC NULLS LAST'], ['created_at', 'DESC']] });
        const all = ads.map(toAdmin);
        const items = all.filter((i) => !i.isDefault);
        const defaults = all.filter((i) => i.isDefault);
        const counts = { all: items.length, active: 0, scheduled: 0, paused: 0, finished: 0, endingSoon: 0 };
        items.forEach((i) => { counts[i.status] += 1; if (i.endingSoon) counts.endingSoon += 1; });
        const feedDefault = ads.find((a) => a.isDefault && a.placement === 'feed');
        const slots = PLACEMENTS.map((placement) => {
            const active = items.filter((i) => i.placement === placement && i.status === 'active');
            return {
                placement, ...SLOTS[placement],
                active,
                default: defaults.find((d) => d.placement === placement) || null,
                ...(placement === 'feed' ? { feedEvery: feedDefault?.feedEvery || DEFAULT_FEED_EVERY } : {})
            };
        });
        const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
        const monthStart = `${day.slice(0, 8)}01`;
        const [month] = await AdDailyStat.findAll({
            attributes: [[fn('COALESCE', fn('SUM', col('impressions')), 0), 'impressions'], [fn('COALESCE', fn('SUM', col('clicks')), 0), 'clicks']],
            where: { day: { [Op.gte]: monthStart } },
            raw: true
        });
        return {
            data: status && status !== 'all' ? items.filter((i) => i.status === status) : items,
            counts,
            slots,
            feedEveryOptions: FEED_EVERY_OPTIONS,
            endingSoonDays: ENDING_SOON_DAYS,
            month: { impressions: Number(month?.impressions || 0), clicks: Number(month?.clicks || 0) }
        };
    },

    // Para el número del menú del panel
    async endingSoonCount() {
        const now = new Date();
        return Ad.count({
            where: {
                isDefault: false, paused: false,
                startsAt: { [Op.lte]: now },
                endsAt: { [Op.gte]: now, [Op.lte]: new Date(now.getTime() + ENDING_SOON_DAYS * DAY_MS) }
            }
        });
    },

    async get(id) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        return toAdmin(ad);
    },

    async create(input, adminId) {
        const { d, errors } = await buildData(input);
        checkDates(d.startsAt, d.endsAt, errors);
        if (Object.keys(errors).length) throw validationError(errors);
        const ad = await Ad.create({ ...d, isDefault: false, createdBy: adminId });
        return toAdmin(ad);
    },

    async update(id, input) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        const { d, errors } = await buildData(input, { partial: true, isDefault: ad.isDefault });
        if (!ad.isDefault && (d.startsAt || d.endsAt)) {
            const starts = d.startsAt || ad.startsAt;
            const ends = d.endsAt || ad.endsAt;
            if (!errors.endsAt && ms(ends) <= ms(starts)) errors.endsAt = 'Tiene que ser posterior al inicio';
            else if (!errors.endsAt && d.endsAt && ms(ends) <= Date.now()) errors.endsAt = 'Tiene que ser una fecha y hora futura';
        }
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
        if (ad.isDefault) throw new Error('Default ad');
        await ad.update({ paused: !!paused });
        return toAdmin(ad);
    },

    async remove(id) {
        const ad = await Ad.findByPk(id);
        if (!ad) throw new Error('Ad not found');
        if (ad.isDefault) throw new Error('Default ad'); // obligatorio: se puede cambiar, no borrar
        await AdDailyStat.destroy({ where: { adId: id } });
        await ad.destroy();
    },

    // Anuncios vigentes ahora. Si un espacio no tiene ninguno, va su anuncio por defecto.
    async active() {
        await ensureDefaults();
        const now = new Date();
        const ads = await Ad.findAll({
            where: {
                [Op.or]: [
                    { isDefault: true },
                    { paused: false, startsAt: { [Op.lte]: now }, endsAt: { [Op.gt]: now } }
                ]
            }
        });
        const shuffle = (arr) => arr.map((a) => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
        const pick = (placement) => {
            const paid = shuffle(ads.filter((a) => a.placement === placement && !a.isDefault));
            const def = ads.filter((a) => a.placement === placement && a.isDefault);
            return (paid.length ? paid : def).map(toPublic);
        };
        const feedDefault = ads.find((a) => a.isDefault && a.placement === 'feed');
        return {
            feed: pick('feed'),
            left: pick('left')[0] || null,
            rightTop: pick('right_top')[0] || null,
            rightBottom: pick('right_bottom')[0] || null,
            feedEvery: feedDefault?.feedEvery || DEFAULT_FEED_EVERY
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
