import dbManager from '../../database/manager.js';

const { PostCounter } = dbManager.models;
const { sequelize } = dbManager;

class PostIdService {
    /**
     * Generar siguiente ID de post con formato AAA001
     */
    async generatePostId() {
        const transaction = await sequelize.transaction();
        
        try {
            // Obtener contador actual con lock
            let counter = await PostCounter.findOne({
                order: [['prefix', 'DESC']],
                transaction,
                lock: true
            });

            if (!counter) {
                // Crear primer contador si no existe
                counter = await PostCounter.create({
                    prefix: 'AAA',
                    currentNumber: 0
                }, { transaction });
            }

            // Incrementar número
            const nextNumber = counter.currentNumber + 1;
            
            // Si llegamos a 999, cambiar prefijo
            if (nextNumber > 999) {
                const nextPrefix = this._getNextPrefix(counter.prefix);
                counter = await PostCounter.create({
                    prefix: nextPrefix,
                    currentNumber: 1
                }, { transaction });
                
                await transaction.commit();
                return `${nextPrefix}001`;
            }

            // Actualizar contador actual
            await counter.update({ currentNumber: nextNumber }, { transaction });
            
            await transaction.commit();
            
            // Formatear con ceros a la izquierda
            const formattedNumber = nextNumber.toString().padStart(3, '0');
            return `${counter.prefix}${formattedNumber}`;
            
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Obtener siguiente prefijo (AAA -> AAB -> AAC ... -> ABA)
     */
    _getNextPrefix(currentPrefix) {
        const chars = currentPrefix.split('');
        
        // Incrementar desde la derecha
        for (let i = 2; i >= 0; i--) {
            if (chars[i] < 'Z') {
                chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
                break;
            } else {
                chars[i] = 'A';
            }
        }
        
        return chars.join('');
    }
}

export default new PostIdService();