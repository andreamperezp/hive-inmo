import dbManager from '../../database/manager.js';
import { PAYMENTS_ENABLED, UNLIMITED_PLAN_KEY } from '../config/features.js';
import { formatUserResponse } from '../utils/responseFormatter.js';

const { User, Role, BusinessProfile, Contact, UserSubscription, SubscriptionPlan } = dbManager.models;

class ProfileService {
    async createProfile(userId, roleKey, profileData) {
        if (roleKey === 'persona') {
            return null; // Datos ya están en User table
        }

        if (roleKey === 'empresa' || roleKey === 'parque_industrial') {
            return await this._createBusinessProfile(userId, roleKey, profileData);
        }

        return null;
    }

    async getFullUserProfile(userId) {
        const { Payment } = dbManager.models;
        
        const [user, contactsCount, activeSubscription] = await Promise.all([
            User.findByPk(userId, {
                attributes: { exclude: ['passwordHash'] },
                include: [
                    { model: Role, as: 'role', attributes: ['key', 'name'] },
                    { model: BusinessProfile, as: 'businessProfile', required: false }
                ]
            }),
            Contact.count({ where: { userId } }),
            UserSubscription.findOne({
                where: { userId, status: 'active' },
                include: [{ model: SubscriptionPlan, as: 'plan', attributes: ['id', 'name', 'key', 'price', 'currency'] }],
                order: [['created_at', 'DESC']]
            })
        ]);

        if (!user) {
            throw new Error('User not found');
        }

        // Si hay suscripción activa, obtener datos de MP
        let subscription = null;
        if (activeSubscription) {
            subscription = {
                id: activeSubscription.plan.id,
                name: activeSubscription.plan.name,
                key: activeSubscription.plan.key,
                price: activeSubscription.plan.price,
                currency: activeSubscription.plan.currency
            };

            // Obtener preapprovalId y consultar MP
            const payment = await Payment.findOne({
                where: {
                    userId,
                    referenceId: activeSubscription.id,
                    paymentType: 'subscription',
                    status: 'approved'
                },
                order: [['created_at', 'DESC']]
            });

            if (payment?.metadata?.preapprovalId) {
                try {
                    const { preApprovalClient } = await import('../config/mercadoPago.js');
                    const preapproval = await preApprovalClient.get({ id: payment.metadata.preapprovalId });
                    
                    subscription.nextPaymentDate = preapproval.next_payment_date || activeSubscription.endDate;
                    subscription.lastChargedDate = preapproval.summarized?.last_charged_date || activeSubscription.startDate;
                } catch (error) {
                    console.warn('⚠️ Error obteniendo datos de MP:', error.message);
                    // Fallback a datos de BD
                    subscription.nextPaymentDate = activeSubscription.endDate;
                    subscription.lastChargedDate = activeSubscription.startDate;
                }
            } else {
                // Sin preapproval, usar datos de BD
                subscription.nextPaymentDate = null;
                subscription.lastChargedDate = null;
            }
        } else if (user.planActual) {
            // Si no hay suscripción activa pero tiene planActual, buscar el plan
            const plan = await SubscriptionPlan.findOne({
                where: { key: user.planActual }
            });
            if (plan) {
                subscription = {
                    id: plan.id,
                    name: plan.name,
                    key: plan.key,
                    price: plan.price,
                    currency: plan.currency
                };
            }
        }

        return {
            ...formatUserResponse(user, user.role, user.businessProfile),
            contactsCount,
            ...(PAYMENTS_ENABLED
                ? { planKey: user.planActual || 'free', subscription }
                : { planKey: UNLIMITED_PLAN_KEY, subscription: { key: UNLIMITED_PLAN_KEY, name: null } })
        };
    }

    async getPublicUserProfile(userId, observerId = null) {
        const [user, contactsCount] = await Promise.all([
            User.findByPk(userId, {
                attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'province', 'city', 'industry', 'company', 'industrialSectors', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'linkedinUrl', 'websiteUrl', 'created_at', 'isActive'],
                include: [
                    { model: Role, as: 'role', attributes: ['key', 'name'] },
                    {
                        model: BusinessProfile, as: 'businessProfile', required: false,
                        attributes: ['representative', 'industry', 'province', 'locality', 'industrialSectors', 'bio', 'websiteUrl', 'linkedinUrl', 'employeesCount']
                    }
                ]
            }),
            Contact.count({ where: { userId } })
        ]);

