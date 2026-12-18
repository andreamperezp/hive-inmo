import dbManager from '../../database/manager.js';
const { AdPosition } = dbManager.models;

class PricingService {
    /**
     * Precios por minuto por posición (fallback si BD no disponible)
     */
    static FALLBACK_PRICES = {
        1: 10.00,  // $10.00 - Superior Izquierda
        2: 9.17,   // $9.17 - Inferior Izquierda  
        3: 7.50,   // $7.50 - Lateral Derecha
        4: 6.67    // $6.67 - Centro Inferior
    };

    /**
     * Obtener precio por minuto de una posición
     */
    async getPricePerMinute(position) {
        try {
            const adPosition = await AdPosition.findOne({
                where: { positionNumber: position }
            });
            
            return adPosition ? parseFloat(adPosition.basePrice) : PricingService.FALLBACK_PRICES[position];
        } catch (error) {
            console.error('Error getting price from database:', error);
            return PricingService.FALLBACK_PRICES[position];
        }
    }

    /**
     * Calcular precio para múltiples posiciones
     */
    async calculateMultiplePositions(requestData) {
        const { positions, dailyMinutes, contractDays } = requestData;
        
        // Validar entrada
        if (!positions || !Array.isArray(positions) || positions.length === 0) {
            throw new Error('Positions array is required and cannot be empty');
        }

        // Calcular precio para cada posición
        const calculations = [];
        let totalPrice = 0;

        for (const pos of positions) {
            // Soportar tanto formato frontend (número) como formato original (objeto)
            const position = typeof pos === 'number' ? pos : pos.position;
            const minutes = dailyMinutes || pos.dailyMinutes;
            const days = contractDays || pos.contractDays;
            
            // Validar posición
            if (![1, 2, 3, 4].includes(position)) {
                throw new Error(`Invalid position ${position}. Must be 1, 2, 3, or 4`);
            }
            
            // Validar minutos diarios
            const validMinutes = [80, 160, 240, 320, 400];
            if (!validMinutes.includes(minutes)) {
                throw new Error('Invalid daily minutes. Must be 80, 160, 240, 320, or 400');
            }

            if (!Number.isInteger(days) || days < 1) {
                throw new Error('Contract days must be at least 1');
            }

            const calculation = await this.calculateSinglePosition(position, minutes, days);
            calculations.push(calculation);
            totalPrice += calculation.totalPrice;
        }

        return {
            positions: calculations,
            dailyMinutes,
            contractDays
        };
    }

    /**
     * Calcular precio para una sola posición
     */
    async calculateSinglePosition(position, dailyMinutes, contractDays) {
        // Validar posición
        if (![1, 2, 3, 4].includes(position)) {
            throw new Error('Invalid position. Must be 1, 2, 3, or 4');
        }

        // Validar minutos diarios
        const validMinutes = [80, 160, 240, 320, 400];
        if (!validMinutes.includes(dailyMinutes)) {
            throw new Error('Invalid daily minutes. Must be 80, 160, 240, 320, or 400');
        }

        // Obtener precio por minuto para la posición desde BD
        const pricePerMinute = await this.getPricePerMinute(position);

        // Calcular costos
        const dailyCost = pricePerMinute * dailyMinutes;
        const totalPrice = dailyCost * contractDays;

        return {
            position,
            dailyMinutes,
            pricePerMinute,
            dailyCost: parseFloat(dailyCost.toFixed(2)),
            totalPrice: parseFloat(totalPrice.toFixed(2)),
            breakdown: {
                basePrice: `$${pricePerMinute}/minuto`,
                calculation: `$${pricePerMinute} × ${dailyMinutes} minutos × ${contractDays} días`
            }
        };
    }

    /**
     * Calcular precio total del anuncio (método legacy - mantener compatibilidad)
     */
    async calculatePrice(position, dailyMinutes, contractDays) {
        return await this.calculateSinglePosition(position, dailyMinutes, contractDays);
    }

    /**
     * Obtener precios por posición desde BD
     */
    async getPricesByPosition() {
        try {
            const positions = await AdPosition.findAll({
                where: { isActive: true },
                order: [['positionNumber', 'ASC']]
            });

            return positions.map(position => ({
                position: position.positionNumber,
                name: position.name,
                dimensions: position.dimensions,
                pricePerMinute: parseFloat(position.basePrice),
                isActive: position.isActive
            }));
        } catch (error) {
            console.error('Error getting prices from database:', error);
            // Fallback a precios estáticos
            return Object.entries(PricingService.FALLBACK_PRICES).map(([position, price]) => ({
                position: parseInt(position),
                pricePerMinute: price,
                description: this.getPositionDescription(parseInt(position))
            }));
        }
    }

    /**
     * Actualizar precio base de una posición (solo super admin)
     */
    async updatePositionPrice(position, newPrice) {
        // Validar posición
        if (![1, 2, 3, 4].includes(position)) {
            throw new Error('Invalid position. Must be 1, 2, 3, or 4');
        }

        // Validar precio
        if (!Number.isFinite(newPrice) || newPrice <= 0) {
            throw new Error('Price must be a positive number');
        }

        const adPosition = await AdPosition.findOne({
            where: { positionNumber: position }
        });

        if (!adPosition) {
            throw new Error('Position not found');
        }

        const oldPrice = parseFloat(adPosition.basePrice);
        await adPosition.update({ basePrice: newPrice });

        return {
            position,
            name: adPosition.name,
            oldPrice,
            newPrice: parseFloat(newPrice),
            updatedAt: new Date().toISOString()
        };
    }

    /**
     * Obtener descripción de posición
     */
    getPositionDescription(position) {
        const descriptions = {
            1: 'Superior Izquierda (257x257px)',
            2: 'Inferior Izquierda (257x257px)', 
            3: 'Lateral Derecha (393x524px)',
            4: 'Centro Inferior (600x126px)'
        };
        return descriptions[position] || 'Unknown position';
    }

    /**
     * Obtener todas las posiciones con precios (para admin)
     */
    async getAllPositionsWithPrices() {
        const positions = await AdPosition.findAll({
            order: [['positionNumber', 'ASC']]
        });

        return positions.map(position => ({
            id: position.id,
            position: position.positionNumber,
            name: position.name,
            dimensions: position.dimensions,
            basePrice: parseFloat(position.basePrice),
            isActive: position.isActive,
            createdAt: position.created_at,
            updatedAt: position.updated_at
        }));
    }
}

export default new PricingService();