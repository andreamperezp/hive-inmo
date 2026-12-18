import { sequelize } from '../../database/connection.js';
import UserCounterModel from '../../database/models/userCounter.js';

const UserCounter = UserCounterModel(sequelize);

class UserIdService {
    /**
     * Generar código único para usuario
     * Formato: USR001, USR002, ..., USR999, USA001, USA002, etc.
     */
    async generateUserCode() {
        const transaction = await sequelize.transaction();
        
        try {
            // Buscar contador actual o crear el primero
            let counter = await UserCounter.findOne({
                order: [['created_at', 'DESC']],
                transaction
            });

            if (!counter) {
                // Crear primer contador
                counter = await UserCounter.create({
                    prefix: 'USR',
                    currentNumber: 1
                }, { transaction });
                
                await transaction.commit();
                return 'USR001';
            }

            // Incrementar número actual
            const nextNumber = counter.currentNumber + 1;

            if (nextNumber > counter.maxNumber) {
                // Crear nuevo prefijo
                const newPrefix = this._getNextPrefix(counter.prefix);
                
                const newCounter = await UserCounter.create({
                    prefix: newPrefix,
                    currentNumber: 1
                }, { transaction });
                
                await transaction.commit();
                return `${newPrefix}001`;
            } else {
                // Actualizar contador existente
                await counter.update({ 
                    currentNumber: nextNumber 
                }, { transaction });
                
                await transaction.commit();
                return `${counter.prefix}${nextNumber.toString().padStart(3, '0')}`;
            }
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Failed to generate user code: ${error.message}`);
        }
    }

    /**
     * Obtener siguiente prefijo en secuencia
     * USR -> USA -> USB -> USC -> ... -> USZ -> UTA -> UTB -> etc.
     */
    _getNextPrefix(currentPrefix) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let prefix = currentPrefix;
        
        // Convertir a array de caracteres
        let prefixArray = prefix.split('');
        
        // Incrementar desde el último carácter
        for (let i = prefixArray.length - 1; i >= 0; i--) {
            const currentIndex = chars.indexOf(prefixArray[i]);
            
            if (currentIndex < chars.length - 1) {
                // Incrementar carácter actual
                prefixArray[i] = chars[currentIndex + 1];
                break;
            } else {
                // Resetear a 'A' y continuar con el siguiente
                prefixArray[i] = 'A';
                
                if (i === 0) {
                    // Si llegamos al inicio, agregar nueva letra
                    prefixArray = ['U', 'S', 'A'];
                }
            }
        }
        
        return prefixArray.join('');
    }

    /**
     * Verificar si un código de usuario existe
     */
    async isUserCodeExists(userCode) {
        const { User } = await import('../../database/manager.js');
        const user = await User.findOne({
            where: { userCode }
        });
        return !!user;
    }

    /**
     * Obtener estadísticas de códigos generados
     */
    async getCodeStats() {
        const counters = await UserCounter.findAll({
            order: [['created_at', 'ASC']]
        });

        const totalGenerated = counters.reduce((sum, counter) => {
            return sum + counter.currentNumber;
        }, 0);

        return {
            totalCounters: counters.length,
            totalGenerated,
            currentPrefix: counters[counters.length - 1]?.prefix || 'USR',
            currentNumber: counters[counters.length - 1]?.currentNumber || 0
        };
    }
}

export default new UserIdService();