import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findByPk: jest.fn(),
            findOne: jest.fn(),
            scope: jest.fn()
        },
        Role: {},
        BusinessProfile: {
            create: jest.fn(),
            findOne: jest.fn()
        }
    },
    sequelize: {
        transaction: jest.fn()
    }
};

const mockFormatters = {
    formatUserResponse: jest.fn((user, role, businessProfile) => ({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        role: role?.key || 'persona'
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: profileService } = await import('../../../src/app/services/profileService.js');

describe('ProfileService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createProfile', () => {
        it('should return null for persona role', async () => {
            // Act
            const result = await profileService.createProfile('user-id', 'persona', {});

            // Assert
            expect(result).toBeNull();
        });

        it('should create business profile for empresa role', async () => {
            // Arrange
            const userId = 'user-id';
            const roleKey = 'empresa';
            const profileData = {
                representative: 'John Doe',
                province: 'Buenos Aires',
                locality: 'CABA',
                address: 'Test Address',
                industry: 'Technology'
            };
            const mockBusinessProfile = { id: 'profile-id', userId, ...profileData };
            mockDbManager.models.BusinessProfile.create.mockResolvedValue(mockBusinessProfile);

            // Act
            const result = await profileService.createProfile(userId, roleKey, profileData);

            // Assert
            expect(mockDbManager.models.BusinessProfile.create).toHaveBeenCalledWith({
                userId,
                businessType: 'empresa',
                representative: 'John Doe',
                province: 'Buenos Aires',
                locality: 'CABA',
                address: 'Test Address',
                industry: 'Technology',
                industrialSectors: undefined,
                linkedinUrl: undefined,
                websiteUrl: undefined,
                employeesCount: undefined,
                bio: undefined,
                statuteUrl: undefined
            });
            expect(result).toEqual(mockBusinessProfile);
        });

        it('should create business profile for parque_industrial role', async () => {
            // Arrange
            const userId = 'user-id';
            const roleKey = 'parque_industrial';
            const profileData = {
                representative: 'Jane Smith',
                province: 'Córdoba',
                locality: 'Córdoba Capital'
            };
            mockDbManager.models.BusinessProfile.create.mockResolvedValue({});

            // Act
            await profileService.createProfile(userId, roleKey, profileData);

            // Assert
            expect(mockDbManager.models.BusinessProfile.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId,
                    businessType: 'parque_industrial',
                    representative: 'Jane Smith'
                })
            );
        });

        it('should return null for unknown role', async () => {
            // Act
            const result = await profileService.createProfile('user-id', 'unknown', {});

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('getFullUserProfile', () => {
        const mockUser = {
            id: 'user-id',
            email: 'test@example.com',
            firstName: 'John',
            role: { key: 'persona', name: 'Persona' },
            businessProfile: null
        };

        it('should get full user profile successfully', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            const result = await profileService.getFullUserProfile('user-id');

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith('user-id', {
                attributes: { exclude: ['passwordHash'] },
                include: [
                    { model: mockDbManager.models.Role, as: 'role', attributes: ['key', 'name'] },
                    { model: mockDbManager.models.BusinessProfile, as: 'businessProfile', required: false }
                ]
            });
            expect(mockFormatters.formatUserResponse).toHaveBeenCalledWith(mockUser, mockUser.role, mockUser.businessProfile);
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(profileService.getFullUserProfile('nonexistent-id')).rejects.toThrow('User not found');
        });
    });

    describe('getPublicUserProfile', () => {
        const mockPersonaUser = {
            id: 'user-id',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            province: 'Buenos Aires',
            city: 'CABA',
            industry: 'Technology',
            company: 'Tech Corp',
            created_at: '2024-01-01',
            role: { key: 'persona', name: 'Persona' },
            businessProfile: null
        };

        const mockBusinessUser = {
            id: 'business-id',
            firstName: 'Tech Company',
            lastName: null,
            email: 'contact@techcompany.com',
            created_at: '2024-01-01',
            role: { key: 'empresa', name: 'Empresa' },
            businessProfile: {
                representative: 'Jane Smith',
                province: 'Buenos Aires',
                locality: 'CABA',
                industry: 'Technology',
                websiteUrl: 'https://techcompany.com'
            }
        };

        it('should get public profile for persona user', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(mockPersonaUser);

            // Act
            const result = await profileService.getPublicUserProfile('user-id');

            // Assert
            expect(result).toEqual({
                id: 'user-id',
                firstName: 'John',
                lastName: 'Doe',
                email: 'john@example.com',
                phone: undefined,
                roleKey: 'persona',
                avatarUrl: undefined,
                bannerUrl: undefined,
                bio: undefined,
                memberSince: '2024-01-01',
                profile: {
                    province: 'Buenos Aires',
                    city: 'CABA',
                    industry: 'Technology',
                    company: 'Tech Corp',
                    industrialSectors: undefined
                }
            });
        });

        it('should get public profile for business user', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(mockBusinessUser);

            // Act
            const result = await profileService.getPublicUserProfile('business-id');

            // Assert
            expect(result).toEqual({
                id: 'business-id',
                firstName: 'Tech Company',
                lastName: null,
                email: 'contact@techcompany.com',
                phone: undefined,
                roleKey: 'empresa',
                avatarUrl: undefined,
                bannerUrl: undefined,
                bio: undefined,
                memberSince: '2024-01-01',
                profile: {
                    businessName: 'Tech Company',
                    representative: 'Jane Smith',
                    province: 'Buenos Aires',
                    locality: 'CABA',
                    industry: 'Technology',
                    industrialSectors: undefined,
                    websiteUrl: 'https://techcompany.com',
                    linkedinUrl: undefined,
                    employeesCount: undefined
                }
            });
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(profileService.getPublicUserProfile('nonexistent-id')).rejects.toThrow('User not found');
        });
    });

    describe('updateUserProfile', () => {
        const mockTransaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        };

        const mockPersonaUser = {
            id: 'user-id',
            role: { key: 'persona' },
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.sequelize.transaction.mockResolvedValue(mockTransaction);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockPersonaUser);
            mockPersonaUser.update.mockResolvedValue();
            mockTransaction.commit.mockResolvedValue();
            mockTransaction.rollback.mockResolvedValue();
        });

        it('should update persona profile successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const updateData = {
                firstName: 'John Updated',
                lastName: 'Doe Updated',
                phone: '+1234567890',
                bio: 'Updated bio'
            };

            // Mock getFullUserProfile call at the end
            const mockUpdatedProfile = { id: userId, firstName: 'John Updated' };
            jest.spyOn(profileService, 'getFullUserProfile').mockResolvedValue(mockUpdatedProfile);

            // Act
            const result = await profileService.updateUserProfile(userId, updateData);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(userId, {
                include: [{ model: mockDbManager.models.Role, as: 'role' }],
                transaction: mockTransaction
            });
            expect(mockPersonaUser.update).toHaveBeenCalledWith(updateData, { transaction: mockTransaction });
            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(result).toEqual(mockUpdatedProfile);
        });

        it('should update business profile successfully', async () => {
            // Arrange
            const mockBusinessUser = {
                id: 'business-id',
                role: { key: 'empresa' },
                update: jest.fn()
            };
            const mockBusinessProfile = {
                update: jest.fn()
            };

            mockDbManager.models.User.findByPk.mockResolvedValue(mockBusinessUser);
            mockDbManager.models.BusinessProfile.findOne.mockResolvedValue(mockBusinessProfile);
            mockBusinessUser.update.mockResolvedValue();
            mockBusinessProfile.update.mockResolvedValue();

            const updateData = {
                businessName: 'Updated Company',
                representative: 'New Representative',
                phone: '+1234567890'
            };

            jest.spyOn(profileService, 'getFullUserProfile').mockResolvedValue({});

            // Act
            await profileService.updateUserProfile('business-id', updateData);

            // Assert
            expect(mockBusinessUser.update).toHaveBeenCalledWith({
                firstName: 'Updated Company',
                phone: '+1234567890'
            }, { transaction: mockTransaction });
            expect(mockBusinessProfile.update).toHaveBeenCalledWith({
                representative: 'New Representative'
            }, { transaction: mockTransaction });
        });

        it('should create business profile if not exists', async () => {
            // Arrange
            const mockBusinessUser = {
                id: 'business-id',
                role: { key: 'empresa' },
                update: jest.fn()
            };

            mockDbManager.models.User.findByPk.mockResolvedValue(mockBusinessUser);
            mockDbManager.models.BusinessProfile.findOne.mockResolvedValue(null);
            mockDbManager.models.BusinessProfile.create.mockResolvedValue({});
            mockBusinessUser.update.mockResolvedValue();

            const updateData = { representative: 'New Representative' };
            jest.spyOn(profileService, 'getFullUserProfile').mockResolvedValue({});

            // Act
            await profileService.updateUserProfile('business-id', updateData);

            // Assert
            expect(mockDbManager.models.BusinessProfile.create).toHaveBeenCalledWith({
                userId: 'business-id',
                businessType: 'empresa',
                representative: 'New Representative'
            }, { transaction: mockTransaction });
        });

        it('should rollback transaction on error', async () => {
            // Arrange
            const error = new Error('Database error');
            mockDbManager.models.User.findByPk.mockRejectedValue(error);

            // Act & Assert
            await expect(profileService.updateUserProfile('user-id', {})).rejects.toThrow('Database error');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(profileService.updateUserProfile('nonexistent-id', {})).rejects.toThrow('User not found');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it('should throw error for invalid user role', async () => {
            // Arrange
            const mockInvalidUser = {
                id: 'user-id',
                role: { key: 'invalid_role' }
            };
            mockDbManager.models.User.findByPk.mockResolvedValue(mockInvalidUser);

            // Act & Assert
            await expect(profileService.updateUserProfile('user-id', {})).rejects.toThrow('Invalid user role');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe('updateAvatar', () => {
        const mockUser = {
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockUser.update.mockResolvedValue();
        });

        it('should update avatar successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const avatarUrl = 'https://example.com/avatar.jpg';

            // Act
            await profileService.updateAvatar(userId, avatarUrl);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(userId);
            expect(mockUser.update).toHaveBeenCalledWith({ avatarUrl });
        });

        it('should throw error for invalid avatar URL', async () => {
            // Act & Assert
            await expect(profileService.updateAvatar('user-id', null)).rejects.toThrow('Invalid avatar URL');
            await expect(profileService.updateAvatar('user-id', '')).rejects.toThrow('Invalid avatar URL');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(profileService.updateAvatar('user-id', 'avatar.jpg')).rejects.toThrow('User not found');
        });
    });

    describe('updateBanner', () => {
        const mockUser = {
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockUser.update.mockResolvedValue();
        });

        it('should update banner successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const bannerUrl = 'https://example.com/banner.jpg';

            // Act
            await profileService.updateBanner(userId, bannerUrl);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(userId);
            expect(mockUser.update).toHaveBeenCalledWith({ bannerUrl });
        });

        it('should throw error for invalid banner URL', async () => {
            // Act & Assert
            await expect(profileService.updateBanner('user-id', null)).rejects.toThrow('Invalid banner URL');
        });
    });

    describe('changePassword', () => {
        const mockUser = {
            checkPassword: jest.fn(),
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(mockUser)
            });
            mockUser.checkPassword.mockResolvedValue(true);
            mockUser.update.mockResolvedValue();
        });

        it('should change password successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const currentPassword = 'oldPassword123!';
            const newPassword = 'newPassword123!';

            // Act
            await profileService.changePassword(userId, currentPassword, newPassword);

            // Assert
            expect(mockDbManager.models.User.scope).toHaveBeenCalledWith('withPassword');
            expect(mockUser.checkPassword).toHaveBeenCalledWith(currentPassword);
            expect(mockUser.update).toHaveBeenCalledWith({ passwordHash: newPassword });
        });

        it('should throw error for incorrect current password', async () => {
            // Arrange
            mockUser.checkPassword.mockResolvedValue(false);

            // Act & Assert
            await expect(profileService.changePassword('user-id', 'wrongPassword', 'newPassword123!')).rejects.toThrow('Current password is incorrect');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(null)
            });

            // Act & Assert
            await expect(profileService.changePassword('nonexistent-id', 'password', 'newPassword')).rejects.toThrow('User not found');
        });
    });

    describe('changeEmail', () => {
        const mockUser = {
            id: 'user-id',
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockUser.update.mockResolvedValue();
        });

        it('should change email successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const newEmail = 'newemail@example.com';
            mockDbManager.models.User.findOne.mockResolvedValue(null); // No existing user with this email

            // Act
            await profileService.changeEmail(userId, newEmail);

            // Assert
            expect(mockDbManager.models.User.findOne).toHaveBeenCalledWith({
                where: { email: newEmail }
            });
            expect(mockUser.update).toHaveBeenCalledWith({
                email: newEmail,
                emailVerified: false
            });
        });

        it('should allow changing to same email', async () => {
            // Arrange
            const userId = 'user-id';
            const newEmail = 'same@example.com';
            const existingUser = { id: 'user-id', email: 'same@example.com' };
            mockDbManager.models.User.findOne.mockResolvedValue(existingUser);

            // Act
            await profileService.changeEmail(userId, newEmail);

            // Assert
            expect(mockUser.update).toHaveBeenCalledWith({
                email: newEmail,
                emailVerified: false
            });
        });

        it('should throw error for email already in use by another user', async () => {
            // Arrange
            const userId = 'user-id';
            const newEmail = 'taken@example.com';
            const existingUser = { id: 'different-user-id', email: 'taken@example.com' };
            mockDbManager.models.User.findOne.mockResolvedValue(existingUser);

            // Act & Assert
            await expect(profileService.changeEmail(userId, newEmail)).rejects.toThrow('Email already in use');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findOne.mockResolvedValue(null);
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(profileService.changeEmail('nonexistent-id', 'new@example.com')).rejects.toThrow('User not found');
        });
    });
});