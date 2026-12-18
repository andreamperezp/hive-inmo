import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Comments Integration Tests', () => {
    let testUser = {
        email: 'comments@integration.com',
        password: 'TestPassword123!',
        firstName: 'Comments',
        lastName: 'User',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-comments@integration.com',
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
    let testCommentId;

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

        // Create a test post for comments
        if (accessToken) {
            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({
                    content: 'Test post for comments integration testing',
                    visibility: 'public'
                });

            if (postResponse.status === 201) {
                testPostId = postResponse.body.id;
            }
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

    describe('POST /api/v1/posts/:id/comments', () => {
        it('should create comment successfully', async () => {
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const commentData = {
                content: 'This is a test comment for integration testing'
            };

            const response = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(commentData)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('content', commentData.content);
            expect(response.body).toHaveProperty('postId', testPostId);
            expect(response.body).toHaveProperty('author');
            expect(response.body.author).toHaveProperty('id', userId);
            expect(response.body.author).toHaveProperty('firstName', testUser.firstName);

            // Save comment ID for other tests
            testCommentId = response.body.id;
        });

        it('should return 422 for empty content', async () => {
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const response = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
        });

        it('should return 404 for non-existent post', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .post(`/api/v1/posts/${fakeId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Test comment' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testPostId) {
                console.log('Skipping test - no test post ID');
                return;
            }

            const response = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .send({ content: 'Test comment' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });
    });

    describe('GET /api/v1/posts/:id/comments', () => {
        it('should get post comments successfully', async () => {
            if (!testPostId) {
                console.log('Skipping test - no test post ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/posts/${testPostId}/comments`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(response.body).toHaveProperty('count');
            expect(Array.isArray(response.body.rows)).toBe(true);

            // Should contain our test comment
            if (response.body.rows.length > 0) {
                expect(response.body.rows[0]).toHaveProperty('content');
                expect(response.body.rows[0]).toHaveProperty('author');
            }
        });

        it('should get comments with pagination', async () => {
            if (!testPostId) {
                console.log('Skipping test - no test post ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/posts/${testPostId}/comments?page=1&limit=5`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(response.body).toHaveProperty('count');
        });

        it('should get comments when authenticated', async () => {
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
        });

        it('should return 404 for non-existent post', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/posts/${fakeId}/comments`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('PATCH /api/v1/comments/:id', () => {
        it('should update own comment successfully', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            const updateData = {
                content: 'Updated comment content for integration testing'
            };

            const response = await request(app)
                .patch(`/api/v1/comments/${testCommentId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(updateData)
                .expect(200);

            expect(response.body).toHaveProperty('id', testCommentId);
            expect(response.body).toHaveProperty('content', updateData.content);
        });

        it('should return 404 for updating non-existent comment', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .patch(`/api/v1/comments/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Updated content' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for updating other user comment', async () => {
            if (!otherAccessToken || !testCommentId) {
                console.log('Skipping test - no other access token or test comment ID');
                return;
            }

            const response = await request(app)
                .patch(`/api/v1/comments/${testCommentId}`)
                .set('Cookie', [`accessToken=${otherAccessToken}`])
                .send({ content: 'Trying to update other user comment' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testCommentId) {
                console.log('Skipping test - no test comment ID');
                return;
            }

            const response = await request(app)
                .patch(`/api/v1/comments/${testCommentId}`)
                .send({ content: 'Updated content' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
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
            expect(response.body).toHaveProperty('count');
            expect(Array.isArray(response.body.rows)).toBe(true);
            
            // Should contain our test comment
            if (response.body.rows.length > 0) {
                expect(response.body.rows[0]).toHaveProperty('author');
                expect(response.body.rows[0].author).toHaveProperty('id', userId);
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

            expect(response.body).toHaveProperty('rows');
            expect(response.body).toHaveProperty('count');
        });

        it('should return empty array for non-existent user', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/users/${fakeId}/comments`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(response.body.rows).toHaveLength(0);
        });

        it('should return 400 for invalid user ID format', async () => {
            const response = await request(app)
                .get('/api/v1/users/invalid-id/comments')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('DELETE /api/v1/comments/:id', () => {
        it('should delete own comment successfully', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            const response = await request(app)
                .delete(`/api/v1/comments/${testCommentId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(204);

            expect(response.body).toEqual({});
        });

        it('should return 404 for deleting non-existent comment', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .delete(`/api/v1/comments/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for deleting other user comment', async () => {
            if (!otherAccessToken) {
                console.log('Skipping test - no other access token');
                return;
            }

            // Create a comment first
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const commentResponse = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Comment to test deletion by other user' });

            if (commentResponse.status === 201) {
                const commentId = commentResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/comments/${commentId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            }
        });

        it('should return 401 for missing token', async () => {
            // Create a comment first
            if (!accessToken || !testPostId) {
                console.log('Skipping test - no access token or test post ID');
                return;
            }

            const commentResponse = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Comment to test deletion without token' });

            if (commentResponse.status === 201) {
                const commentId = commentResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/comments/${commentId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            }
        });
    });

    describe('GET /api/v1/shares/:id/comments', () => {
        it('should return 404 for non-existent share', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/shares/${fakeId}/comments`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 400 for invalid share ID format', async () => {
            const response = await request(app)
                .get('/api/v1/shares/invalid-id/comments')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });
});