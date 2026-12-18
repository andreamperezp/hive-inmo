import databaseManager from '../../database/manager.js';
import { Op } from 'sequelize';

const { AdPackage, MinuteSlot } = databaseManager.models;

class AdminService {
    /**
     * Obtener dashboard de estadísticas
     */
    async getDashboard() {
        const today = new Date().toISOString().split('T')[0];

        // Estadísticas generales
        const [totalAds, activeAds, paidAds, pendingAds] = await Promise.all([
            AdPackage.count(),
            AdPackage.count({ where: { status: 'active' } }),
            AdPackage.count({ where: { paymentStatus: 'paid' } }),
            AdPackage.count({ where: { paymentStatus: 'pending' } })
        ]);

        // Ocupación por posición
        const occupancyByPosition = {};
        for (let position = 1; position <= 4; position++) {
            const [totalSlots, occupiedSlots] = await Promise.all([
                MinuteSlot.count({ where: { position, slotDate: today } }),
                MinuteSlot.count({ where: { position, slotDate: today, packageId: { [Op.ne]: null } } })
            ]);

            occupancyByPosition[position] = {
                total: totalSlots,
                occupied: occupiedSlots,
                available: totalSlots - occupiedSlots,
                occupancyRate: totalSlots > 0 ? ((occupiedSlots / totalSlots) * 100).toFixed(2) : 0
            };
        }

        return {
            summary: { totalAds, activeAds, paidAds, pendingAds },
            occupancy: { date: today, byPosition: occupancyByPosition }
        };
    }

    /**
     * Obtener detalles de ocupación por posición
     */
    async getOccupancyDetails(position, date) {
        const targetDate = date || new Date().toISOString().split('T')[0];

        const slots = await MinuteSlot.findAll({
            where: {
                position: parseInt(position),
                slotDate: targetDate
            },
            include: [{
                model: AdPackage,
                as: 'package',
                required: false,
                attributes: ['id', 'title', 'dailyMinutes', 'clientId']
            }],
            order: [['minuteOfDay', 'ASC']]
        });

        return this._processOccupancyData(slots, position, targetDate);
    }

    /**
     * Obtener paquetes activos con estadísticas
     */
    async getActivePackages() {
        const packages = await AdPackage.scope('all').findAll({
            attributes: ['id', 'title', 'position', 'dailyMinutes', 'contractDays', 'status', 'paymentStatus', 'clientId', 'created_at'],
            order: [['created_at', 'DESC']]
        });

        const today = new Date().toISOString().split('T')[0];
        const packagesWithSlots = await Promise.all(
            packages.map(async (pkg) => {
                const assignedSlots = await MinuteSlot.count({
                    where: { packageId: pkg.id, slotDate: today }
                });

                return {
                    ...pkg.get({ plain: true }),
                    assignedSlots,
                    expectedSlots: pkg.dailyMinutes,
                    slotUtilization: ((assignedSlots / pkg.dailyMinutes) * 100).toFixed(2)
                };
            })
        );

        return {
            totalPackages: packages.length,
            packages: packagesWithSlots
        };
    }

