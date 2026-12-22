import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import emailService from './emailService.js';
import { APPROVAL_STATUS, APPROVAL_STATUSES } from '../config/accountReview.js';

const { User, Role, BusinessProfile } = dbManager.models;

const REVIEW_ATTRIBUTES = [
    'id', 'email', 'firstName', 'lastName', 'phone', 'province', 'city', 'company',
    'occupation', 'brokerName', 'licenseProvince', 'licenseCity', 'licenseCollege', 'licenseNumber',
    'approvalStatus', 'reviewedAt', 'rejectionReason', 'avatarUrl', 'created_at'
];

const displayName = (u) =>
    u.role?.key === 'persona' ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : (u.firstName || 'Usuario de hive');

const toItem = (u) => ({
    id: u.id,
    name: displayName(u),
    email: u.email,
    phone: u.phone,
    accountType: u.role?.key === 'persona' ? 'persona' : 'inmobiliaria',
    occupation: u.occupation,
    company: u.company,
    province: u.province,
    city: u.city || u.businessProfile?.locality || null,
    address: u.businessProfile?.address || null,
    representative: u.businessProfile?.representative || null,
    broker: u.brokerName || null,
    license: u.licenseNumber ? {
        province: u.licenseProvince,
        city: u.licenseCity,
        college: u.licenseCollege,
        number: u.licenseNumber,
    } : null,
    status: u.approvalStatus,
    reviewedAt: u.reviewedAt,
    rejectionReason: u.rejectionReason,
    avatarUrl: u.avatarUrl,
    createdAt: u.created_at || u.createdAt,
});

class AccountReviewService {
    async list({ status = APPROVAL_STATUS.PENDING, page = 1, limit = 20, search } = {}) {
        if (!APPROVAL_STATUSES.includes(status)) throw new Error('Invalid status filter');
        const p = Math.max(1, parseInt(page, 10) || 1);
        const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const where = { approvalStatus: status, isDeleted: false };
        if (search) {
            const like = { [Op.iLike]: `%${search}%` };
            where[Op.or] = [{ email: like }, { firstName: like }, { lastName: like }];
        }
        const { rows, count } = await User.findAndCountAll({
            where,
            attributes: REVIEW_ATTRIBUTES,
            include: [
                { model: Role, as: 'role', attributes: ['key'], where: { key: { [Op.ne]: 'super_admin' } } },
                { model: BusinessProfile, as: 'businessProfile', required: false, attributes: ['locality', 'address', 'representative'] },
            ],
            order: [['created_at', status === APPROVAL_STATUS.PENDING ? 'ASC' : 'DESC']],
            limit: l,
            offset: (p - 1) * l,
        });
        const counts = await this.counts();
        return {
            data: rows.map(toItem),
            counts,
            pagination: { page: p, limit: l, total: count, totalPages: Math.ceil(count / l) },
        };
    }

    async counts() {
        const rows = await User.findAll({
            attributes: ['approvalStatus', [dbManager.sequelize.fn('COUNT', dbManager.sequelize.col('User.id')), 'n']],
            where: { isDeleted: false },
            include: [{ model: Role, as: 'role', attributes: [], where: { key: { [Op.ne]: 'super_admin' } } }],
            group: ['approvalStatus'],
            raw: true,
        });
        const out = { pending: 0, approved: 0, rejected: 0 };
        rows.forEach((r) => { out[r.approvalStatus] = Number(r.n); });
        return out;
    }

    async review(userId, decision, adminId, reason = null) {
        if (!['approve', 'reject'].includes(decision)) throw new Error('Invalid decision');
        const user = await User.findByPk(userId, {
            attributes: REVIEW_ATTRIBUTES,
            include: [
                { model: Role, as: 'role', attributes: ['key'] },
                { model: BusinessProfile, as: 'businessProfile', required: false, attributes: ['locality', 'address', 'representative'] },
            ],
        });
        if (!user) throw new Error('User not found');
        if (user.role?.key === 'super_admin') throw new Error('Invalid decision');

        const approved = decision === 'approve';
        await user.update({
            approvalStatus: approved ? APPROVAL_STATUS.APPROVED : APPROVAL_STATUS.REJECTED,
            reviewedAt: new Date(),
            reviewedBy: adminId || null,
            rejectionReason: approved ? null : (reason ? String(reason).slice(0, 1000) : null),
        });

        try {
            if (approved) await emailService.sendAccountApproved(user.email, displayName(user));
            else await emailService.sendAccountRejected(user.email, displayName(user), user.rejectionReason);
        } catch (error) {
            console.error('⚠️ No se pudo enviar el mail de revisión:', error.message);
        }

        return toItem(user);
    }
}

export default new AccountReviewService();