        if (!user) {
            throw new Error('User not found');
        }

        const profile = this._formatPublicProfile(user, contactsCount);
        
        // Si hay observador, filtrar según su plan
        if (observerId) {
            const { filterUserFieldsByPlan } = await import('../utils/planFieldFilter.js');
            const observerPlan = await this._getUserPlan(observerId);
            return filterUserFieldsByPlan(profile, observerPlan);
        }
        
        return profile;
    }

    async updateUserProfile(userId, updateData) {
        const transaction = await dbManager.sequelize.transaction();

        try {
            // Validar bio si se proporciona
            if (updateData.bio !== undefined && updateData.bio !== null && updateData.bio.length > 2600) {
                throw new Error('Bio must not exceed 2600 characters');
            }

            const user = await User.findByPk(userId, {
                include: [{ model: Role, as: 'role' }],
                transaction
            });

            if (!user) {
                throw new Error('User not found');
            }

            // Actualizar según el tipo de usuario
            if (user.role.key === 'persona') {
                await this._updatePersonaProfile(user, updateData, transaction);
            } else if (user.role.key === 'empresa' || user.role.key === 'parque_industrial') {
                await this._updateBusinessProfile(user, updateData, transaction);
            } else {
                throw new Error('Invalid user role');
            }

            await transaction.commit();
            return await this.getFullUserProfile(userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updateAvatar(userId, avatarUrl) {
        if (!avatarUrl) {
            throw new Error('Invalid avatar URL');
        }

        const user = await this._findUserById(userId);
        await user.update({ avatarUrl });
    }

    async updateBanner(userId, bannerUrl) {
        if (!bannerUrl) {
            throw new Error('Invalid banner URL');
        }

        const user = await this._findUserById(userId);
        await user.update({ bannerUrl });
    }

    async changePassword(userId, currentPassword, newPassword) {
        const user = await User.scope('withPassword').findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        const isValidPassword = await user.checkPassword(currentPassword);
        if (!isValidPassword) {
            throw new Error('Current password is incorrect');
        }

        await user.update({ passwordHash: newPassword });
    }

    async requestEmailChange(userId, newEmail) {
        const { UserToken } = dbManager.models;

        const existingUser = await User.findOne({ where: { email: newEmail } });
        if (existingUser && existingUser.id !== userId) {
            throw new Error('Email already in use');
        }

        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        const crypto = await import('crypto');
        const token = crypto.randomBytes(32).toString('hex');
        
        const bcrypt = await import('bcrypt');
        const hashedToken = await bcrypt.hash(token, 10);

        await UserToken.create({
            userId,
            tokenHash: hashedToken,
            type: 'email_change',
            metadata: { newEmail },
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        
        const emailService = await import('./emailService.js');
        await emailService.default.sendEmailChangeVerification(
            newEmail,
            user.firstName || 'Usuario',
            token
        );

        return token;
    }

    async verifyEmailChangeByToken(token) {
        const { UserToken } = dbManager.models;
        const bcrypt = await import('bcrypt');

        const userTokens = await UserToken.findAll({
            where: {
                type: 'email_change',
                usedAt: null,
                expiresAt: { [dbManager.sequelize.Sequelize.Op.gt]: new Date() }
            }
        });

        let validToken = null;
        for (const userToken of userTokens) {
            const isValid = await bcrypt.compare(token, userToken.tokenHash);
            if (isValid) {
                validToken = userToken;
                break;
            }
        }

        if (!validToken) {
            throw new Error('Invalid or expired token');
        }

        const userId = validToken.userId;
        const newEmail = validToken.metadata.newEmail;

        const existingUser = await User.findOne({ where: { email: newEmail } });
        if (existingUser && existingUser.id !== userId) {
            throw new Error('Email already in use');
        }

        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        await user.update({
            email: newEmail,
            emailVerified: true
        });

        await validToken.update({ usedAt: new Date() });

        return { email: newEmail, userId };
    }

    async getUserStats(userId) {
        const { Contact, ContactRequest, CommunityRequest, CommunityInvitation, Community, Post, Comment, Reaction, Share } = dbManager.models;

        const user = await User.findByPk(userId, { attributes: ['email'] });
        if (!user) {
            throw new Error('User not found');
        }

        const [contactsCount, contactRequestsCount, communitiesCount,
            pendingInvitationsReceived, pendingRequestsSent,
            pendingInvitationsSent, pendingRequestsReceived,
            postsCount, commentsCount, reactionsGiven, reactionsReceived, sharesCount,
            communitiesCreated, communitiesJoined, communityMembersManaged] = await Promise.all([
                Contact.count({ where: { userId } }),
                ContactRequest.count({ where: { receiverId: userId, status: 'pending' } }),
                CommunityRequest.count({ where: { userId, status: 'approved' } }),
                // COMO USUARIO: Invitaciones que ME enviaron
                CommunityInvitation.count({
                    where: {
                        inviteeEmail: user.email,
                        status: 'pending',
                        expiresAt: { [dbManager.sequelize.Sequelize.Op.gt]: new Date() }
                    }
                }),
                // COMO USUARIO: Solicitudes que YO envié
                CommunityRequest.count({ where: { userId, status: 'pending' } }),
                // COMO ADMIN: Invitaciones que YO envié
                CommunityInvitation.count({
                    where: {
                        inviterId: userId,
                        status: 'pending',
                        expiresAt: { [dbManager.sequelize.Sequelize.Op.gt]: new Date() }
                    }
                }),
                // COMO ADMIN: Solicitudes que ME enviaron a mis comunidades
                CommunityRequest.count({
                    where: { status: 'pending' },
                    include: [{
                        model: Community,
                        as: 'community',
                        where: { creatorId: userId, isActive: true },
                        required: true
                    }]
                }),
                // ACTIVIDAD SOCIAL
                Post.count({ where: { userId, isDeleted: false } }),
                Comment.count({ where: { userId, isDeleted: false } }),
                Reaction.count({ where: { userId, isDeleted: false } }),
                Reaction.count({
                    where: { isDeleted: false },
                    include: [{
                        model: Post,
                        as: 'post',
                        where: { userId },
                        required: true
                    }]
                }),
                Share.count({ where: { userId, isDeleted: false } }),
                // COMUNIDADES EXPANDIDO
                Community.count({ where: { creatorId: userId, isActive: true } }),
                CommunityRequest.count({
                    where: { userId, status: 'approved' },
                    include: [{
                        model: Community,
                        as: 'community',
                        where: { isActive: true },
                        required: true
                    }]
                }),
                CommunityRequest.count({
                    where: { status: 'approved' },
                    include: [{
                        model: Community,
                        as: 'community',
                        where: { creatorId: userId, isActive: true },
                        required: true
                    }]
                })
            ]);

        return {
            contacts: {
                totalContacts: contactsCount,
                pendingRequests: contactRequestsCount
            },
            myCommunities: {
                participating: communitiesJoined,
                administrating: communitiesCreated,
                total: communitiesJoined + communitiesCreated,
                totalMembersManaged: communityMembersManaged
            },
            userPendingActions: {
                communityInvitations: pendingInvitationsReceived,
                communityRequests: pendingRequestsSent,
                total: pendingInvitationsReceived + pendingRequestsSent
            },
            adminPendingActions: {
                invitationsSent: pendingInvitationsSent,
                requestsToApprove: pendingRequestsReceived,
                total: pendingInvitationsSent + pendingRequestsReceived
            },
            socialActivity: {
                posts: postsCount,
                comments: commentsCount,
                reactionsGiven,
                reactionsReceived,
                shares: sharesCount
            }
        };
    }

    // Métodos helper privados
    async _findUserById(userId) {
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }
        return user;
    }

    _filterAllowedFields(updateData, allowedFields) {
        const filteredData = {};
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined) {
                filteredData[field] = updateData[field];
            }
        });
        return filteredData;
    }

    async _createBusinessProfile(userId, businessType, profileData) {
        if (!userId || !profileData) {
            throw new Error('userId and profileData are required');
        }

        const {
            representative, province, locality, address,
            industry, industrialSectors, linkedinUrl, websiteUrl,
            employeesCount, bio, statuteUrl
        } = profileData;

        return await BusinessProfile.create({
            userId, businessType, representative, province, locality, address,
            industry, industrialSectors, linkedinUrl, websiteUrl,
            employeesCount, bio, statuteUrl
        });
    }

    _formatPublicProfile(user, contactsCount = 0) {
        const baseProfile = {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            roleKey: user.role.key,
            isActive: user.isActive,
            avatarUrl: user.avatarUrl,
            bannerUrl: user.bannerUrl,
            bio: user.bio,
            memberSince: user.created_at
        };

        if (user.role.key === 'persona') {
            return {
                ...baseProfile,
                profile: {
                    province: user.province,
                    city: user.city,
                    industry: user.industry,
                    company: user.company,
                    industrialSectors: user.industrialSectors,
                    linkedinUrl: user.linkedinUrl,
                    websiteUrl: user.websiteUrl
                },
                contactsCount
            };
        }

        if (user.role.key === 'empresa' || user.role.key === 'parque_industrial') {
            const businessProfile = user.businessProfile;
            return {
                ...baseProfile,
                profile: {
                    businessName: user.firstName,
                    representative: businessProfile?.representative,
                    province: businessProfile?.province,
                    locality: businessProfile?.locality,
                    industry: businessProfile?.industry,
                    industrialSectors: businessProfile?.industrialSectors,
                    websiteUrl: businessProfile?.websiteUrl,
                    linkedinUrl: businessProfile?.linkedinUrl,
                    employeesCount: businessProfile?.employeesCount
                },
                contactsCount
            };
        }

        return { ...baseProfile, profile: {}, contactsCount };
    }

    async _updatePersonaProfile(user, updateData, transaction) {
        const allowedUserFields = ['firstName', 'lastName', 'phone', 'province', 'city', 'industry', 'company', 'industrialSectors', 'bio', 'linkedinUrl', 'websiteUrl'];
        const userFields = this._filterAllowedFields(updateData, allowedUserFields);

        if (Object.keys(userFields).length > 0) {
            await user.update(userFields, { transaction });
        }
    }

    async _updateBusinessProfile(user, updateData, transaction) {
        const ALLOWED_BUSINESS_FIELDS = [
            'representative', 'province', 'locality', 'address',
            'industry', 'industrialSectors', 'linkedinUrl', 'websiteUrl',
            'employeesCount'
        ];

        // Actualizar campos del User (phone, bio y businessName como firstName para empresas)
        const allowedUserFields = ['phone', 'bio'];
        if (updateData.businessName) {
            updateData.firstName = updateData.businessName;
            allowedUserFields.push('firstName');
        }
        const userFields = this._filterAllowedFields(updateData, allowedUserFields);
        if (Object.keys(userFields).length > 0) {
            await user.update(userFields, { transaction });
        }

        // Actualizar BusinessProfile
        const businessProfile = await BusinessProfile.findOne({
            where: { userId: user.id },
            transaction
        });

        if (businessProfile) {
            const businessFields = this._filterAllowedFields(updateData, ALLOWED_BUSINESS_FIELDS);
            if (Object.keys(businessFields).length > 0) {
                await businessProfile.update(businessFields, { transaction });
            }
        } else {
            // Si no existe BusinessProfile, crearlo si hay datos de negocio
            const businessFields = this._filterAllowedFields(updateData, ALLOWED_BUSINESS_FIELDS);

            if (Object.keys(businessFields).length > 0) {
                await BusinessProfile.create({
                    userId: user.id,
                    businessType: user.role.key,
                    ...businessFields
                }, { transaction });
            }
        }
    }

    /**
     * Obtener plan de suscripción del usuario
     */
    async _getUserPlan(userId) {
        const subscription = await UserSubscription.findOne({
            where: { userId, status: 'active' },
            include: [{
                model: SubscriptionPlan,
                as: 'plan',
                attributes: ['key']
            }]
        });
        
        return subscription?.plan?.key || 'free';
    }
}

export default new ProfileService();