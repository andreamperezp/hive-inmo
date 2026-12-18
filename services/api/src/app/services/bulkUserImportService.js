import * as XLSX from 'xlsx';
import crypto from 'crypto';
import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import tokenService from './tokenService.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';
import { validateExcelRow } from '../validators/bulkImportValidators.js';

const {
    User, Role, Community, CommunityMember, SubscriptionPlan, UserSubscription, CommunityInvitation, CommunityRequest
} = dbManager.models;

// Contraseña temporal para todos los usuarios importados
const TEMPORARY_PASSWORD = 'Password123!';

// Columnas esperadas en el Excel
const EXPECTED_COLUMNS = {
    email: ['email', 'correo', 'e-mail', 'mail'],
    firstName: ['firstname', 'nombre', 'first_name', 'name'],
    lastName: ['lastname', 'apellido', 'last_name', 'surname'],
    phone: ['phone', 'telefono', 'teléfono', 'tel', 'celular', 'teléfono (opcional)', 'telefono (opcional)'],
    province: ['province', 'provincia', 'estado', 'provincia (opcional)'],
    city: ['city', 'ciudad', 'localidad', 'ciudad (opcional)'],
    company: ['company', 'empresa', 'compañia', 'compania', 'organización', 'organizacion', 'empresa (opcional)']
};

class BulkUserImportService {

    /**
     * Procesa un archivo Excel y crea usuarios masivamente
     * @param {Buffer} fileBuffer - Buffer del archivo Excel
     * @param {string} communityId - ID de la comunidad
     * @param {string} inviterId - ID del usuario que invita
     * @returns {Object} Resultado del procesamiento
     */
    async processExcelFile(fileBuffer, communityId, inviterId) {
        // Verificar que la comunidad existe y el usuario tiene permisos
        const community = await this._validateCommunityAndPermissions(communityId, inviterId);

        // Obtener información del invitador
        const inviter = await User.findByPk(inviterId);
        if (!inviter) {
            throw new Error('Inviter not found');
        }

        // Parsear Excel
        const rows = this._parseExcel(fileBuffer);

        if (rows.length === 0) {
            throw new Error('El archivo Excel está vacío o no tiene datos válidos');
        }

        // Obtener rol "persona"
        const personaRole = await Role.findOne({ where: { key: 'persona' } });
        if (!personaRole) {
            throw new Error('Role "persona" not found');
        }

        // --- FASE 1: VALIDACIÓN GLOBAL ---
        const errors = [];
        const seenEmails = new Set();
        const validRowsData = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowIndex = i + 2; // +2 porque la fila 1 es el header

            // 1. Validación de esquema
            const validationErrors = validateExcelRow(row, rowIndex);
            if (validationErrors.length > 0) {
                errors.push({
                    row: rowIndex,
                    email: row.email || 'N/A',
                    reason: validationErrors.join('; ')
                });
                continue;
            }

            const normalizedEmail = row.email.toLowerCase().trim();

            // 2. Validación de duplicados en el mismo Excel
            if (seenEmails.has(normalizedEmail)) {
                errors.push({
                    row: rowIndex,
                    email: row.email,
                    reason: 'Email duplicado en el mismo archivo Excel'
                });
                continue;
            }
            seenEmails.add(normalizedEmail);

            // 3. Validación de duplicados en la plataforma (Incluyendo eliminados)
            const user = await User.scope('includeDeleted').findOne({ where: { email: normalizedEmail } });
            if (user) {
                // Si el usuario existe pero está eliminado, reportarlo como error de fila
                if (user.isDeleted) {
                    errors.push({
                        row: rowIndex,
                        email: row.email,
                        reason: 'El usuario no está habilitado en la plataforma y no puede ser incluído porque no cumple con las normas de la plataforma. Por favor, modificá el listado y volvé a intentarlo.'
                    });
                    continue;
                }

                // 4. Validación de duplicados en la comunidad (Ya es miembro)
                const existingMember = await CommunityMember.findOne({
                    where: {
                        communityId: community.id,
                        userId: user.id
                    }
                });

                if (existingMember) {
                    errors.push({
                        row: rowIndex,
                        email: row.email,
                        reason: 'El usuario ya es miembro de esta comunidad'
                    });
                    continue;
                }
            }

            validRowsData.push({ row, rowIndex, existingUser: user });
        }

        // Si hay errores, frenamos todo el proceso
        if (errors.length > 0) {
            return {
                success: false,
                message: 'Se encontraron errores en el archivo Excel. No se procesó ningún registro.',
                summary: {
                    total: rows.length,
                    failed: errors.length,
                    processed: 0
                },
                errors: errors
            };
        }

