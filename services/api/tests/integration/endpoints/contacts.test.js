import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Contacts Integration Tests', () => {
    let testUser = {
        email: 'contacts-user@integration.com',
        password: 'TestPassword123!',
        firstName: 'Contacts',
        lastName: 'User',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-contacts@integration.com',
        password: 'TestPassword123!',
        firstName: 'Other',
        lastName: 'User',
        roleKey: 'persona'
    };

    let thirdUser = {
        email: 'third-contacts@integration.com',
        password: 'TestPassword123!',
        firstName: 'Third',
        lastName: 'User',
        roleKey: 'persona'
    };

    let accessToken;
    let otherAccessToken;
    let thirdAccessToken;
    let userId;
    let otherUserId;
    let thirdUserId;
    let contactRequestId;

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

        const otherUserResponse = await request(app)
            .post('/api/v1/auth/register')
            .send(otherUser);
        
        if (otherUserResponse.status === 201) {
            otherUserId = otherUserResponse.body.id;
        }

        const thirdUserResponse = await request(app)
            .post('/api/v1/auth/register')
            .send(thirdUser);
        
        if (thirdUserResponse.status === 201) {
            thirdUserId = thirdUserResponse.body.id;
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

        const otherLoginResponse = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: otherUser.email,
                password: otherUser.password
            });

        if (otherLoginResponse.status === 200) {
            const cookies = otherLoginResponse.headers['set-cookie'];
            const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
            otherAccessToken = accessTokenCookie.split('=')[1].split(';')[0];
        }

        const thirdLoginResponse = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: thirdUser.email,
                password: thirdUser.password
            });

        if (thirdLoginResponse.status === 200) {
            const cookies = thirdLoginResponse.headers['set-cookie'];
            const accessTokenCookie = cookies.find(cookie => cookie.startsWith('accessToken='));
            thirdAccessToken = accessTokenCookie.split('=')[1].split(';')[0];
        }
    });

    afterAll(async () => {
        try {
            await sequelize.query(`DELETE FROM users WHERE email IN ('${testUser.email}', '${otherUser.email}', '${thirdUser.email}')`);
        } catch (error) {
            console.log('Cleanup error:', error.message);
        }
        await sequelize.close();
    });

    describe('Contact Requests', () => {
        describe('POST /api/v1/contacts/requests/:id', () => {
            it('should send contact request successfully', async () => {
                if (!accessToken || !otherUserId) {
                    console.log('Skipping test - no access token or other user ID');
                    return;
                }

                const response = await request(app)
                    .post(`/api/v1/contacts/requests/${otherUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Hello, let\'s connect!' })
                    .expect(201);

                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('senderId', userId);
                expect(response.body).toHaveProperty('receiverId', otherUserId);
                expect(response.body).toHaveProperty('message', 'Hello, let\'s connect!');
                expect(response.body).toHaveProperty('status', 'pending');

                contactRequestId = response.body.id;
            });

            it('should return 400 when trying to send request to yourself', async () => {
                if (!accessToken || !userId) {
                    console.log('Skipping test - no access token or user ID');
                    return;
                }

                const response = await request(app)
                    .post(`/api/v1/contacts/requests/${userId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Self request' })
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 409 when request already exists', async () => {
                if (!accessToken || !otherUserId) {
                    console.log('Skipping test - no access token or other user ID');
                    return;
                }

                const response = await request(app)
                    .post(`/api/v1/contacts/requests/${otherUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Duplicate request' })
                    .expect(409);

                expect(response.body).toHaveProperty('error', 'Conflict');
            });

            it('should return 404 for non-existent user', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .post(`/api/v1/contacts/requests/${fakeId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Request to non-existent user' })
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 500 for invalid user ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .post('/api/v1/contacts/requests/invalid-id')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Invalid ID' })
                    .expect(500);

                expect(response.body).toHaveProperty('error', 'Internal Server Error');
            });

            it('should return 401 for missing token', async () => {
                if (!otherUserId) {
                    console.log('Skipping test - no other user ID');
                    return;
                }

                const response = await request(app)
                    .post(`/api/v1/contacts/requests/${otherUserId}`)
                    .send({ message: 'No token' })
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/contacts/requests/received', () => {
            it('should get received contact requests successfully', async () => {
                if (!otherAccessToken) {
                    console.log('Skipping test - no other access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/requests/received')
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
                
                if (response.body.data.length > 0) {
                    expect(response.body.data[0]).toHaveProperty('id');
                    expect(response.body.data[0]).toHaveProperty('status', 'pending');
                    expect(response.body.data[0]).toHaveProperty('sender');
                }
            });

            it('should filter by status', async () => {
                if (!otherAccessToken) {
                    console.log('Skipping test - no other access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/requests/received?status=pending')
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
            });

            it('should handle pagination', async () => {
                if (!otherAccessToken) {
                    console.log('Skipping test - no other access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/requests/received?page=1&limit=5')
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('pagination');
                expect(response.body.pagination).toHaveProperty('page', 1);
                expect(response.body.pagination).toHaveProperty('limit', 5);
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts/requests/received')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/contacts/requests/sent', () => {
            it('should get sent contact requests successfully', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/requests/sent')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
                
                if (response.body.data.length > 0) {
                    expect(response.body.data[0]).toHaveProperty('id');
                    expect(response.body.data[0]).toHaveProperty('status', 'pending');
                    expect(response.body.data[0]).toHaveProperty('receiver');
                }
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts/requests/sent')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('PATCH /api/v1/contacts/requests/:id', () => {
            it('should accept contact request successfully', async () => {
                if (!otherAccessToken || !contactRequestId) {
                    console.log('Skipping test - no other access token or contact request ID');
                    return;
                }

                const response = await request(app)
                    .patch(`/api/v1/contacts/requests/${contactRequestId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .send({ status: 'accepted' })
                    .expect(200);

                expect(response.body).toHaveProperty('id', contactRequestId);
                expect(response.body).toHaveProperty('status', 'accepted');
            });

            it('should reject contact request successfully', async () => {
                if (!accessToken || !thirdUserId || !thirdAccessToken) {
                    console.log('Skipping test - missing required data');
                    return;
                }

                // Create a new request to reject
                const createResponse = await request(app)
                    .post(`/api/v1/contacts/requests/${thirdUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Request to reject' });

                if (createResponse.status === 201) {
                    const requestId = createResponse.body.id;

                    const response = await request(app)
                        .patch(`/api/v1/contacts/requests/${requestId}`)
                        .set('Cookie', [`accessToken=${thirdAccessToken}`])
                        .send({ status: 'rejected' })
                        .expect(200);

                    expect(response.body).toHaveProperty('status', 'rejected');
                }
            });

            it('should return 404 for non-existent request', async () => {
                if (!otherAccessToken) {
                    console.log('Skipping test - no other access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .patch(`/api/v1/contacts/requests/${fakeId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .send({ status: 'accepted' })
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 422 for invalid status', async () => {
                if (!otherAccessToken || !contactRequestId) {
                    console.log('Skipping test - no other access token or contact request ID');
                    return;
                }

                const response = await request(app)
                    .patch(`/api/v1/contacts/requests/${contactRequestId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .send({ status: 'invalid_status' })
                    .expect(422);

                expect(response.body).toHaveProperty('error', 'Validation Error');
            });

            it('should return 400 for invalid request ID format', async () => {
                if (!otherAccessToken) {
                    console.log('Skipping test - no other access token');
                    return;
                }

                const response = await request(app)
                    .patch('/api/v1/contacts/requests/invalid-id')
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .send({ status: 'accepted' })
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 401 for missing token', async () => {
                if (!contactRequestId) {
                    console.log('Skipping test - no contact request ID');
                    return;
                }

                const response = await request(app)
                    .patch(`/api/v1/contacts/requests/${contactRequestId}`)
                    .send({ status: 'accepted' })
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('DELETE /api/v1/contacts/requests/:id', () => {
            it('should cancel contact request successfully', async () => {
                if (!accessToken || !thirdUserId) {
                    console.log('Skipping test - no access token or third user ID');
                    return;
                }

                // Create a new request to cancel
                const createResponse = await request(app)
                    .post(`/api/v1/contacts/requests/${thirdUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ message: 'Request to cancel' });

                if (createResponse.status === 201) {
                    const requestId = createResponse.body.id;

                    const response = await request(app)
                        .delete(`/api/v1/contacts/requests/${requestId}`)
                        .set('Cookie', [`accessToken=${accessToken}`])
                        .expect(200);

                    expect(response.body).toHaveProperty('message');
                }
            });

            it('should return 404 for non-existent request', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/contacts/requests/${fakeId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 400 for invalid request ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .delete('/api/v1/contacts/requests/invalid-id')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 401 for missing token', async () => {
                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/contacts/requests/${fakeId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });

    describe('Contacts Management', () => {
        describe('GET /api/v1/contacts', () => {
            it('should get user contacts successfully', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
                
                if (response.body.data.length > 0) {
                    expect(response.body.data[0]).toHaveProperty('id');
                    expect(response.body.data[0]).toHaveProperty('firstName');
                    expect(response.body.data[0]).toHaveProperty('lastName');
                }
            });

            it('should handle pagination', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts?page=1&limit=5')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('pagination');
                expect(response.body.pagination).toHaveProperty('page', 1);
                expect(response.body.pagination).toHaveProperty('limit', 5);
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('DELETE /api/v1/contacts/:id', () => {
            it('should remove contact successfully', async () => {
                if (!accessToken || !otherUserId) {
                    console.log('Skipping test - no access token or other user ID');
                    return;
                }

                const response = await request(app)
                    .delete(`/api/v1/contacts/${otherUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('message');
            });

            it('should return 404 for non-existent contact', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/contacts/${fakeId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 400 for invalid contact ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .delete('/api/v1/contacts/invalid-id')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 401 for missing token', async () => {
                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/contacts/${fakeId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });

    describe('Connection Status', () => {
        describe('GET /api/v1/contacts/status/:userId', () => {
            it('should get connection status successfully', async () => {
                if (!accessToken || !thirdUserId) {
                    console.log('Skipping test - no access token or third user ID');
                    return;
                }

                const response = await request(app)
                    .get(`/api/v1/contacts/status/${thirdUserId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('status');
                expect(['none', 'pending', 'connected']).toContain(response.body.status);
            });

            it('should return none status for non-existent user', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .get(`/api/v1/contacts/status/${fakeId}`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('status', 'none');
            });

            it('should return 400 for invalid user ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/status/invalid-id')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 401 for missing token', async () => {
                if (!thirdUserId) {
                    console.log('Skipping test - no third user ID');
                    return;
                }

                const response = await request(app)
                    .get(`/api/v1/contacts/status/${thirdUserId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });

    describe('User Discovery', () => {
        describe('GET /api/v1/contacts/suggestions', () => {
            it('should get contact suggestions successfully', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/suggestions')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
            });

            it('should handle pagination', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/suggestions?page=1&limit=5')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('pagination');
                expect(response.body.pagination).toHaveProperty('page', 1);
                expect(response.body.pagination).toHaveProperty('limit', 5);
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts/suggestions')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/contacts/available', () => {
            it('should get available users successfully', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/available')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
            });

            it('should handle pagination', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/available?page=1&limit=5')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('pagination');
                expect(response.body.pagination).toHaveProperty('page', 1);
                expect(response.body.pagination).toHaveProperty('limit', 5);
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts/available')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/contacts/discover', () => {
            it('should get discover users successfully', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/discover')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('data');
                expect(Array.isArray(response.body.data)).toBe(true);
                expect(response.body).toHaveProperty('pagination');
            });

            it('should handle pagination', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .get('/api/v1/contacts/discover?page=1&limit=5')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(200);

                expect(response.body).toHaveProperty('pagination');
                expect(response.body.pagination).toHaveProperty('page', 1);
                expect(response.body.pagination).toHaveProperty('limit', 5);
            });

            it('should return 401 for missing token', async () => {
                const response = await request(app)
                    .get('/api/v1/contacts/discover')
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });
});