    /**
     * Resetear slots diarios
     */
    async resetDailySlots(date) {
        const targetDate = date || new Date().toISOString().split('T')[0];
        const transaction = await databaseManager.sequelize.transaction();

        try {
            // 1. Eliminar slots existentes
            const deletedSlots = await MinuteSlot.destroy({
                where: { slotDate: targetDate },
                transaction
            });

            // 2. Crear slots vacíos
            const slotsToCreate = this._generateEmptySlots(targetDate);
            await MinuteSlot.bulkCreate(slotsToCreate, { transaction });

            // 3. Obtener anuncios pagados
            const paidAds = await this._getPaidAdsForDate(targetDate, transaction);

            // 4. Asignar slots
            const assignmentResults = await this._assignSlotsToAds(paidAds, targetDate, transaction);

            await transaction.commit();

            // 5. Estadísticas finales
            const finalStats = await this._getFinalOccupancyStats(targetDate);

            return {
                message: 'Slots diarios reseteados y regenerados exitosamente',
                date: targetDate,
                summary: {
                    totalSlotsCreated: slotsToCreate.length,
                    totalAdsProcessed: paidAds.length,
                    totalAssignedSlots: assignmentResults.reduce((sum, r) => sum + (r.status === 'assigned' ? r.dailyMinutes : 0), 0),
                    successfulAssignments: assignmentResults.filter(r => r.status === 'assigned').length,
                    failedAssignments: assignmentResults.filter(r => r.status !== 'assigned').length
                },
                assignmentResults,
                finalOccupancy: finalStats
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Procesar datos de ocupación
     */
    _processOccupancyData(slots, position, targetDate) {
        const timeSlots = {
            1: { name: '00:00-05:59', range: [0, 359], occupied: [], available: [] },
            2: { name: '06:00-11:59', range: [360, 719], occupied: [], available: [] },
            3: { name: '12:00-17:59', range: [720, 1079], occupied: [], available: [] },
            4: { name: '18:00-23:59', range: [1080, 1439], occupied: [], available: [] }
        };

        slots.forEach(slot => {
            const timeSlot = slot.timeSlot;
            if (slot.packageId) {
                timeSlots[timeSlot].occupied.push({
                    minute: slot.minuteOfDay,
                    packageId: slot.packageId,
                    packageTitle: slot.package?.title || 'Unknown',
                    dailyMinutes: slot.package?.dailyMinutes || 0,
                    clientId: slot.package?.clientId
                });
            } else {
                timeSlots[timeSlot].available.push(slot.minuteOfDay);
            }
        });

        const stats = {};
        Object.keys(timeSlots).forEach(slotNum => {
            const slot = timeSlots[slotNum];
            const totalMinutes = slot.range[1] - slot.range[0] + 1;
            const occupiedCount = slot.occupied.length;

            stats[slotNum] = {
                name: slot.name,
                totalMinutes,
                occupiedMinutes: occupiedCount,
                availableMinutes: slot.available.length,
                occupancyRate: ((occupiedCount / totalMinutes) * 100).toFixed(2),
                packages: this._groupPackages(slot.occupied)
            };
        });

        return {
            position: parseInt(position),
            date: targetDate,
            timeSlots: stats,
            summary: {
                totalSlots: slots.length,
                totalOccupied: slots.filter(s => s.packageId).length,
                totalAvailable: slots.filter(s => !s.packageId).length,
                overallOccupancy: ((slots.filter(s => s.packageId).length / slots.length) * 100).toFixed(2)
            }
        };
    }

    /**
     * Generar slots vacíos
     */
    _generateEmptySlots(targetDate) {
        const slotsToCreate = [];
        for (let position = 1; position <= 4; position++) {
            for (let minute = 0; minute < 1440; minute++) {
                slotsToCreate.push({
                    position,
                    minuteOfDay: minute,
                    timeSlot: this._getTimeSlotForMinute(minute),
                    packageId: null,
                    slotDate: targetDate,
                    distributionType: 'standard'
                });
            }
        }
        return slotsToCreate;
    }

    /**
     * Obtener anuncios pagados para fecha
     */
    async _getPaidAdsForDate(targetDate, transaction) {
        return await AdPackage.scope('all').findAll({
            where: {
                status: 'active',
                paymentStatus: 'paid',
                [Op.and]: [
                    { created_at: { [Op.lte]: new Date(targetDate + 'T23:59:59.999Z') } },
                    { expiresAt: { [Op.gte]: new Date(targetDate + 'T00:00:00.000Z') } }
                ]
            },
            transaction
        });
    }

    /**
     * Asignar slots a anuncios
     */
    async _assignSlotsToAds(paidAds, targetDate, transaction) {
        const assignmentResults = [];

        for (const ad of paidAds) {
            try {
                const slotsPerFranja = (ad.dailyMinutes / 80) * 20;
                const hasCapacity = await this._checkDateCapacity(ad.position, slotsPerFranja, targetDate, transaction);

                if (hasCapacity) {
                    await this._assignSlotsForAd(ad.id, ad.position, slotsPerFranja, targetDate, transaction);
                    assignmentResults.push({
                        adId: ad.id,
                        title: ad.title,
                        position: ad.position,
                        dailyMinutes: ad.dailyMinutes,
                        status: 'assigned'
                    });
                } else {
                    assignmentResults.push({
                        adId: ad.id,
                        title: ad.title,
                        position: ad.position,
                        dailyMinutes: ad.dailyMinutes,
                        status: 'insufficient_capacity'
                    });
                }
            } catch (error) {
                assignmentResults.push({
                    adId: ad.id,
                    title: ad.title,
                    position: ad.position,
                    dailyMinutes: ad.dailyMinutes,
                    status: 'error',
                    error: error.message
                });
            }
        }

        return assignmentResults;
    }

    /**
     * Verificar capacidad para fecha
     */
    async _checkDateCapacity(position, slotsPerFranja, date, transaction) {
        const timeSlots = [
            { start: 0, end: 359 },
            { start: 360, end: 719 },
            { start: 720, end: 1079 },
            { start: 1080, end: 1439 }
        ];

        for (const slot of timeSlots) {
            const availableMinutes = await MinuteSlot.count({
                where: {
                    position,
                    minuteOfDay: { [Op.between]: [slot.start, slot.end] },
                    slotDate: date,
                    packageId: null
                },
                transaction
            });

            if (availableMinutes < slotsPerFranja) {
                return false;
            }
        }
        return true;
    }

    /**
     * Asignar slots para un anuncio
     */
    async _assignSlotsForAd(packageId, position, slotsPerFranja, date, transaction) {
        const timeSlots = [
            { start: 0, end: 359 },
            { start: 360, end: 719 },
            { start: 720, end: 1079 },
            { start: 1080, end: 1439 }
        ];

        for (const slot of timeSlots) {
            const availableSlots = await MinuteSlot.findAll({
                where: {
                    position,
                    minuteOfDay: { [Op.between]: [slot.start, slot.end] },
                    slotDate: date,
                    packageId: null
                },
                attributes: ['id'],
                transaction
            });

            const shuffled = availableSlots.sort(() => Math.random() - 0.5);
            const selectedSlots = shuffled.slice(0, slotsPerFranja);
            const slotIds = selectedSlots.map(s => s.id);

            await MinuteSlot.update(
                { packageId },
                { where: { id: { [Op.in]: slotIds } }, transaction }
            );
        }
    }

    /**
     * Obtener estadísticas finales de ocupación
     */
    async _getFinalOccupancyStats(targetDate) {
        const finalStats = {};
        for (let position = 1; position <= 4; position++) {
            const [totalSlots, occupiedSlots] = await Promise.all([
                MinuteSlot.count({ where: { position, slotDate: targetDate } }),
                MinuteSlot.count({ where: { position, slotDate: targetDate, packageId: { [Op.ne]: null } } })
            ]);

            finalStats[position] = {
                total: totalSlots,
                occupied: occupiedSlots,
                available: totalSlots - occupiedSlots,
                occupancyRate: ((occupiedSlots / totalSlots) * 100).toFixed(2)
            };
        }
        return finalStats;
    }

    /**
     * Obtener franja horaria para un minuto
     */
    _getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }

    /**
     * Agrupar paquetes por ID
     */
    _groupPackages(occupiedSlots) {
        const packages = {};
        occupiedSlots.forEach(slot => {
            if (!packages[slot.packageId]) {
                packages[slot.packageId] = {
                    title: slot.packageTitle,
                    dailyMinutes: slot.dailyMinutes,
                    clientId: slot.clientId,
                    assignedMinutes: 0,
                    minutesSample: []
                };
            }
            packages[slot.packageId].assignedMinutes++;
            if (packages[slot.packageId].minutesSample.length < 5) {
                packages[slot.packageId].minutesSample.push(slot.minute);
            }
        });
        return packages;
    }
}

export default new AdminService();