        // --- FASE 2: EJECUCIÓN (Solo si no hay errores) ---
        const results = {
            total: rows.length,
            created: 0,
            invited: 0,
            executionData: [] // Para guardar lo necesario para los mails
        };

        const transaction = await dbManager.sequelize.transaction();

        try {
            for (const data of validRowsData) {
                const { row, existingUser } = data;
                const normalizedEmail = row.email.toLowerCase().trim();

                if (existingUser) {
                    // Usuario existe pero no es miembro - crear invitación en DB
                    await this._createInvitationRecord(existingUser.id, community.id, inviter.id, transaction);

                    results.invited++;
                    results.executionData.push({
                        type: 'existing',
                        user: existingUser
                    });
                } else {
                    // Crear nuevo usuario
                    const newUser = await this._createUser(row, normalizedEmail, personaRole.id, transaction);
                    await this._assignFreePlan(newUser.id, transaction);
                    await this._addUserToCommunity(newUser.id, community.id, transaction);

                    results.created++;
                    results.executionData.push({
                        type: 'new',
                        user: newUser
                    });
                }
            }

            await transaction.commit();

            // --- FASE 3: NOTIFICACIONES (Mails, etc.) ---
            // Se hace fuera de la transacción porque los mails no se pueden revertir
            for (const item of results.executionData) {
                try {
                    if (item.type === 'new') {
                        await this._sendInvitationEmail(item.user, community, inviter);
                    } else {
                        await this._sendExistingUserInvitationEmails(item.user, community, inviter);
                    }
                } catch (emailError) {
                    console.error(`Error enviando notificación a ${item.user.email}:`, emailError);
                }
            }

            return {
                success: true,
                message: 'Importación masiva completada exitosamente',
                summary: {
                    total: results.total,
                    created: results.created,
                    invited: results.invited,
                    failed: 0
                }
            };

        } catch (error) {
            await transaction.rollback();
            console.error('Error en transacción de importación masiva:', error);
            throw new Error('Ocurrió un error al procesar la carga masiva en la base de datos: ' + error.message);
        }
    }

    /**
     * Valida que la comunidad exista y el usuario tenga permisos
     */
    async _validateCommunityAndPermissions(communityId, userId) {
        const community = await Community.findByPk(communityId);

        if (!community) {
            throw new Error('Community not found');
        }

        // Verificar que el usuario sea el creador o admin de la comunidad
        if (community.creatorId !== userId) {
            // Verificar si es admin
            const isAdmin = await CommunityMember.findOne({
                where: {
                    communityId,
                    userId,
                    role: ['admin', 'creator'],
                    status: 'active'
                }
            });

            if (!isAdmin) {
                throw new Error('No tienes permisos para importar usuarios a esta comunidad');
            }
        }

        return community;
    }

    /**
     * Parsea el archivo Excel y retorna un array de objetos
     */
    _parseExcel(buffer) {
        try {
            const workbook = XLSX.read(buffer, { type: 'buffer' });

            // Tomar la primera hoja
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            // Convertir a JSON
            const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

            if (rawData.length === 0) {
                return [];
            }

            // Mapear columnas a nombres estándar
            return rawData.map(row => this._normalizeRow(row));
        } catch (error) {
            console.error('Error parsing Excel:', error);
            throw new Error('No se pudo leer el archivo Excel. Asegúrese de que no esté dañado.');
        }
    }

    /**
     * Normaliza los nombres de columnas del Excel
     */
    _normalizeRow(row) {
        const normalized = {};

        for (const [standardName, alternatives] of Object.entries(EXPECTED_COLUMNS)) {
            for (const key of Object.keys(row)) {
                const lowerKey = key.toLowerCase().trim();
                if (alternatives.includes(lowerKey)) {
                    normalized[standardName] = String(row[key]).trim();
                    break;
                }
            }
        }

        return normalized;
    }


    async _createUser(row, email, roleId, transaction = null) {
        const user = await User.create({
            email,
            passwordHash: TEMPORARY_PASSWORD,
            firstName: row.firstName.trim(),
            lastName: row.lastName.trim(),
            phone: row.phone || null,
            province: row.province || null,
            city: row.city || null,
            company: row.company || null,
            roleId,
            emailVerified: false,
            isActive: true
        }, { transaction });

        return user;
    }

    async _assignFreePlan(userId, transaction = null) {
        try {
            const freePlan = await SubscriptionPlan.findOne({ where: { key: 'free' }, transaction });
            if (!freePlan) {
                console.error('Plan gratuito no encontrado');
                return;
            }

            await UserSubscription.create({
                userId,
                planId: freePlan.id,
                status: 'active',
                startDate: new Date(),
                endDate: new Date(Date.now() + freePlan.durationDays * 24 * 60 * 60 * 1000),
                autoRenew: true
            }, { transaction });
        } catch (error) {
            console.error('Error asignando plan gratuito:', error);
            throw error;
        }
    }

    async _addUserToCommunity(userId, communityId, transaction = null) {
        // 1. Crear solicitud aprobada
        await CommunityRequest.findOrCreate({
            where: { communityId, userId },
            defaults: {
                status: 'approved',
                message: 'Agregado vía carga masiva'
            },
            transaction
        });

        // 2. Crear registro de miembro
        await CommunityMember.findOrCreate({
            where: { communityId, userId },
            defaults: {
                role: 'member',
                status: 'active',
                joinedAt: new Date()
            },
            transaction
        });
    }

    /**
     * Envía el email de invitación al nuevo usuario
     */
    async _sendInvitationEmail(user, community, inviter) {
        try {
            // Crear token de verificación
            const verificationToken = await tokenService.createEmailVerificationToken(user.id);
            const permanentToken = await tokenService.createPermanentEmailToken(user.email);

            // Obtener nombre del invitador
            const inviterName = inviter.firstName
                ? `${inviter.firstName} ${inviter.lastName || ''}`.trim()
                : 'Un administrador';

            // Enviar email
            await emailService.sendBulkInvitation(
                user.email,
                `${user.firstName} ${user.lastName}`.trim(),
                community.name,
                community.id,
                inviterName,
                verificationToken,
                permanentToken,
                TEMPORARY_PASSWORD
            );
        } catch (error) {
            console.error(`Error enviando email a ${user.email}:`, error.message);
            // No lanzamos el error para no afectar el proceso de importación
        }
    }

    async _createInvitationRecord(userId, communityId, inviterId, transaction = null) {
        const user = await User.findByPk(userId, { transaction });
        if (!user) return;

        // Verificar si ya existe una invitación pendiente
        const existingInvitation = await CommunityInvitation.findOne({
            where: {
                communityId,
                inviteeEmail: user.email,
                status: 'pending',
                expiresAt: { [Op.gt]: new Date() }
            },
            transaction
        });

        if (existingInvitation) return;

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días

        // Crear la invitación en la DB
        await CommunityInvitation.create({
            communityId,
            inviterId,
            inviteeEmail: user.email,
            token,
            expiresAt
        }, { transaction });
    }

    /**
     * Envía notificaciones a un usuario existente
     */
    async _sendExistingUserInvitationEmails(user, community, inviter) {
        try {
            // Obtener el token de la invitación que acabamos de crear (o una vigente)
            const invitation = await CommunityInvitation.findOne({
                where: {
                    communityId: community.id,
                    inviteeEmail: user.email,
                    status: 'pending'
                },
                order: [['created_at', 'DESC']]
            });

            if (!invitation) return;

            const inviterName = inviter.firstName
                ? `${inviter.firstName} ${inviter.lastName || ''}`.trim()
                : 'Un administrador';

            // Enviar email de invitación estándar
            await emailService.sendCommunityInvitation(
                user.email,
                invitation.token,
                community.name,
                inviterName,
                community.avatarUrl
            );

            // Enviar notificación in-app
            await notificationService.communityInvite(
                user.id,
                inviterName,
                inviter.id,
                community.id,
                community.name
            );
        } catch (error) {
            console.error(`Error invitando usuario existente ${user.email}:`, error.message);
        }
    }

    /**
     * Genera un buffer de un archivo Excel de ejemplo con la estructura correcta
     * @returns {Buffer} Buffer del archivo Excel
     */
    getTemplate() {
        const data = [
            {
                'Correo': 'ejemplo@correo.com',
                'Nombre': 'ejemplo',
                'Apellido': 'ejemplo',
                'Teléfono (OPCIONAL)': '1122334455',
                'Provincia (OPCIONAL)': 'Provincia',
                'Ciudad (OPCIONAL)': 'Ciudad',
                'Empresa (OPCIONAL)': 'Empresa'
            }
        ];

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla de Usuarios');

        // Generar buffer
        const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        return buffer;
    }
}

export default new BulkUserImportService();
