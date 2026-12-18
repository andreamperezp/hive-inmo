import cron from 'node-cron';
import databaseManager from '../../database/manager.js';

const { AdPosition, MinuteSlot } = databaseManager.models;

class GenerateDailySlotsJob {
    constructor() {
        this.isRunning = false;
    }

    /**
     * Inicializar cron job - diariamente a las 00:01 UTC
     */
    start() {
        // Ejecutar diariamente a las 00:01 UTC para generar slots del día
        cron.schedule('1 0 * * *', async () => {
            if (this.isRunning) {
                console.log('⚠️ GenerateDailySlots job ya está ejecutándose, saltando...');
                return;
            }

            this.isRunning = true;
            const now = new Date().toISOString();
            console.log(`🚀 Iniciando generación de slots diarios... [${now}]`);
            
            try {
                await this.generateTodaySlots();
                console.log(`✅ Generación de slots diarios completada [${now}]`);
            } catch (error) {
                console.error(`❌ Error en generación de slots diarios [${now}]:`, error.message);
            } finally {
                this.isRunning = false;
            }
        }, {
            scheduled: true,
            timezone: "UTC"
        });

        console.log('📅 Cron job GenerateDailySlots iniciado (diariamente a las 00:01 UTC)');
    }

    /**
     * Generar slots para el día actual
     */
    async generateTodaySlots() {
        const today = new Date().toISOString().split('T')[0];
        const totalSlots = await this.generateDailySlots(today);
        if (process.env.NODE_ENV == 'development' && process.env.NODE_ENV == 'test') {
            console.log(`✅ Generados ${totalSlots} slots para ${today}`);
        }
        return totalSlots;
    }

    /**
     * Generar slots diarios para todas las posiciones - OPTIMIZADO
     */
    async generateDailySlots(date = null) {
        const targetDate = date || new Date().toISOString().split('T')[0];
        
        const activePositions = await AdPosition.findAll({ where: { isActive: true } });
        let totalSlots = 0;

        // 🚀 PROCESAR POSICIONES EN PARALELO (más rápido)
        const positionPromises = activePositions.map(async (position) => {
            const existingSlots = await MinuteSlot.count({
                where: { position: position.positionNumber, slotDate: targetDate }
            });

            if (existingSlots === 0) {
                const slotsToCreate = [];
                for (let minute = 0; minute < 1440; minute++) {
                    const timeSlot = this.getTimeSlotForMinute(minute);
                    slotsToCreate.push({
                        position: position.positionNumber,
                        minuteOfDay: minute,
                        timeSlot,
                        packageId: null,
                        slotDate: targetDate,
                        distributionType: 'standard'
                    });
                }
                
                // 🚀 CHUNKS MÁS PEQUEÑOS para evitar bloqueos
                const chunkSize = 500;
                for (let i = 0; i < slotsToCreate.length; i += chunkSize) {
                    const chunk = slotsToCreate.slice(i, i + chunkSize);
                    await MinuteSlot.bulkCreate(chunk, { 
                        ignoreDuplicates: true,
                        logging: false 
                    });
                    
                    // Pausa entre chunks
                    if (i + chunkSize < slotsToCreate.length) {
                        await new Promise(resolve => setTimeout(resolve, 5));
                    }
                }
                
                return slotsToCreate.length;
            }
            return 0;
        });

        const results = await Promise.all(positionPromises);
        totalSlots = results.reduce((sum, count) => sum + count, 0);

        return totalSlots;
    }

    getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }

    /**
     * Ejecutar manualmente (para testing)
     */
    async runManually(date = null) {
        if (this.isRunning) {
            throw new Error('Job already running');
        }

        this.isRunning = true;
        try {
            const targetDate = date || new Date().toISOString().split('T')[0];
            const totalSlots = await this.generateDailySlots(targetDate);
            console.log(`✅ Generación manual completada: ${totalSlots} slots para ${targetDate}`);
            return totalSlots;
        } finally {
            this.isRunning = false;
        }
    }
}

export default new GenerateDailySlotsJob();