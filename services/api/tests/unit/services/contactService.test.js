import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findByPk: jest.fn(),
            findAndCountAll: jest.fn()
        },
        ContactRequest: {
            create: jest.fn(),
            findByPk: jest.fn(),
            findOne: jest.fn(),
            findAndCountAll: jest.fn(),
            findAll: jest.fn(),
            unscoped: jest.fn()
        },
        Contact: {
            findOne: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            create: jest.fn(),
            unscoped: jest.fn()
        },
        Role: {},
        BusinessProfile: {}
    },
    sequelize: {
        transaction: jest.fn(),
        query: jest.fn(),
        QueryTypes: { SELECT: 'SELECT' }
    }
};

const mockEmailService = {
    sendContactRequest: jest.fn(),
    sendContactAccepted: jest.fn()
};

const mockFormatters = {
    formatContactUserResponse: jest.fn((user) => ({
        id: user.id,
        firstName: user.firstName || user.first_name,
        lastName: user.lastName || user.last_name
    })),
    formatContactRequestResponse: jest.fn((request) => ({
        id: request.id,
        senderId: request.senderId,
        receiverId: request.receiverId,
        status: request.status
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/services/emailService.js', () => ({
    default: mockEmailService
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: contactService } = await import('../../../src/app/services/contactService.js');

describe('ContactService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sendContactRequest', () => {
        const mockReceiver = { id: 'receiver-id', email: 'receiver@example.com', isActive: true };
        const mockRequest = { id: 'request-id', senderId: 'sender-id', receiverId: 'receiver-id', status: 'pending' };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockReceiver);
            mockDbManager.models.ContactRequest.create.mockResolvedValue(mockRequest);
            mockEmailService.sendContactRequest.mockResolvedValue();
        });

        it('should send contact request successfully', async () => {
            // Arrange
            const senderId = 'sender-id';
            const receiverId = 'receiver-id';
            const message = 'Hello, let\'s connect!';

            // Mock no existing request or contact
            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue(null);
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue(null);
            jest.spyOn(contactService, '_getRequestWithUsers').mockResolvedValue({
                ...mockRequest,
                sender: { firstName: 'John', lastName: 'Doe', role: { key: 'persona' } }
            });

            // Act
            const result = await contactService.sendContactRequest(senderId, receiverId, message);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(receiverId);
            expect(mockDbManager.models.ContactRequest.create).toHaveBeenCalledWith({
                senderId,
                receiverId,
                message,
                status: 'pending'
            });
            expect(mockEmailService.sendContactRequest).toHaveBeenCalled();
            expect(mockFormatters.formatContactRequestResponse).toHaveBeenCalled();
        });

        it('should throw error when sending request to yourself', async () => {
            // Act & Assert
            await expect(contactService.sendContactRequest('user-id', 'user-id')).rejects.toThrow('Cannot send contact request to yourself');
        });

        it('should throw error for inactive user', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue({ id: 'receiver-id', isActive: false });

            // Act & Assert
            await expect(contactService.sendContactRequest('sender-id', 'receiver-id')).rejects.toThrow('User not found or inactive');
        });

        it('should throw error for existing pending request', async () => {
            // Arrange
            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue({
                status: 'pending',
                isDeleted: false
            });

            // Act & Assert
            await expect(contactService.sendContactRequest('sender-id', 'receiver-id')).rejects.toThrow('Contact request already exists');
        });

        it('should throw error for existing contact', async () => {
            // Arrange
            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue(null);
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue({ id: 'contact-id' });

            // Act & Assert
            await expect(contactService.sendContactRequest('sender-id', 'receiver-id')).rejects.toThrow('Users are already contacts');
        });

        it('should reactivate cancelled request', async () => {
            // Arrange
            const cancelledRequest = {
                id: 'request-id',
                status: 'rejected',
                isDeleted: true,
                update: jest.fn().mockResolvedValue()
            };

            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue(cancelledRequest);
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue(null);
            jest.spyOn(contactService, '_getRequestWithUsers').mockResolvedValue(cancelledRequest);

            // Act
            await contactService.sendContactRequest('sender-id', 'receiver-id', 'New message');

            // Assert
            expect(cancelledRequest.update).toHaveBeenCalledWith({
                senderId: 'sender-id',
                receiverId: 'receiver-id',
                status: 'pending',
                isDeleted: false,
                message: 'New message'
            });
        });
    });

    describe('getContactRequests', () => {
        const mockRequests = [
            { id: 'request-1', senderId: 'sender-1', receiverId: 'user-id', status: 'pending' },
            { id: 'request-2', senderId: 'sender-2', receiverId: 'user-id', status: 'pending' }
        ];

        beforeEach(() => {
            mockDbManager.models.ContactRequest.findAndCountAll.mockResolvedValue({
                count: 2,
                rows: mockRequests
            });
        });

        it('should get received contact requests', async () => {
            // Arrange
            const userId = 'user-id';
            const type = 'received';
            const page = 1;
            const limit = 10;

            // Act
            const result = await contactService.getContactRequests(userId, type, null, page, limit);

            // Assert
            expect(mockDbManager.models.ContactRequest.findAndCountAll).toHaveBeenCalledWith({
                where: { isDeleted: false, receiverId: userId },
                include: expect.any(Array),
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']]
            });
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(2);
        });

        it('should get sent contact requests', async () => {
            // Arrange
            const userId = 'user-id';
            const type = 'sent';

            // Act
            await contactService.getContactRequests(userId, type);

            // Assert
            expect(mockDbManager.models.ContactRequest.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        senderId: userId
                    })
                })
            );
        });

        it('should filter by status', async () => {
            // Arrange
            const userId = 'user-id';
            const type = 'received';
            const status = 'pending';

            // Act
            await contactService.getContactRequests(userId, type, status);

            // Assert
            expect(mockDbManager.models.ContactRequest.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        status: 'pending'
                    })
                })
            );
        });
    });

    describe('updateContactRequestStatus', () => {
        const mockRequest = {
            id: 'request-id',
            senderId: 'sender-id',
            receiverId: 'receiver-id',
            status: 'pending',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.ContactRequest.findByPk.mockResolvedValue(mockRequest);
            mockRequest.update.mockResolvedValue();
            jest.spyOn(contactService, '_getRequestWithUsers').mockResolvedValue(mockRequest);
        });

        it('should accept contact request successfully', async () => {
            // Arrange
            const requestId = 'request-id';
            const userId = 'receiver-id';
            const status = 'accepted';

            jest.spyOn(contactService, '_createBidirectionalContact').mockResolvedValue();
            // Mock both user queries with complete structure
            mockDbManager.models.User.findByPk
                .mockResolvedValueOnce({ email: 'sender@example.com' })
                .mockResolvedValueOnce({
                    firstName: 'Accepter',
                    lastName: 'User',
                    role: { key: 'persona' },
                    businessProfile: null
                });
            mockEmailService.sendContactAccepted.mockResolvedValue();

            // Act
            const result = await contactService.updateContactRequestStatus(requestId, userId, status);

            // Assert
            expect(mockRequest.update).toHaveBeenCalledWith({ status: 'accepted', isDeleted: false });
            expect(contactService._createBidirectionalContact).toHaveBeenCalledWith('sender-id', 'receiver-id');
            expect(mockFormatters.formatContactRequestResponse).toHaveBeenCalled();
        });

        it('should reject contact request successfully', async () => {
            // Arrange
            const requestId = 'request-id';
            const userId = 'receiver-id';
            const status = 'rejected';

            // Act
            await contactService.updateContactRequestStatus(requestId, userId, status);

            // Assert
            expect(mockRequest.update).toHaveBeenCalledWith({ status: 'rejected', isDeleted: false });
        });

        it('should throw error for invalid status', async () => {
            // Act & Assert
            await expect(contactService.updateContactRequestStatus('request-id', 'user-id', 'invalid')).rejects.toThrow('Invalid status value');
        });

        it('should throw error for request not found', async () => {
            // Arrange
            mockDbManager.models.ContactRequest.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(contactService.updateContactRequestStatus('nonexistent-id', 'user-id', 'accepted')).rejects.toThrow('Contact request not found');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockRequest.receiverId = 'different-user-id';

            // Act & Assert
            await expect(contactService.updateContactRequestStatus('request-id', 'user-id', 'accepted')).rejects.toThrow('Not authorized to update this request');
        });

        it('should throw error for already processed request', async () => {
            // Arrange
            mockRequest.receiverId = 'receiver-id'; // Ensure correct receiver
            mockRequest.status = 'accepted';

            // Act & Assert
            await expect(contactService.updateContactRequestStatus('request-id', 'receiver-id', 'rejected')).rejects.toThrow('Request already processed');
        });
    });

    describe('cancelContactRequest', () => {
        const mockRequest = {
            id: 'request-id',
            senderId: 'sender-id',
            receiverId: 'receiver-id',
            status: 'pending',
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.ContactRequest.findByPk.mockResolvedValue(mockRequest);
            mockRequest.update.mockResolvedValue();
        });

        it('should cancel contact request successfully', async () => {
            // Arrange
            const requestId = 'request-id';
            const userId = 'sender-id';

            // Act
            const result = await contactService.cancelContactRequest(requestId, userId);

            // Assert
            expect(mockRequest.update).toHaveBeenCalledWith({ isDeleted: true });
            expect(result).toEqual({ message: 'Contact request cancelled successfully' });
        });

        it('should throw error for request not found', async () => {
            // Arrange
            mockDbManager.models.ContactRequest.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(contactService.cancelContactRequest('nonexistent-id', 'user-id')).rejects.toThrow('Contact request not found');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockRequest.senderId = 'different-user-id';

            // Act & Assert
            await expect(contactService.cancelContactRequest('request-id', 'user-id')).rejects.toThrow('Not authorized to cancel this request');
        });

        it('should throw error for processed request', async () => {
            // Arrange
            mockRequest.senderId = 'sender-id'; // Ensure correct sender
            mockRequest.status = 'accepted';

            // Act & Assert
            await expect(contactService.cancelContactRequest('request-id', 'sender-id')).rejects.toThrow('Cannot cancel processed request');
        });
    });

    describe('getContacts', () => {
        const mockContacts = [
            {
                id: 'contact-1',
                userId: 'user-id',
                contactId: 'contact-user-1',
                contact: { id: 'contact-user-1', firstName: 'John', lastName: 'Doe' }
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Contact.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockContacts
            });
        });

        it('should get user contacts with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await contactService.getContacts(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Contact.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', isDeleted: false },
                include: expect.any(Array),
                limit: 10,
                offset: 0,
                order: [['connected_at', 'DESC']]
            });
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(1);
        });
    });

    describe('removeContact', () => {
        const mockContacts = [
            { id: 'contact-1', update: jest.fn() },
            { id: 'contact-2', update: jest.fn() }
        ];

        beforeEach(() => {
            mockDbManager.models.Contact.findAll.mockResolvedValue(mockContacts);
            mockContacts.forEach(contact => contact.update.mockResolvedValue());
        });

        it('should remove contact successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const targetUserId = 'target-user-id';

            // Act
            const result = await contactService.removeContact(userId, targetUserId);

            // Assert
            expect(mockDbManager.models.Contact.findAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        isDeleted: false
                    })
                })
            );
            expect(mockContacts[0].update).toHaveBeenCalledWith({ isDeleted: true });
            expect(mockContacts[1].update).toHaveBeenCalledWith({ isDeleted: true });
            expect(result).toEqual({ message: 'Contact removed successfully' });
        });

        it('should throw error for contact not found', async () => {
            // Arrange
            mockDbManager.models.Contact.findAll.mockResolvedValue([]);

            // Act & Assert
            await expect(contactService.removeContact('user-id', 'target-user-id')).rejects.toThrow('Contact relationship not found');
        });
    });

    describe('getConnectionStatus', () => {
        it('should return connected status for existing contact', async () => {
            // Arrange
            const mockContact = { id: 'contact-id', connectedAt: new Date() };
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue(mockContact);

            // Act
            const result = await contactService.getConnectionStatus('user-id', 'target-user-id');

            // Assert
            expect(result).toEqual({
                status: 'connected',
                connectedAt: mockContact.connectedAt
            });
        });

        it('should return pending status for existing request', async () => {
            // Arrange
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue(null);
            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue({
                id: 'request-id',
                status: 'pending',
                senderId: 'user-id',
                isDeleted: false
            });

            // Act
            const result = await contactService.getConnectionStatus('user-id', 'target-user-id');

            // Assert
            expect(result).toEqual({
                status: 'pending',
                type: 'sent',
                requestId: 'request-id'
            });
        });

        it('should return none status when no relationship exists', async () => {
            // Arrange
            jest.spyOn(contactService, '_findExistingContact').mockResolvedValue(null);
            jest.spyOn(contactService, '_findExistingRequest').mockResolvedValue(null);

            // Act
            const result = await contactService.getConnectionStatus('user-id', 'target-user-id');

            // Assert
            expect(result).toEqual({ status: 'none' });
        });
    });

    describe('getContactSuggestions', () => {
        beforeEach(() => {
            jest.spyOn(contactService, '_getExcludedUserIds').mockResolvedValue(['user-id', 'excluded-id']);
        });

        it('should return random users when no industrial sectors', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue({
                industrialSectors: [],
                businessProfile: null
            });
            mockDbManager.models.User.findAndCountAll.mockResolvedValue({
                count: 2,
                rows: [
                    { id: 'user-1', firstName: 'John' },
                    { id: 'user-2', firstName: 'Jane' }
                ]
            });

            // Act
            const result = await contactService.getContactSuggestions('user-id', 1, 10);

            // Assert
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(2);
        });

        it('should return users with similar industrial sectors', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue({
                industrialSectors: ['technology', 'finance']
            });
            mockDbManager.sequelize.query.mockResolvedValueOnce([
                { id: 'user-1', first_name: 'John', role_key: 'persona' }
            ]).mockResolvedValueOnce([{ total: '1' }]);

            // Act
            const result = await contactService.getContactSuggestions('user-id', 1, 10);

            // Assert
            expect(mockDbManager.sequelize.query).toHaveBeenCalledTimes(2);
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });
    });

    describe('getAvailableUsers', () => {
        beforeEach(() => {
            jest.spyOn(contactService, '_getExcludedUserIds').mockResolvedValue(['user-id']);
            mockDbManager.models.User.findAndCountAll.mockResolvedValue({
                count: 3,
                rows: [
                    { id: 'user-1', firstName: 'John' },
                    { id: 'user-2', firstName: 'Jane' },
                    { id: 'user-3', firstName: 'Bob' }
                ]
            });
        });

        it('should get available users with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await contactService.getAvailableUsers(userId, page, limit);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        isActive: true
                    }),
                    limit: 10,
                    offset: 0,
                    order: [['created_at', 'DESC']]
                })
            );
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(3);
        });
    });
});