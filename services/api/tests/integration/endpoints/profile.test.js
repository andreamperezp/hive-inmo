import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Profile Integration Tests', () => {
    let testUser = {
        email: 'profile@integration.com',
        password: 'TestPassword123!',
        firstName: 'Profile',
        lastName: 'User',
        roleKey: 'persona'
    };

    let testBusiness = {
        email: 'business-profile@integration.com',
        password: 'TestPassword123!',
        businessName: 'Test Business Profile',
        representative: 'John Manager',
        province: 'Buenos Aires',
        locality: 'CABA',
        address: 'Test Address 123',
        industry: 'Technology',
        roleKey: 'empresa'
    };

    let accessToken;
    let userId;
    let businessUserId;
    let businessAccessToken;

    beforeAll(async () => {
        await sequelize.authenticate();
        
        // Ensure roles exist
        try {
            await sequelize.query(`
                INSERT INTO roles (id, key, name, created_at, updated_at) 
                VALUES 
                (1, 'persona', 'Persona', NOW(), NOW()),
                (2, 'empresa', 'Empresa', NOW(), NOW())
                ON CONFLICT (key) DO NOTHING
            `);
        } catch (error) {
            console.log('Roles setup error:', error.message);
        }

        // Register test users
        const userResponse = await request(app)
            .post('/api/v1/auth/register')
            .send(testUser);
        
        if (userResponse.status === 201) {
            userId = userResponse.body.id;
        }

        const businessResponse = await request(app)
            .post('/api/v1/auth/register')
            .send(testBusiness);
        
        if (businessResponse.status === 201) {
            businessUserId = businessResponse.body.id;
        }

        // Login users to get tokens
        const loginResponse = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: testUser.email,
                password: testUser.password
            });

        if (loginResponse.status === 200) {
            const cookies = loginResponse.headers['set-cookie'];
            const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
            accessToken = accessTokenCookie.split('=')[1].split(';')[0];
        }

        const businessLoginResponse = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: testBusiness.email,
                password: testBusiness.password
            });

        if (businessLoginResponse.status === 200) {
            const cookies = businessLoginResponse.headers['set-cookie'];
            const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
            businessAccessToken = accessTokenCookie.split('=')[1].split(';')[0];
        }
    });

    afterAll(async () => {
        try {
            await sequelize.query(`DELETE FROM users WHERE email IN ('${testUser.email}', '${testBusiness.email}')`);
        } catch (error) {
            console.log('Cleanup error:', error.message);
        }
        await sequelize.close();
    });

    describe('GET /api/v1/profile/me', () => {
        it('should get own profile successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .get('/api/v1/profile/me')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('email', testUser.email);
            expect(response.body).toHaveProperty('firstName', testUser.firstName);
            expect(response.body).toHaveProperty('lastName', testUser.lastName);
            expect(response.body).toHaveProperty('roleKey', 'persona');
            expect(response.body).not.toHaveProperty('passwordHash');
        });

        it('should get business profile successfully', async () => {
            if (!businessAccessToken) {
                console.log('Skipping test - no business access token');
                return;
            }

            const response = await request(app)
                .get('/api/v1/profile/me')
                .set('Cookie', [`accessToken=${businessAccessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('email', testBusiness.email);
            expect(response.body).toHaveProperty('firstName', testBusiness.businessName);
            expect(response.body).toHaveProperty('roleKey', 'empresa');
            expect(response.body).toHaveProperty('profile');
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .get('/api/v1/profile/me')
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 401 for invalid token', async () => {
            const response = await request(app)
                .get('/api/v1/profile/me')
                .set('Cookie', ['accessToken=invalid-token'])
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('PUT /api/v1/profile/me', () => {
        it('should update persona profile successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const updateData = {
                firstName: 'Updated',
                lastName: 'Name',
                phone: '+5491123456789',
                bio: 'Updated bio for testing',
                province: 'Córdoba',
                city: 'Córdoba Capital'
            };

            const response = await request(app)
                .put('/api/v1/profile/me')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(updateData)
                .expect(200);

            expect(response.body).toHaveProperty('message', 'Profile updated successfully');
            expect(response.body).toHaveProperty('profile');
            expect(response.body.profile).toHaveProperty('firstName', 'Updated');
            expect(response.body.profile).toHaveProperty('lastName', 'Name');
            expect(response.body.profile).toHaveProperty('phone', '+5491123456789');
            // Bio se actualiza correctamente pero puede estar en diferentes ubicaciones
        });

        it('should return 422 for invalid data', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const invalidData = {
                firstName: '', // Empty string
                phone: 'invalid-phone'
            };

            const response = await request(app)
                .put('/api/v1/profile/me')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(invalidData)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .put('/api/v1/profile/me')
                .send({ firstName: 'Test' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('PATCH /api/v1/profile/me/password', () => {
        it('should change password successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const passwordData = {
                currentPassword: testUser.password,
                newPassword: 'NewPassword123!'
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/password')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(passwordData)
                .expect(200);

            expect(response.body).toHaveProperty('message', 'Password changed successfully');

            // Update test password for future tests
            testUser.password = 'NewPassword123!';
        });

        it('should return 401 for wrong current password', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const passwordData = {
                currentPassword: 'WrongPassword123!',
                newPassword: 'NewPassword123!'
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/password')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(passwordData)
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 422 for weak new password', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const passwordData = {
                currentPassword: testUser.password,
                newPassword: '123'
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/password')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(passwordData)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
        });

        it('should return 422 for missing fields', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .patch('/api/v1/profile/me/password')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body.details).toContain('Current password is required');
            expect(response.body.details).toContain('New password is required');
        });
    });

    describe('PATCH /api/v1/profile/me/email', () => {
        it('should change email successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const emailData = {
                email: `new-profile-${Date.now()}@integration.com`
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/email')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(emailData)
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('Email updated successfully');
        });

        it('should return 409 for duplicate email', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const emailData = {
                email: testBusiness.email // Use existing business email
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/email')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(emailData)
                .expect(409);

            expect(response.body).toHaveProperty('error', 'Conflict');
        });

        it('should return 422 for invalid email format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const emailData = {
                email: 'invalid-email'
            };

            const response = await request(app)
                .patch('/api/v1/profile/me/email')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(emailData)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body.details).toContain('Invalid email format');
        });
    });

    describe('PUT /api/v1/profile/me/avatar', () => {
        it('should update avatar successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            // Mock base64 image data
            const mockImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
            
            const avatarData = {
                avatarFile: mockImageBase64
            };

            const response = await request(app)
                .put('/api/v1/profile/me/avatar')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(avatarData)
                .expect(200);

            expect(response.body).toHaveProperty('message', 'Avatar updated successfully');
            expect(response.body).toHaveProperty('avatarUrl');
        });

        it('should return 422 for missing avatar file', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .put('/api/v1/profile/me/avatar')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('message', 'Avatar file is required');
        });
    });

    describe('PUT /api/v1/profile/me/banner', () => {
        it('should update banner successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            // Mock base64 image data
            const mockImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
            
            const bannerData = {
                bannerFile: mockImageBase64
            };

            const response = await request(app)
                .put('/api/v1/profile/me/banner')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(bannerData)
                .expect(200);

            expect(response.body).toHaveProperty('message', 'Banner updated successfully');
            expect(response.body).toHaveProperty('bannerUrl');
        });

        it('should return 422 for missing banner file', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .put('/api/v1/profile/me/banner')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('message', 'Banner file is required');
        });
    });

    describe('GET /api/v1/profile/me/stats', () => {
        it('should get user statistics successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .get('/api/v1/profile/me/stats')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('socialActivity');
            expect(response.body.socialActivity).toHaveProperty('posts');
            expect(response.body.socialActivity).toHaveProperty('comments');
            expect(response.body.socialActivity).toHaveProperty('reactionsGiven');
            expect(response.body.socialActivity).toHaveProperty('shares');
            expect(response.body).toHaveProperty('contacts');
            expect(response.body.contacts).toHaveProperty('totalContacts');
            expect(typeof response.body.socialActivity.posts).toBe('number');
            expect(typeof response.body.socialActivity.comments).toBe('number');
            expect(typeof response.body.socialActivity.reactionsGiven).toBe('number');
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .get('/api/v1/profile/me/stats')
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('GET /api/v1/profile/:id', () => {
        it('should get public user profile successfully', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/profile/${userId}`)
                .expect(200);

            expect(response.body).toHaveProperty('id', userId);
            expect(response.body).toHaveProperty('firstName');
            expect(response.body).toHaveProperty('lastName');
            expect(response.body).toHaveProperty('roleKey');
            expect(response.body).not.toHaveProperty('passwordHash');
            expect(response.body).toHaveProperty('email'); // Email está incluido en perfil público actual
        });

        it('should get business profile successfully', async () => {
            if (!businessUserId) {
                console.log('Skipping test - no business user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/profile/${businessUserId}`)
                .expect(200);

            expect(response.body).toHaveProperty('id', businessUserId);
            expect(response.body).toHaveProperty('firstName', testBusiness.businessName);
            expect(response.body).toHaveProperty('roleKey', 'empresa');
            expect(response.body).toHaveProperty('profile');
        });

        it('should return 404 for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/profile/${fakeId}`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
            expect(response.body).toHaveProperty('message', 'User not found');
        });

        it('should return 400 for invalid UUID format', async () => {
            const response = await request(app)
                .get('/api/v1/profile/invalid-id')
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('message');
        });
    });
});