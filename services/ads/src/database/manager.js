import { sequelize } from './connection.js';
import ApiaAdModel from './models/apiaAd.js';
import AdPositionModel from './models/adPosition.js';
import AdPackageModel from './models/adPackage.js';
import MinuteSlotModel from './models/minuteSlot.js';
import ClientCreditModel from './models/clientCredit.js';
import { 
    APIA_DEFAULT_CONFIG, 
    HUS_DEFAULT_CONFIG, 
    ELEMENTOS_DEFAULT_CONFIG, 
    ELEMENTAL_DEFAULT_CONFIG, 
    DESARROLLOS_DEFAULT_CONFIG 
} from '../app/config/apiaDefaults.js';

class DatabaseManager {
    constructor() {
        this.sequelize = sequelize;
        this.models = {};
        this.initializeModels();
        this.setupAssociations();
    }

    initializeModels() {
        // Inicializar modelos simplificados
        this.models.ApiaAd = ApiaAdModel(this.sequelize);
        this.models.AdPosition = AdPositionModel(this.sequelize);
        this.models.AdPackage = AdPackageModel(this.sequelize);
        this.models.MinuteSlot = MinuteSlotModel(this.sequelize);
        this.models.ClientCredit = ClientCreditModel(this.sequelize);
    }

    setupAssociations() {
        const { AdPackage, MinuteSlot, ClientCredit } = this.models;

        // MinuteSlot pertenece a AdPackage
        MinuteSlot.belongsTo(AdPackage, {
            foreignKey: 'packageId',
            as: 'package'
        });

        AdPackage.hasMany(MinuteSlot, {
            foreignKey: 'packageId',
            as: 'slots'
        });

        // ClientCredit asociaciones
        ClientCredit.belongsTo(AdPackage, {
            foreignKey: 'cancelledAdId',
            as: 'cancelledAd'
        });

        ClientCredit.belongsTo(AdPackage, {
            foreignKey: 'usedInAdId',
            as: 'usedInAd'
        });
    }

    /**
     * Inicializar posiciones por defecto
     */
    async initializePositions() {
        const { AdPosition } = this.models;
        
        const positionCount = await AdPosition.count();
        if (positionCount === 0) {
            const defaultPositions = [
                { positionNumber: 1, name: 'Posición 1 - Cuadrado pequeño', dimensions: '257x257', isActive: true },
                { positionNumber: 2, name: 'Posición 2 - Cuadrado pequeño', dimensions: '257x257', isActive: true },
                { positionNumber: 3, name: 'Posición 3 - Vertical', dimensions: '393x524', isActive: true },
                { positionNumber: 4, name: 'Posición 4 - Banner horizontal', dimensions: '600x126', isActive: true }
            ];
            
            await AdPosition.bulkCreate(defaultPositions);
            console.log('✅ Posiciones de anuncios creadas por defecto (4 posiciones)');
        }
    }

