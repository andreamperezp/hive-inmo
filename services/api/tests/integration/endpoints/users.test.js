import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Users Integration Tests', () => {
    let testUser = {
        email: 'users-test@integration.com',
        password: 'TestPassword123!',
        firstName: 'Users',
        lastName: 'Test',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-user@integration.com',
        password: 'TestPassword123!',
        firstName: 'Other',
        lastName: 'User',
        roleKey: 'persona'
    };

    let businessUser = {
        email: 'business-user@integration.com',
        password: 'TestPassword123!',
        businessName: 'Test Business',
        representative: 'Business Rep',
        province: 'Buenos Aires',
        locality: 'CABA',
        address: 'Test Address 123',
        industry: 'Technology',
        roleKey: 'empresa'
    };

    let accessToken;
    let userId;
    let otherUserId;
    let businessUserId;
    let postId;
    let commentId;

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

        const businessUserResponse = await request(app)
            .post('/api/v1/auth/register')
            .send(businessUser);
        
        if (businessUserResponse.status === 201) {
            businessUserId = businessUserResponse.body.id;
        }

        // Login to get token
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

        // Create test content for user activity tests
        if (accessToken) {
            // Create a post
            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Test post for user activity' });
            
            if (postResponse.status === 201) {
                postId = postResponse.body.id;

                // Create a comment
                const commentResponse = await request(app)
                    .post(`/api/v1/posts/${postId}/comments`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ content: 'Test comment for user activity' });
                
                if (commentResponse.status === 201) {
                    commentId = commentResponse.body.id;
                }

                // Add a reaction
                await request(app)
                    .put(`/api/v1/posts/${postId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' });
            }
        }
    });

    afterAll(async () => {
        try {
            await sequelize.query(`DELETE FROM users WHERE email IN ('${testUser.email}', '${otherUser.email}', '${businessUser.email}')`);
        } catch (error) {
            console.log('Cleanup error:', error.message);
        }
        await sequelize.close();
    });

    describe('GET /api/v1/users', () => {
        it('should get users successfully', async () => {
            const response = await request(app)
                .get('/api/v1/users')
                .expect(200);

            expect(response.body).toHaveProperty('users');
            expect(Array.isArray(response.body.users)).toBe(true);
            expect(response.body).toHaveProperty('total');
            expect(response.body).toHaveProperty('page');
            expect(response.body).toHaveProperty('limit');
            
            if (response.body.users.length > 0) {
                expect(response.body.users[0]).toHaveProperty('id');
                expect(response.body.users[0]).toHaveProperty('firstName');
            }
        });

        it('should handle pagination parameters', async () => {
            const response = await request(app)
                .get('/api/v1/users?page=1&limit=5')
                .expect(200);

            expect(response.body).toHaveProperty('page', 1);
            expect(response.body).toHaveProperty('limit', 5);
        });

        it('should handle search parameters', async () => {
            const response = await request(app)
                .get('/api/v1/users?search=test')
                .expect(200);

            expect(response.body).toHaveProperty('users');
            expect(Array.isArray(response.body.users)).toBe(true);
        });

        it('should handle role filter', async () => {
            const response = await request(app)
                .get('/api/v1/users?role=persona')
                .expect(200);

            expect(response.body).toHaveProperty('users');
            expect(Array.isArray(response.body.users)).toBe(true);
        });

        it('should handle industry filter', async () => {
            const response = await request(app)
                .get('/api/v1/users?industry=technology')
                .expect(200);

            expect(response.body).toHaveProperty('users');
            expect(Array.isArray(response.body.users)).toBe(true);
        });
    });

    describe('GET /api/v1/users/get-users-chat', () => {
        it('should get user for chat with valid security key', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/get-users-chat?security=chat-access-2024&id=${userId}`)
                .expect(200);

            expect(response.body).toHaveProperty('message', 'User retrieved successfully');
            expect(response.body).toHaveProperty('user');
            expect(response.body.user).toHaveProperty('id', userId);
            expect(response.body.user).toHaveProperty('name');
            expect(response.body.user).toHaveProperty('role');
        });

        it('should return 400 for missing security parameter', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/get-users-chat?id=${userId}`)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Bad Request');
            expect(response.body).toHaveProperty('message', 'Security parameter is required');
        });

        it('should return 400 for missing user ID', async () => {
            const response = await request(app)
                .get('/api/v1/users/get-users-chat?security=chat-access-2024')
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Bad Request');
            expect(response.body).toHaveProperty('message', 'User ID is required');
        });

        it('should return 400 for invalid security parameter', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/get-users-chat?security=invalid-key&id=${userId}`)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Bad Request');
        });

        it('should return 404 for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/get-users-chat?security=chat-access-2024&id=${fakeId}`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 500 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/get-users-chat?security=chat-access-2024&id=invalid-id')
                .expect(500);

            expect(response.body).toHaveProperty('error', 'Internal Server Error');
        });
    });

    describe('GET /api/v1/users/:id/posts', () => {
        it('should get user posts successfully', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/posts`)
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(Array.isArray(response.body.data)).toBe(true);
            expect(response.body).toHaveProperty('pagination');
            
            if (response.body.data.length > 0) {
                expect(response.body.data[0]).toHaveProperty('id');
                expect(response.body.data[0]).toHaveProperty('content');
                expect(response.body.data[0]).toHaveProperty('userId', userId);
            }
        });

        it('should get user posts with pagination', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/posts?page=1&limit=5`)
                .expect(200);

            expect(response.body).toHaveProperty('pagination');
            expect(response.body.pagination).toHaveProperty('page', 1);
            expect(response.body.pagination).toHaveProperty('limit', 5);
        });

        it('should get user posts when authenticated', async () => {
            if (!userId || !accessToken) {
                console.log('Skipping test - no user ID or access token');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/posts`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(Array.isArray(response.body.data)).toBe(true);
        });

        it('should return empty array for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/posts`)
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(response.body.data).toHaveLength(0);
        });

        it('should return 404 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/posts')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('GET /api/v1/users/:id/comments', () => {
        it('should get user comments successfully', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/comments`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
            expect(response.body).toHaveProperty('count');
            
            if (response.body.rows.length > 0) {
                expect(response.body.rows[0]).toHaveProperty('id');
                expect(response.body.rows[0]).toHaveProperty('content');
                expect(response.body.rows[0]).toHaveProperty('userId', userId);
            }
        });

        it('should get user comments with pagination', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/comments?page=1&limit=5`)
                .expect(200);

            expect(response.body).toHaveProperty('count');
        });

        it('should return empty array for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/comments`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
            expect(response.body.rows).toHaveLength(0);
        });

        it('should return 404 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/comments')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('GET /api/v1/users/:id/reactions', () => {
        it('should get user reactions successfully', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/reactions`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
            expect(response.body).toHaveProperty('count');
            
            if (response.body.rows.length > 0) {
                expect(response.body.rows[0]).toHaveProperty('id');
                expect(response.body.rows[0]).toHaveProperty('type');
                expect(response.body.rows[0]).toHaveProperty('userId', userId);
            }
        });

        it('should get user reactions with pagination', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/reactions?page=1&limit=5`)
                .expect(200);

            expect(response.body).toHaveProperty('count');
        });

        it('should return empty array for user with no reactions', async () => {
            if (!otherUserId) {
                console.log('Skipping test - no other user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${otherUserId}/reactions`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
        });

        it('should return empty array for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/reactions`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
            expect(response.body.rows).toHaveLength(0);
        });

        it('should return 404 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/reactions')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('GET /api/v1/users/:id/profile', () => {
        it('should get public user profile successfully', async () => {
            if (!userId) {
                console.log('Skipping test - no user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${userId}/profile`)
                .expect(200);

            expect(response.body).toHaveProperty('id', userId);
            expect(response.body).toHaveProperty('firstName', testUser.firstName);
            expect(response.body).toHaveProperty('lastName', testUser.lastName);
            expect(response.body).toHaveProperty('roleKey', 'persona');
        });

        it('should get business profile successfully', async () => {
            if (!businessUserId) {
                console.log('Skipping test - no business user ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/users/${businessUserId}/profile`)
                .expect(200);

            expect(response.body).toHaveProperty('id', businessUserId);
            expect(response.body).toHaveProperty('firstName', businessUser.businessName);
            expect(response.body).toHaveProperty('roleKey', 'empresa');
            expect(response.body).toHaveProperty('profile');
            
            if (response.body.profile) {
                expect(response.body.profile).toHaveProperty('representative', businessUser.representative);
                expect(response.body.profile).toHaveProperty('province', businessUser.province);
            }
        });

        it('should return 404 for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/profile`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 422 for invalid UUID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/profile')
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
        });
    });

    describe('User Activity Integration', () => {
        it('should show user activity across posts, comments, and reactions', async () => {
            if (!userId || !postId) {
                console.log('Skipping test - missing required data');
                return;
            }

            // Check user posts
            const postsResponse = await request(app)
                .get(`/api/v1/users/${userId}/posts`)
                .expect(200);

            expect(postsResponse.body.data.length).toBeGreaterThan(0);

            // Check user comments
            const commentsResponse = await request(app)
                .get(`/api/v1/users/${userId}/comments`)
                .expect(200);

            expect(commentsResponse.body.rows.length).toBeGreaterThan(0);

            // Check user reactions
            const reactionsResponse = await request(app)
                .get(`/api/v1/users/${userId}/reactions`)
                .expect(200);

            expect(reactionsResponse.body.rows.length).toBeGreaterThan(0);
        });

        it('should handle user with no activity', async () => {
            if (!otherUserId) {
                console.log('Skipping test - no other user ID');
                return;
            }

            // Check posts (should be empty)
            const postsResponse = await request(app)
                .get(`/api/v1/users/${otherUserId}/posts`)
                .expect(200);

            expect(postsResponse.body.data).toHaveLength(0);

            // Check comments (should be empty)
            const commentsResponse = await request(app)
                .get(`/api/v1/users/${otherUserId}/comments`)
                .expect(200);

            expect(commentsResponse.body.rows).toHaveLength(0);

            // Check reactions (should be empty)
            const reactionsResponse = await request(app)
                .get(`/api/v1/users/${otherUserId}/reactions`)
                .expect(200);

            expect(reactionsResponse.body.rows).toHaveLength(0);
        });
    });
});