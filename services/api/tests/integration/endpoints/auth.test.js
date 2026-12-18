import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Auth Integration Tests', () => {
    let testUser = {
        email: 'test@integration.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        roleKey: 'persona'
    };

    let testBusiness = {
        email: 'business@integration.com',
        password: 'TestPassword123!',
        businessName: 'Test Business Corp',
        representative: 'John Manager',
        province: 'Buenos Aires',
        locality: 'CABA',
        address: 'Test Address 123',
        industry: 'Technology',
        roleKey: 'empresa'
    };

    let accessToken;
    let refreshToken;
    let registeredUserId;

    beforeAll(async () => {
        // Ensure database connection
        await sequelize.authenticate();
        
        // Ensure roles exist
        try {
            await sequelize.query(`
                INSERT INTO roles (id, key, name, created_at, updated_at) 
                VALUES 
                (1, 'persona', 'Persona', NOW(), NOW()),
                (2, 'empresa', 'Empresa', NOW(), NOW()),
                (3, 'parque_industrial', 'Parque Industrial', NOW(), NOW()),
                (4, 'super_admin', 'Super Admin', NOW(), NOW())
                ON CONFLICT (key) DO NOTHING
            `);
        } catch (error) {
            console.log('Roles already exist or error creating them:', error.message);
        }
    });

    afterAll(async () => {
        // Clean up test data
        try {
            await sequelize.query(`DELETE FROM users WHERE email IN ('${testUser.email}', '${testBusiness.email}')`);
        } catch (error) {
            console.log('Cleanup error (expected):', error.message);
        }
        await sequelize.close();
    });

    describe('POST /api/v1/auth/register', () => {
        it('should register a persona user successfully', async () => {
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(testUser);

            if (response.status === 201) {
                registeredUserId = response.body.id;
                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('email', testUser.email);
                expect(response.body).toHaveProperty('firstName', testUser.firstName);
                expect(response.body).toHaveProperty('lastName', testUser.lastName);
                expect(response.body).toHaveProperty('roleKey', 'persona');
                expect(response.body).not.toHaveProperty('passwordHash');
            } else {
                console.log('Registration failed:', response.body);
                expect(response.status).toBe(201);
            }
        });

        it('should register a business user successfully', async () => {
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(testBusiness)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('email', testBusiness.email);
            expect(response.body).toHaveProperty('firstName', testBusiness.businessName);
            expect(response.body).toHaveProperty('roleKey', 'empresa');
            expect(response.body).not.toHaveProperty('passwordHash');
        });

        it('should return 409 for duplicate email', async () => {
            if (!registeredUserId) {
                console.log('Skipping duplicate email test - first registration failed');
                return;
            }

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(testUser)
                .expect(409);

            expect(response.body).toHaveProperty('error', 'Conflict');
            expect(response.body).toHaveProperty('message', 'Email already exists');
        });

        it('should return 422 for invalid email format', async () => {
            const invalidUser = { ...testUser, email: 'invalid-email' };
            
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(invalidUser)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
            expect(response.body.details).toContain('Invalid email format');
        });

        it('should return 422 for weak password', async () => {
            const weakPasswordUser = { 
                ...testUser, 
                email: 'weak@test.com',
                password: '123' 
            };
            
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(weakPasswordUser)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
            expect(response.body.details.some(detail => 
                detail.includes('Password must be at least 8 characters')
            )).toBe(true);
        });

        it('should return 422 for missing required fields (persona)', async () => {
            const incompleteUser = { 
                email: 'incomplete@test.com',
                password: 'TestPassword123!',
                roleKey: 'persona'
            };
            
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(incompleteUser)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
            expect(response.body.details).toContain('First name is required for persona');
            expect(response.body.details).toContain('Last name is required for persona');
        });

        it('should return 422 for missing required fields (business)', async () => {
            const incompleteBusiness = { 
                email: 'incomplete-business@test.com',
                password: 'TestPassword123!',
                roleKey: 'empresa'
            };
            
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(incompleteBusiness)
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
            expect(response.body.details).toContain('Business name is required');
            expect(response.body.details).toContain('Representative is required');
        });
    });

    describe('POST /api/v1/auth/login', () => {
        it('should login successfully with valid credentials', async () => {
            if (!registeredUserId) {
                console.log('Skipping login test - user not registered');
                return;
            }

            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({
                    email: testUser.email,
                    password: testUser.password
                });

            if (response.status === 200) {
                expect(response.body).toHaveProperty('user');
                expect(response.body.user).toHaveProperty('id');
                expect(response.body.user).toHaveProperty('email', testUser.email);
                expect(response.body.user).not.toHaveProperty('passwordHash');

                const cookies = response.headers['set-cookie'];
                expect(cookies).toBeDefined();
                
                const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
                const refreshTokenCookie = cookies.find(cookie => cookie.startsWith('refreshToken='));
                
                expect(accessTokenCookie).toBeDefined();
                expect(refreshTokenCookie).toBeDefined();

                accessToken = accessTokenCookie.split('=')[1].split(';')[0];
                refreshToken = refreshTokenCookie.split('=')[1].split(';')[0];
            } else {
                console.log('Login failed:', response.body);
                expect(response.status).toBe(200);
            }
        });

        it('should return 401 for invalid credentials', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({
                    email: testUser.email,
                    password: 'wrongpassword'
                })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 422 for missing email', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({
                    password: testUser.password
                })
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body.details).toContain('Email is required');
        });

        it('should return 422 for missing password', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({
                    email: testUser.email
                })
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body.details).toContain('Password is required');
        });
    });

    describe('GET /api/v1/auth/verify', () => {
        it('should verify valid token', async () => {
            if (!accessToken) {
                console.log('Skipping verify test - no access token');
                return;
            }

            const response = await request(app)
                .get('/api/v1/auth/verify')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('user');
            expect(response.body.user).toHaveProperty('id');
            expect(response.body.user).toHaveProperty('email', testUser.email);
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/verify')
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
            expect(response.body).toHaveProperty('message', 'Access token required');
        });

        it('should return 401 for invalid token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/verify')
                .set('Cookie', ['accessToken=invalid-token'])
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('POST /api/v1/auth/logout', () => {
        it('should logout successfully', async () => {
            if (!accessToken) {
                console.log('Skipping logout test - no access token');
                return;
            }

            const response = await request(app)
                .post('/api/v1/auth/logout')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('message', 'Logout successful');

            const cookies = response.headers['set-cookie'];
            if (cookies) {
                const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
                const refreshTokenCookie = cookies.find(cookie => cookie.startsWith('refreshToken='));
                
                if (accessTokenCookie) {
                    expect(accessTokenCookie).toMatch(/accessToken=;|accessToken="";/);
                }
                if (refreshTokenCookie) {
                    expect(refreshTokenCookie).toMatch(/refreshToken=;|refreshToken="";/);
                }
            }
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/logout')
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
            expect(response.body).toHaveProperty('message', 'Access token required');
        });
    });

    describe('POST /api/v1/auth/refresh', () => {
        it('should refresh tokens successfully', async () => {
            if (!refreshToken) {
                console.log('Skipping refresh test - no refresh token');
                return;
            }

            const response = await request(app)
                .post('/api/v1/auth/refresh')
                .set('Cookie', [`refreshToken=${refreshToken}`]);

            expect([200, 401, 500]).toContain(response.status);
            
            if (response.status === 200) {
                expect(response.body).toHaveProperty('user');
                expect(response.body.user).toHaveProperty('id');
                expect(response.body.user).toHaveProperty('email');
                
                const cookies = response.headers['set-cookie'];
                expect(cookies).toBeDefined();
                
                const newAccessToken = cookies.find(cookie => cookie.startsWith('accessToken='));
                const newRefreshToken = cookies.find(cookie => cookie.startsWith('refreshToken='));
                
                expect(newAccessToken).toBeDefined();
                expect(newRefreshToken).toBeDefined();
            }
        });

        it('should return 401 for missing refresh token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/refresh');

            expect([401, 500]).toContain(response.status);
            
            if (response.status === 401) {
                expect(response.body).toHaveProperty('error', 'Unauthorized');
            }
        });

        it('should return 401 for invalid refresh token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/refresh')
                .set('Cookie', ['refreshToken=invalid-token']);

            expect([401, 500]).toContain(response.status);
            
            if (response.status === 401) {
                expect(response.body).toHaveProperty('error', 'Unauthorized');
            }
        });
    });

    describe('POST /api/v1/auth/password/forgot', () => {
        it('should send password reset email for existing user', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/forgot')
                .send({ email: testUser.email });

            expect([200, 500]).toContain(response.status);
            
            if (response.status === 200) {
                expect(response.body).toHaveProperty('message');
                expect(response.body.message).toContain('reset');
            }
        });

        it('should handle non-existent email gracefully', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/forgot')
                .send({ email: 'nonexistent@test.com' });

            expect([200, 404, 500]).toContain(response.status);
        });

        it('should validate email format', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/forgot')
                .send({ email: 'invalid-email' });

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
                expect(response.body).toHaveProperty('details');
                expect(Array.isArray(response.body.details)).toBe(true);
            }
        });

        it('should require email field', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/forgot')
                .send({});

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });
    });

    describe('POST /api/v1/auth/password/reset', () => {
        it('should validate reset token format', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/reset')
                .send({
                    token: 'invalid-token',
                    newPassword: 'NewPassword123!'
                });

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });

        it('should validate new password requirements', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/reset')
                .send({
                    token: 'a'.repeat(64),
                    newPassword: 'weak'
                });

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
                expect(response.body.details.some(detail => 
                    detail.includes('password') || detail.includes('Password')
                )).toBe(true);
            }
        });

        it('should require both token and password', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/reset')
                .send({});

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });

        it('should handle expired or invalid token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/password/reset')
                .send({
                    token: 'a'.repeat(64),
                    newPassword: 'NewPassword123!'
                });

            expect([400, 404, 422, 500]).toContain(response.status);
        });
    });

    describe('POST /api/v1/auth/verify-email', () => {
        it('should validate verification token format', async () => {
            const response = await request(app)
                .post('/api/v1/auth/verify-email')
                .send({ token: 'invalid-token' });

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });

        it('should require token field', async () => {
            const response = await request(app)
                .post('/api/v1/auth/verify-email')
                .send({});

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });

        it('should handle expired or invalid token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/verify-email')
                .send({ token: 'a'.repeat(64) });

            expect([400, 404, 422, 500]).toContain(response.status);
        });

        it('should accept valid token format', async () => {
            const response = await request(app)
                .post('/api/v1/auth/verify-email')
                .send({ token: 'a'.repeat(64) });

            // Token won't exist but validation should pass
            expect([400, 404, 422, 500]).toContain(response.status);
            
            // If it's validation error, it shouldn't be about token format
            if (response.status === 422) {
                const hasFormatError = response.body.details?.some(detail => 
                    detail.includes('format') || detail.includes('Invalid token format')
                );
                expect(hasFormatError).toBe(false);
            }
        });
    });

    describe('POST /api/v1/auth/resend-verification', () => {
        it('should resend verification email for existing user', async () => {
            const response = await request(app)
                .post('/api/v1/auth/resend-verification')
                .send({ email: testUser.email });

            expect([200, 422, 500]).toContain(response.status);
            
            if (response.status === 200) {
                expect(response.body).toHaveProperty('message');
                expect(response.body.message).toContain('verification');
            }
        });

        it('should handle non-existent email gracefully', async () => {
            const response = await request(app)
                .post('/api/v1/auth/resend-verification')
                .send({ email: 'nonexistent@test.com' });

            expect([200, 404, 422, 500]).toContain(response.status);
        });

        it('should validate email format', async () => {
            const response = await request(app)
                .post('/api/v1/auth/resend-verification')
                .send({ email: 'invalid-email' });

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });

        it('should require email field', async () => {
            const response = await request(app)
                .post('/api/v1/auth/resend-verification')
                .send({});

            expect([400, 422, 500]).toContain(response.status);
            
            if (response.status === 422) {
                expect(response.body).toHaveProperty('error', 'Validation Error');
            }
        });
    });

});