    /**
     * Inicializar anuncios por defecto
     */
    async initializeApiaAd() {
        const { ApiaAd } = this.models;
        
        try {
            const apiaAdCount = await ApiaAd.unscoped().count();
            
            if (apiaAdCount === 0) {
                const defaultAds = [
                    {
                        id: '550e8400-e29b-41d4-a716-446655440001',
                        assetUrl257x257: APIA_DEFAULT_CONFIG.assetUrl257x257,
                        assetUrl393x524: APIA_DEFAULT_CONFIG.assetUrl393x524,
                        assetUrl600x126: APIA_DEFAULT_CONFIG.assetUrl600x126,
                        clickUrl: APIA_DEFAULT_CONFIG.defaultClickUrl,
                        duration: APIA_DEFAULT_CONFIG.defaultDuration,
                        isActive: true
                    },
                    {
                        id: '550e8400-e29b-41d4-a716-446655440002',
                        assetUrl257x257: HUS_DEFAULT_CONFIG.assetUrl257x257,
                        assetUrl393x524: HUS_DEFAULT_CONFIG.assetUrl257x514, // Usar 257x514 para 393x524
                        assetUrl600x126: HUS_DEFAULT_CONFIG.assetUrl802x160, // Usar 802x160 para 600x126
                        clickUrl: HUS_DEFAULT_CONFIG.defaultClickUrl,
                        duration: HUS_DEFAULT_CONFIG.defaultDuration,
                        isActive: true
                    },
                    {
                        id: '550e8400-e29b-41d4-a716-446655440003',
                        assetUrl257x257: ELEMENTOS_DEFAULT_CONFIG.assetUrl257x257,
                        assetUrl393x524: ELEMENTOS_DEFAULT_CONFIG.assetUrl257x514,
                        assetUrl600x126: ELEMENTOS_DEFAULT_CONFIG.assetUrl802x160,
                        clickUrl: ELEMENTOS_DEFAULT_CONFIG.defaultClickUrl,
                        duration: ELEMENTOS_DEFAULT_CONFIG.defaultDuration,
                        isActive: true
                    },
                    {
                        id: '550e8400-e29b-41d4-a716-446655440004',
                        assetUrl257x257: ELEMENTAL_DEFAULT_CONFIG.assetUrl257x257,
                        assetUrl393x524: ELEMENTAL_DEFAULT_CONFIG.assetUrl257x514,
                        assetUrl600x126: ELEMENTAL_DEFAULT_CONFIG.assetUrl802x160,
                        clickUrl: ELEMENTAL_DEFAULT_CONFIG.defaultClickUrl,
                        duration: ELEMENTAL_DEFAULT_CONFIG.defaultDuration,
                        isActive: true
                    },
                    {
                        id: '550e8400-e29b-41d4-a716-446655440005',
                        assetUrl257x257: DESARROLLOS_DEFAULT_CONFIG.assetUrl257x257,
                        assetUrl393x524: DESARROLLOS_DEFAULT_CONFIG.assetUrl257x514,
                        assetUrl600x126: DESARROLLOS_DEFAULT_CONFIG.assetUrl802x160,
                        clickUrl: DESARROLLOS_DEFAULT_CONFIG.defaultClickUrl,
                        duration: DESARROLLOS_DEFAULT_CONFIG.defaultDuration,
                        isActive: true
                    }
                ];
                
                await ApiaAd.bulkCreate(defaultAds);
                console.log('✅ 5 anuncios por defecto creados (APIA, HUS, ELEMENTOS, ELEMENTAL, DESARROLLOS)');
            } else {
                // Verificar cuántos anuncios activos hay
                const activeAds = await ApiaAd.count({ where: { isActive: true } });
                const totalAds = await ApiaAd.unscoped().count();
                console.log(`✅ ${activeAds} anuncios por defecto activos de ${totalAds} totales`);
            }
        } catch (error) {
            console.error('❌ Error inicializando anuncios por defecto:', error.message);
            throw error;
        }
    }



    /**
     * Generar slots diarios iniciales
     */
    async generateInitialSlots() {
        try {
            console.log('🔄 Generando slots diarios al iniciar servidor...');
            const adSimpleService = (await import('../app/services/adSimpleService.js')).default;
            
            // Generar slots para hoy usando el service simplificado
            const today = new Date().toISOString().split('T')[0];
            const { AdPosition, MinuteSlot } = this.models;
            
            const activePositions = await AdPosition.findAll({ where: { isActive: true } });
            let totalSlots = 0;
            
            for (const position of activePositions) {
                const existingSlots = await MinuteSlot.count({
                    where: { position: position.positionNumber, slotDate: today }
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
                            slotDate: today,
                            distributionType: 'standard'
                        });
                    }
                    await MinuteSlot.bulkCreate(slotsToCreate);
                    totalSlots += slotsToCreate.length;
                }
            }
            
            console.log(`✅ ${totalSlots} slots diarios generados exitosamente`);
        } catch (error) {
            console.error('❌ Error generando slots iniciales:', error.message);
        }
    }
    
    getTimeSlotForMinute(minute) {
        if (minute >= 0 && minute <= 359) return 1;
        if (minute >= 360 && minute <= 719) return 2;
        if (minute >= 720 && minute <= 1079) return 3;
        if (minute >= 1080 && minute <= 1439) return 4;
        return 1;
    }
}

export default new DatabaseManager();