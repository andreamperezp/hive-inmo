import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { chatServiceUrl, chatServiceKey } from '../utils/chatServiceConfig.js';
import dbManager from '../../database/manager.js';
import tokenService from './tokenService.js';
import emailService from './emailService.js';
import profileService from './profileService.js';
import uploadToS3 from '../middlewares/uploadToS3.js';
import { TOKEN_CONFIG } from '../config/tokens.js';
import { formatUserResponse, formatRegisterResponse } from '../utils/responseFormatter.js';
import { APPROVAL_STATUS, requiresLicense } from '../config/accountReview.js';

const { User, Role, BusinessProfile, RefreshToken, SubscriptionPlan, UserSubscription } = dbManager.models;

class AuthService {
    async register(userData) {
        const { email, password, roleKey = 'persona' } = userData;
        const normalizedEmail = email.toLowerCase().trim();

        // Verificar si el usuario ya existe
        const existingUser = await User.findOne({ where: { email: normalizedEmail } });
        if (existingUser) {
            throw new Error('Email already exists');
        }

        // Obtener rol
        const role = await Role.findOne({ where: { key: roleKey } });
        if (!role) {
            throw new Error('Invalid role');
        }

        let user;
        if (roleKey === 'persona') {
            user = await this._createPersonaUser(userData, normalizedEmail, role.id);
        } else if (roleKey === 'empresa') {
            user = await this._createBusinessUser(userData, normalizedEmail, role.id, roleKey);
        }

        // Asignar plan gratuito automáticamente
        await this._assignFreePlan(user.id);

        // Crear room de chat con admin
        await this._createAdminChatRoom(user.id);

        // Enviar email unificado de bienvenida y verificación
        await this._sendWelcomeAndVerification(user, role);

        return formatRegisterResponse(user, role);
    }

    async login({ email, password }, res) {
        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.scope('withPassword').findOne({
            where: { email: normalizedEmail },
            include: [
                { model: Role, as: 'role', attributes: ['key', 'name'] },
                { model: BusinessProfile, as: 'businessProfile', required: false },
                { 
                    model: UserSubscription, 
                    as: 'subscriptions',
                    where: { status: 'active' },
                    required: false
                }
            ]
        });

        if (!user || !(await user.checkPassword(password))) {
            throw new Error('Invalid credentials');
        }
        if (user.isDeleted) {
            throw new Error('Account has been deleted');
        }
        if (!user.isActive) {
            throw new Error('Account is blocked');
        }
        if (user.approvalStatus === APPROVAL_STATUS.REJECTED) {
            throw new Error('Account was rejected');
        }

        if (!user.emailVerified) {
            await this._sendVerificationEmail(user);
            const error = new Error('Account is inactive');
            error.code = 403;
            throw error;
        }

        // Generar tokens y configurar cookies
        const { accessToken, refreshToken } = await this.generateTokenPair(user);
        this._setCookies(res, accessToken, refreshToken);

        return { user: formatUserResponse(user, user.role, user.businessProfile, user.subscriptions?.[0]) };
    }

