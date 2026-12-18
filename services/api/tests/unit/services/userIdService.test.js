import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockSequelize = {
    transaction: jest.fn(() => ({
        commit: jest.fn(),
        rollback: jest.fn()
    }))
};

const mockUserCounter = {
    findOne: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn()
};

const mockUser = {
    findOne: jest.fn()
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/connection.js', () => ({
    sequelize: mockSequelize
}));

jest.unstable_mockModule('../../../src/database/models/userCounter.js', () => ({
    default: () => mockUserCounter
}));

jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    User: mockUser
}));

// Importar el service después de los mocks
const { default: userIdService } = await import('../../../src/app/services/userIdService.js');

describe('UserIdService Unit Tests', () => {
    let mockTransaction;

    beforeEach(() => {
        jest.clearAllMocks();
        mockTransaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        };
        mockSequelize.transaction.mockResolvedValue(mockTransaction);
    });

    describe('generateUserCode', () => {
        it('should create first counter when none exists', async () => {
            // Arrange
            mockUserCounter.findOne.mockResolvedValue(null);
            const newCounter = {
                prefix: 'USR',
                currentNumber: 1
            };
            mockUserCounter.create.mockResolvedValue(newCounter);

            // Act
            const result = await userIdService.generateUserCode();

            // Assert
            expect(mockUserCounter.create).toHaveBeenCalledWith({
                prefix: 'USR',
                currentNumber: 1
            }, { transaction: mockTransaction });
            expect(result).toBe('USR001');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should increment existing counter', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'USR',
                currentNumber: 5,
                maxNumber: 999,
                update: jest.fn()
            };
            mockUserCounter.findOne.mockResolvedValue(existingCounter);

            // Act
            const result = await userIdService.generateUserCode();

            // Assert
            expect(existingCounter.update).toHaveBeenCalledWith({ currentNumber: 6 }, { transaction: mockTransaction });
            expect(result).toBe('USR006');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should format numbers with leading zeros', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'USR',
                currentNumber: 42,
                maxNumber: 999,
                update: jest.fn()
            };
            mockUserCounter.findOne.mockResolvedValue(existingCounter);

            // Act
            const result = await userIdService.generateUserCode();

            // Assert
            expect(result).toBe('USR043');
        });

        it('should create new prefix when reaching max number', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'USR',
                currentNumber: 999,
                maxNumber: 999,
                update: jest.fn()
            };
            mockUserCounter.findOne.mockResolvedValue(existingCounter);
            const newCounter = {
                prefix: 'USA',
                currentNumber: 1
            };
            mockUserCounter.create.mockResolvedValue(newCounter);

            // Act
            const result = await userIdService.generateUserCode();

            // Assert
            expect(mockUserCounter.create).toHaveBeenCalledWith({
                prefix: 'USS',
                currentNumber: 1
            }, { transaction: mockTransaction });
            expect(result).toBe('USS001');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should rollback transaction on error', async () => {
            // Arrange
            const error = new Error('Database error');
            mockUserCounter.findOne.mockRejectedValue(error);

            // Act & Assert
            await expect(userIdService.generateUserCode()).rejects.toThrow('Failed to generate user code: Database error');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe('_getNextPrefix', () => {
        it('should increment last character', () => {
            // Act
            const result = userIdService._getNextPrefix('USR');

            // Assert
            expect(result).toBe('USS');
        });

        it('should increment middle character when last is Z', () => {
            // Act
            const result = userIdService._getNextPrefix('USZ');

            // Assert
            expect(result).toBe('UTA');
        });

        it('should increment first character when middle and last are Z', () => {
            // Act
            const result = userIdService._getNextPrefix('UZZ');

            // Assert
            expect(result).toBe('VAA');
        });

        it('should handle wrap around when all Z', () => {
            // Act
            const result = userIdService._getNextPrefix('ZZZ');

            // Assert
            expect(result).toBe('USA'); // Based on the service logic
        });

        it('should handle complex increments', () => {
            // Test multiple increments
            expect(userIdService._getNextPrefix('ABC')).toBe('ABD');
            expect(userIdService._getNextPrefix('ABZ')).toBe('ACA');
            expect(userIdService._getNextPrefix('AZZ')).toBe('BAA');
        });
    });

    describe('isUserCodeExists', () => {
        it('should return true when user code exists', async () => {
            // Arrange
            mockUser.findOne.mockResolvedValue({ id: 'user-id', userCode: 'USR001' });

            // Act
            const result = await userIdService.isUserCodeExists('USR001');

            // Assert
            expect(mockUser.findOne).toHaveBeenCalledWith({
                where: { userCode: 'USR001' }
            });
            expect(result).toBe(true);
        });

        it('should return false when user code does not exist', async () => {
            // Arrange
            mockUser.findOne.mockResolvedValue(null);

            // Act
            const result = await userIdService.isUserCodeExists('USR999');

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getCodeStats', () => {
        it('should return statistics of generated codes', async () => {
            // Arrange
            const mockCounters = [
                { prefix: 'USR', currentNumber: 999 },
                { prefix: 'USA', currentNumber: 500 },
                { prefix: 'USB', currentNumber: 250 }
            ];
            mockUserCounter.findAll.mockResolvedValue(mockCounters);

            // Act
            const result = await userIdService.getCodeStats();

            // Assert
            expect(result).toEqual({
                totalCounters: 3,
                totalGenerated: 1749, // 999 + 500 + 250
                currentPrefix: 'USB',
                currentNumber: 250
            });
        });

        it('should handle empty counters', async () => {
            // Arrange
            mockUserCounter.findAll.mockResolvedValue([]);

            // Act
            const result = await userIdService.getCodeStats();

            // Assert
            expect(result).toEqual({
                totalCounters: 0,
                totalGenerated: 0,
                currentPrefix: 'USR',
                currentNumber: 0
            });
        });
    });
});