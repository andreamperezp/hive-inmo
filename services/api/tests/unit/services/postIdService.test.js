import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        PostCounter: {
            findOne: jest.fn(),
            create: jest.fn()
        }
    },
    sequelize: {
        transaction: jest.fn(() => ({
            commit: jest.fn(),
            rollback: jest.fn()
        }))
    }
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

// Importar el service después de los mocks
const { default: postIdService } = await import('../../../src/app/services/postIdService.js');

describe('PostIdService Unit Tests', () => {
    let mockTransaction;

    beforeEach(() => {
        jest.clearAllMocks();
        mockTransaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        };
        mockDbManager.sequelize.transaction.mockResolvedValue(mockTransaction);
    });

    describe('generatePostId', () => {
        it('should create first counter when none exists', async () => {
            // Arrange
            mockDbManager.models.PostCounter.findOne.mockResolvedValue(null);
            const newCounter = {
                prefix: 'AAA',
                currentNumber: 0,
                update: jest.fn()
            };
            mockDbManager.models.PostCounter.create.mockResolvedValue(newCounter);

            // Act
            const result = await postIdService.generatePostId();

            // Assert
            expect(mockDbManager.models.PostCounter.create).toHaveBeenCalledWith({
                prefix: 'AAA',
                currentNumber: 0
            }, { transaction: mockTransaction });
            expect(newCounter.update).toHaveBeenCalledWith({ currentNumber: 1 }, { transaction: mockTransaction });
            expect(result).toBe('AAA001');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should increment existing counter', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'AAA',
                currentNumber: 5,
                update: jest.fn()
            };
            mockDbManager.models.PostCounter.findOne.mockResolvedValue(existingCounter);

            // Act
            const result = await postIdService.generatePostId();

            // Assert
            expect(existingCounter.update).toHaveBeenCalledWith({ currentNumber: 6 }, { transaction: mockTransaction });
            expect(result).toBe('AAA006');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should format numbers with leading zeros', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'AAA',
                currentNumber: 42,
                update: jest.fn()
            };
            mockDbManager.models.PostCounter.findOne.mockResolvedValue(existingCounter);

            // Act
            const result = await postIdService.generatePostId();

            // Assert
            expect(result).toBe('AAA043');
        });

        it('should create new prefix when reaching 999', async () => {
            // Arrange
            const existingCounter = {
                prefix: 'AAA',
                currentNumber: 999,
                update: jest.fn()
            };
            mockDbManager.models.PostCounter.findOne.mockResolvedValue(existingCounter);
            const newCounter = {
                prefix: 'AAB',
                currentNumber: 1
            };
            mockDbManager.models.PostCounter.create.mockResolvedValue(newCounter);

            // Act
            const result = await postIdService.generatePostId();

            // Assert
            expect(mockDbManager.models.PostCounter.create).toHaveBeenCalledWith({
                prefix: 'AAB',
                currentNumber: 1
            }, { transaction: mockTransaction });
            expect(result).toBe('AAB001');
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should rollback transaction on error', async () => {
            // Arrange
            const error = new Error('Database error');
            mockDbManager.models.PostCounter.findOne.mockRejectedValue(error);

            // Act & Assert
            await expect(postIdService.generatePostId()).rejects.toThrow('Database error');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe('_getNextPrefix', () => {
        it('should increment last character', () => {
            // Act
            const result = postIdService._getNextPrefix('AAA');

            // Assert
            expect(result).toBe('AAB');
        });

        it('should increment middle character when last is Z', () => {
            // Act
            const result = postIdService._getNextPrefix('AAZ');

            // Assert
            expect(result).toBe('ABA');
        });

        it('should increment first character when middle and last are Z', () => {
            // Act
            const result = postIdService._getNextPrefix('AZZ');

            // Assert
            expect(result).toBe('BAA');
        });

        it('should handle complex increments', () => {
            // Test multiple increments
            expect(postIdService._getNextPrefix('ABC')).toBe('ABD');
            expect(postIdService._getNextPrefix('ABZ')).toBe('ACA');
            expect(postIdService._getNextPrefix('AZZ')).toBe('BAA');
        });
    });
});