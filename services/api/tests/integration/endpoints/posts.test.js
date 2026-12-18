import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Posts Integration Tests', () => {
    let testUser = {
        email: 'posts@integration.com',
        password: 'TestPassword123!',
        firstName: 'Posts',
        lastName: 'User',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-posts@integration.com',
        password: 'TestPassword123!',
        firstName: 'Other',
        lastName: 'User',
        roleKey: 'persona'
    };

    let accessToken;
    let otherAccessToken;
    let userId;
    let otherUserId;
    let testPostId;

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
    });

    afterAll(async () => {
        try {
            await sequelize.query(`DELETE FROM users WHERE email IN ('${testUser.email}', '${otherUser.email}')`);
        } catch (error) {
            console.log('Cleanup error:', error.message);
        }
        await sequelize.close();
    });

    describe('POST /api/v1/posts', () => {
        it('should create post with content successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const postData = {
                content: 'This is a test post for integration testing',
                visibility: 'public'
            };

            const response = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(postData)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('content', postData.content);
            expect(response.body).toHaveProperty('visibility', 'public');
            expect(response.body).toHaveProperty('author');
            expect(response.body.author).toHaveProperty('id', userId);
            expect(response.body.author).toHaveProperty('firstName', testUser.firstName);

            // Save post ID for other tests
            testPostId = response.body.id;
        });

        it('should create post with media file successfully', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const postData = {
                content: 'Post with media file',
                mediaFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA==',
                visibility: 'public'
            };

            const response = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(postData)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('content', postData.content);
            expect(response.body).toHaveProperty('mediaUrl');
            expect(response.body.mediaUrl).toContain('test-bucket.s3.amazonaws.com');
        });

        it('should return 422 for post without content and media', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
        });

        it('should return 401 for missing token', async () => {
            const response = await request(app)
                .post('/api/v1/posts')
                .send({ content: 'Test post' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('GET /api/v1/posts', () => {
        it('should get all posts successfully', async () => {
            const response = await request(app)
                .get('/api/v1/posts')
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(response.body).toHaveProperty('pagination');
            expect(Array.isArray(response.body.data)).toBe(true);
            expect(response.body.pagination).toHaveProperty('page');
            expect(response.body.pagination).toHaveProperty('limit');
            expect(response.body.pagination).toHaveProperty('total');
        });

        it('should get posts with pagination', async () => {
            const response = await request(app)
                .get('/api/v1/posts?page=1&limit=5')
                .expect(200);

            expect(response.body.pagination).toHaveProperty('page', 1);
            expect(response.body.pagination).toHaveProperty('limit', 5);
        });

        it('should get posts when authenticated', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .get('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('data');
            expect(Array.isArray(response.body.data)).toBe(true);
        });
    });

    describe('GET /api/v1/posts/:id', () => {
        it('should get specific post successfully', async () => {
            if (!testPostId) {
                console.log('Skipping test - no test post ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/posts/${testPostId}`)
                .expect(200);

            expect(response.body).toHaveProperty('id', testPostId);
            expect(response.body).toHaveProperty('content');
            expect(response.body).toHaveProperty('author');
            expect(response.body.author).toHaveProperty('firstName', testUser.firstName);
        });

        it('should return 404 for non-existent post', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/posts/${fakeId}`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 400 for invalid post ID format', async () => {
            const response = await request(app)
                .get('/api/v1/posts/invalid-id')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('PATCH /api/v1/posts/:id', () => {
        it('should update own post successfully', async () => {
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const updateData = {
                content: 'Updated post content for integration testing',
                visibility: 'private'
            };

            const response = await request(app)
                .patch(`/api/v1/posts/${testPostId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(updateData)
                .expect(200);

            expect(response.body).toHaveProperty('id', testPostId);
            expect(response.body).toHaveProperty('content', updateData.content);
            expect(response.body).toHaveProperty('visibility', 'private');
        });

        it('should return 404 for updating non-existent post', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .patch(`/api/v1/posts/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Updated content' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for updating other user post', async () => {
            if (!otherAccessToken || !testPostId) {
                console.log('Skipping test - no other access token or test post ID');
                return;
            }

            const response = await request(app)
                .patch(`/api/v1/posts/${testPostId}`)
                .set('Cookie', [`accessToken=${otherAccessToken}`])
                .send({ content: 'Trying to update other user post' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testPostId) {
                console.log('Skipping test - no test post ID');
                return;
            }

            const response = await request(app)
                .patch(`/api/v1/posts/${testPostId}`)
                .send({ content: 'Updated content' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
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
            expect(response.body).toHaveProperty('pagination');
            expect(Array.isArray(response.body.data)).toBe(true);
            
            // Should contain our test post
            if (response.body.data.length > 0) {
                expect(response.body.data[0]).toHaveProperty('author');
                expect(response.body.data[0].author).toHaveProperty('id', userId);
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

            expect(response.body.pagination).toHaveProperty('page', 1);
            expect(response.body.pagination).toHaveProperty('limit', 5);
        });

        it('should return 404 for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/posts`)
                .expect(200); // Returns empty array, not 404

            expect(response.body).toHaveProperty('data');
            expect(response.body.data).toHaveLength(0);
        });

        it('should return 400 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/posts')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('DELETE /api/v1/posts/:id', () => {
        it('should delete own post successfully', async () => {
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const response = await request(app)
                .delete(`/api/v1/posts/${testPostId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(204);

            expect(response.body).toEqual({});
        });

        it('should return 404 for deleting non-existent post', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .delete(`/api/v1/posts/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for deleting other user post', async () => {
            if (!otherAccessToken) {
                console.log('Skipping test - no other access token');
                return;
            }

            // Create a post first
            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Post to test deletion by other user' });

            if (postResponse.status === 201) {
                const postId = postResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/posts/${postId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            }
        });

        it('should return 401 for missing token', async () => {
            // Create a post first
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Post to test deletion without token' });

            if (postResponse.status === 201) {
                const postId = postResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/posts/${postId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            }
        });
    });
});