    async refreshTokens(oldRefreshToken) {
        try {
            const decoded = jwt.verify(oldRefreshToken, TOKEN_CONFIG.REFRESH_TOKEN_SECRET);

            const storedToken = await RefreshToken.findOne({
                where: { jti: decoded.jti, isRevoked: false },
                include: [{ model: User, as: 'user', include: [{ model: Role, as: 'role' }] }]
            });

            if (!storedToken || !(await storedToken.validateToken(oldRefreshToken))) {
                throw new Error('Invalid refresh token');
            }

            if (storedToken.expiresAt < new Date() || !storedToken.user.isActive) {
                throw new Error('Token expired or account inactive');
            }

            // Revocar token viejo y generar nuevo par
            await storedToken.update({ isRevoked: true });
            const { accessToken, refreshToken } = await this.generateTokenPair(storedToken.user);

            return { accessToken, refreshToken, user: storedToken.user };
        } catch (error) {
            if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
                throw new Error('Invalid refresh token');
            }
            throw error;
        }
    }

    async resendVerificationEmail(permanentToken) {
        const decoded = await tokenService.verifyPermanentEmailToken(permanentToken);
        if (!decoded?.email) {
            throw new Error('Invalid token');
        }
        
        const user = await User.findOne({ where: { email: decoded.email } });
        if (!user) {
            throw new Error('User not found');
        }
        
        if (user.emailVerified) {
            throw new Error('Email already verified');
        }
        
        await this._sendVerificationEmail(user);
        return user.email;
    }

    async revokeAllRefreshTokens(userId) {
        await RefreshToken.update(
            { isRevoked: true },
            { where: { userId, isRevoked: false } }
        );
    }

    // Métodos helper privados
    async _createPersonaUser(userData, email, roleId) {
        const { firstName, lastName, phone, province, city, company, bio, industrialSectors } = userData;
        const occupation = String(userData.occupation || '').trim();
        const licensed = requiresLicense(occupation);
        
        if (!firstName || !lastName) {
            throw new Error('Missing required fields for persona role');
        }

        return await User.create({
            email,
            passwordHash: userData.password,
            phone, firstName, lastName, province, city, company, bio, industrialSectors,
            industry: userData.industry || occupation || null,
            occupation,
            ...(licensed ? this._licenseData(userData) : {}),
            approvalStatus: APPROVAL_STATUS.PENDING,
            roleId,
            emailVerified: process.env.NODE_ENV === 'test',
            isActive: true
        });
    }

    async _createBusinessUser(userData, email, roleId, roleKey) {
        const { businessName, representative, province, locality, address, logoFile, statuteFile } = userData;
        const industry = userData.industry || 'Inmobiliaria';

        if (!businessName || !representative || !province || !locality || !address) {
            throw new Error('Missing required fields for business role');
        }

        const user = await User.create({
            email,
            passwordHash: userData.password,
            phone: userData.phone,
            firstName: businessName,
            province, industry,
            city: locality,
            industrialSectors: userData.industrialSectors,
            bio: userData.bio,
            occupation: 'Inmobiliaria',
            brokerName: String(userData.brokerName || '').trim(),
            ...this._licenseData(userData),
            approvalStatus: APPROVAL_STATUS.PENDING,
            roleId,
            emailVerified: process.env.NODE_ENV === 'test',
            isActive: true
        });

        // Upload archivos si se proporcionan
        if (logoFile) {
            const avatarUrl = await uploadToS3('logos', logoFile, `${user.id}-logo`);
            await user.update({ avatarUrl });
        }

        let statuteUrl = null;
        if (statuteFile) {
            statuteUrl = await uploadToS3('statutes', statuteFile, `${user.id}-statute`);
        }

        // Crear perfil de negocio
        await profileService.createProfile(user.id, roleKey, {
            representative, province, locality, address, industry,
            industrialSectors: userData.industrialSectors,
            linkedinUrl: userData.linkedinUrl,
            websiteUrl: userData.websiteUrl,
            employeesCount: userData.employeesCount,
            bio: userData.bio,
            statuteUrl
        });

        return user;
    }

    _licenseData(userData) {
        const clean = (v) => (v == null ? null : String(v).trim() || null);
        return {
            licenseProvince: clean(userData.licenseProvince),
            licenseCity: clean(userData.licenseCity),
            licenseCollege: clean(userData.licenseCollege),
            licenseNumber: clean(userData.licenseNumber),
        };
    }

    async _sendVerificationEmail(user) {
        try {
            const verificationToken = await tokenService.createEmailVerificationToken(user.id);
            const permanentToken = await tokenService.createPermanentEmailToken(user.email);
            await emailService.sendEmailVerification(user.email, verificationToken, permanentToken);
        } catch (error) {
            console.error('⚠️ Failed to send verification email:', error.message);
        }
    }

    async _sendWelcomeAndVerification(user, role) {
        try {
            const verificationToken = await tokenService.createEmailVerificationToken(user.id);
            const permanentToken = await tokenService.createPermanentEmailToken(user.email);
            const userName = this._getUserDisplayName(user, role.key);
            const userRole = role.key;
            await emailService.sendWelcomeAndVerification(user.email, userName, userRole, verificationToken, permanentToken);
        } catch (error) {
            console.error('⚠️ Failed to send welcome and verification email:', error.message);
        }
    }

    _getUserDisplayName(user, roleKey) {
        if (roleKey === 'persona') {
            return `${user.firstName} ${user.lastName}`.trim();
        }
        return user.firstName || 'Usuario de hive';
    }

    async _createAdminChatRoom(userId) {
        try {
            const ADMIN_ID = '550e8400-e29b-41d4-a716-446655440000';
            const response = await fetch(`${chatServiceUrl()}/chat/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${chatServiceKey()}`
                },
                body: JSON.stringify({
                    user1: userId,
                    user2: ADMIN_ID,
                    isWithAdmin: true,
                    isAdminConsultant: false
                })
            });

            if (!response.ok) {
                console.error('⚠️ Failed to create admin chat room:', response.statusText);
            }
        } catch (error) {
            console.error('⚠️ Error creating admin chat room:', error.message);
        }
    }

    _getRoleDisplayName(roleKey) {
        const roleNames = {
            persona: 'Persona',
            empresa: 'Inmobiliaria',
            parque_industrial: 'Inmobiliaria',
            super_admin: 'Administrador'
        };
        return roleNames[roleKey] || 'Usuario';
    }

    async _assignFreePlan(userId) {
        try {
            // Obtener plan gratuito
            const freePlan = await SubscriptionPlan.findOne({ where: { key: 'free' } });
            if (!freePlan) {
                console.error('Plan gratuito no encontrado');
                return;
            }

            // Crear suscripción activa al plan gratuito
            await UserSubscription.create({
                userId,
                planId: freePlan.id,
                status: 'active',
                startDate: new Date(),
                endDate: new Date(Date.now() + freePlan.durationDays * 24 * 60 * 60 * 1000),
                autoRenew: true
            });
        } catch (error) {
            console.error('Error asignando plan gratuito:', error);
        }
    }

    _setCookies(res, accessToken, refreshToken) {
        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        };

        res.cookie('accessToken', accessToken, {
            ...cookieOptions,
            maxAge: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES_MS
        });

        const apiVersion = process.env.VERSION || '1';
        res.cookie('refreshToken', refreshToken, {
            ...cookieOptions,
            maxAge: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS,
            path: `/api/v${apiVersion}/auth/refresh`
        });
    }

    generateAccessToken(user) {
        if (!user?.id) throw new Error('Invalid user data for token generation');
        
        return jwt.sign(
            { userId: user.id, email: user.email, roleId: user.roleId },
            TOKEN_CONFIG.ACCESS_TOKEN_SECRET,
            { expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES_IN }
        );
    }

    generateRefreshToken(user, jti) {
        if (!user?.id) throw new Error('Invalid user data for token generation');
        
        return jwt.sign(
            { userId: user.id, email: user.email, roleId: user.roleId, jti },
            TOKEN_CONFIG.REFRESH_TOKEN_SECRET,
            { expiresIn: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_IN }
        );
    }

    async generateTokenPair(user) {
        const jti = uuidv4();
        const accessToken = this.generateAccessToken(user);
        const refreshToken = this.generateRefreshToken(user, jti);

        await RefreshToken.create({
            userId: user.id,
            tokenHash: refreshToken,
            jti,
            expiresAt: new Date(Date.now() + TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS)
        });

        return { accessToken, refreshToken };
    }
}

export default new AuthService();