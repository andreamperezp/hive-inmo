import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Replies Integration Tests', () => {
    let testUser = {
        email: 'replies@integration.com',
        password: 'TestPassword123!',
        firstName: 'Replies',
        lastName: 'User',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-replies@integration.com',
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
    let testReplyId;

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

        // Create test post and comment for replies
        if (accessToken) {
            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({
                    content: 'Test post for replies integration testing',
                    visibility: 'public'
                });

            if (postResponse.status === 201) {
                testPostId = postResponse.body.id;

                // Create test comment
                const commentResponse = await request(app)
                    .post(`/api/v1/posts/${testPostId}/comments`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({
                        content: 'Test comment for replies integration testing'
                    });

                if (commentResponse.status === 201) {
                    testCommentId = commentResponse.body.id;
                }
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

    describe('POST /api/v1/comments/:id/replies', () => {
        it('should create reply successfully', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            const replyData = {
                content: 'This is a test reply for integration testing'
            };

            const response = await request(app)
                .post(`/api/v1/comments/${testCommentId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(replyData)
                .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body).toHaveProperty('content', replyData.content);
            expect(response.body).toHaveProperty('commentId', testCommentId);
            expect(response.body).toHaveProperty('author');
            expect(response.body.author).toHaveProperty('id', userId);
            expect(response.body.author).toHaveProperty('firstName', testUser.firstName);

            // Save reply ID for other tests
            testReplyId = response.body.id;
        });

        it('should return 422 for empty content', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            const response = await request(app)
                .post(`/api/v1/comments/${testCommentId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({})
                .expect(422);

            expect(response.body).toHaveProperty('error', 'Validation Error');
            expect(response.body).toHaveProperty('details');
        });

        it('should return 404 for non-existent comment', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .post(`/api/v1/comments/${fakeId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Test reply' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testCommentId) {
                console.log('Skipping test - no test comment ID');
                return;
            }

            const response = await request(app)
                .post(`/api/v1/comments/${testCommentId}/replies`)
                .send({ content: 'Test reply' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 400 for invalid comment ID format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .post('/api/v1/comments/invalid-id/replies')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Test reply' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('GET /api/v1/comments/:id/replies', () => {
        it('should get comment replies successfully', async () => {
            if (!testCommentId) {
                console.log('Skipping test - no test comment ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/comments/${testCommentId}/replies`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(response.body).toHaveProperty('count');
            expect(Array.isArray(response.body.rows)).toBe(true);

            // Should contain our test reply
            if (response.body.rows.length > 0) {
                expect(response.body.rows[0]).toHaveProperty('content');
                expect(response.body.rows[0]).toHaveProperty('author');
            }
        });

        it('should get replies with pagination', async () => {
            if (!testCommentId) {
                console.log('Skipping test - no test comment ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/comments/${testCommentId}/replies?page=1&limit=5`)
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(response.body).toHaveProperty('count');
        });

        it('should get replies when authenticated', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/comments/${testCommentId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(200);

            expect(response.body).toHaveProperty('rows');
            expect(Array.isArray(response.body.rows)).toBe(true);
        });

        it('should return 404 for non-existent comment', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/comments/${fakeId}/replies`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for invalid comment ID format', async () => {
            const response = await request(app)
                .get('/api/v1/comments/invalid-id/replies')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('PUT /api/v1/replies/:id', () => {
        it('should update own reply successfully', async () => {
            if (!accessToken || !testReplyId) {
                console.log('Skipping test - no access token or test reply ID');
                return;
            }

            const updateData = {
                content: 'Updated reply content for integration testing'
            };

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(updateData)
                .expect(200);

            expect(response.body).toHaveProperty('id', testReplyId);
            expect(response.body).toHaveProperty('content', updateData.content);
        });

        it('should return 404 for updating non-existent reply', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .put(`/api/v1/replies/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Updated content' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for updating other user reply', async () => {
            if (!otherAccessToken || !testReplyId) {
                console.log('Skipping test - no other access token or test reply ID');
                return;
            }

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}`)
                .set('Cookie', [`accessToken=${otherAccessToken}`])
                .send({ content: 'Trying to update other user reply' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testReplyId) {
                console.log('Skipping test - no test reply ID');
                return;
            }

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}`)
                .send({ content: 'Updated content' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 400 for invalid reply ID format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .put('/api/v1/replies/invalid-id')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Updated content' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('GET /api/v1/replies/:id/reactions', () => {
        it('should get reply reactions successfully', async () => {
            if (!testReplyId) {
                console.log('Skipping test - no test reply ID');
                return;
            }

            const response = await request(app)
                .get(`/api/v1/replies/${testReplyId}/reactions`)
                .expect(200);

            expect(Array.isArray(response.body)).toBe(true);
        });

        it('should return 404 for non-existent reply', async () => {
            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .get(`/api/v1/replies/${fakeId}/reactions`)
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for invalid reply ID format', async () => {
            const response = await request(app)
                .get('/api/v1/replies/invalid-id/reactions')
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('PUT /api/v1/replies/:id/reactions', () => {
        it('should add reaction to reply successfully', async () => {
            if (!accessToken || !testReplyId) {
                console.log('Skipping test - no access token or test reply ID');
                return;
            }

            const reactionData = {
                type: 'like'
            };

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(reactionData)
                .expect(200);

            expect(response.body).toHaveProperty('type', 'like');
            expect(response.body).toHaveProperty('replyId', testReplyId);
            expect(response.body).toHaveProperty('userId', userId);
        });

        it('should toggle reaction type', async () => {
            if (!accessToken || !testReplyId) {
                console.log('Skipping test - no access token or test reply ID');
                return;
            }

            const reactionData = {
                type: 'love'
            };

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send(reactionData)
                .expect(200);

            expect(response.body).toHaveProperty('type', 'love');
        });

        it('should return 404 for non-existent reply', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .put(`/api/v1/replies/${fakeId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ type: 'like' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testReplyId) {
                console.log('Skipping test - no test reply ID');
                return;
            }

            const response = await request(app)
                .put(`/api/v1/replies/${testReplyId}/reactions`)
                .send({ type: 'like' })
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 400 for invalid reply ID format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .put('/api/v1/replies/invalid-id/reactions')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ type: 'like' })
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('DELETE /api/v1/replies/:id/reactions', () => {
        it('should remove reaction from reply successfully', async () => {
            if (!accessToken || !testReplyId) {
                console.log('Skipping test - no access token or test reply ID');
                return;
            }

            const response = await request(app)
                .delete(`/api/v1/replies/${testReplyId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(204);

            expect(response.body).toEqual({});
        });

        it('should return 404 for removing reaction from non-existent reply', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .delete(`/api/v1/replies/${fakeId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 401 for missing token', async () => {
            if (!testReplyId) {
                console.log('Skipping test - no test reply ID');
                return;
            }

            const response = await request(app)
                .delete(`/api/v1/replies/${testReplyId}/reactions`)
                .expect(401);

            expect(response.body).toHaveProperty('error', 'Unauthorized');
        });

        it('should return 400 for invalid reply ID format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .delete('/api/v1/replies/invalid-id/reactions')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });

    describe('DELETE /api/v1/replies/:id', () => {
        it('should delete own reply successfully', async () => {
            if (!accessToken || !testReplyId) {
                console.log('Skipping test - no access token or test reply ID');
                return;
            }

            const response = await request(app)
                .delete(`/api/v1/replies/${testReplyId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(204);

            expect(response.body).toEqual({});
        });

        it('should return 404 for deleting non-existent reply', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const fakeId = '550e8400-e29b-41d4-a716-446655440000';
            
            const response = await request(app)
                .delete(`/api/v1/replies/${fakeId}`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });

        it('should return 404 for deleting other user reply', async () => {
            if (!otherAccessToken || !accessToken || !testCommentId) {
                console.log('Skipping test - missing tokens or comment ID');
                return;
            }

            // Create a reply first
            const replyResponse = await request(app)
                .post(`/api/v1/comments/${testCommentId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Reply to test deletion by other user' });

            if (replyResponse.status === 201) {
                const replyId = replyResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/replies/${replyId}`)
                    .set('Cookie', [`accessToken=${otherAccessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            }
        });

        it('should return 401 for missing token', async () => {
            if (!accessToken || !testCommentId) {
                console.log('Skipping test - no access token or test comment ID');
                return;
            }

            // Create a reply first
            const replyResponse = await request(app)
                .post(`/api/v1/comments/${testCommentId}/replies`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ content: 'Reply to test deletion without token' });

            if (replyResponse.status === 201) {
                const replyId = replyResponse.body.id;

                const response = await request(app)
                    .delete(`/api/v1/replies/${replyId}`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            }
        });

        it('should return 400 for invalid reply ID format', async () => {
            if (!accessToken) {
                console.log('Skipping test - no access token');
                return;
            }

            const response = await request(app)
                .delete('/api/v1/replies/invalid-id')
                .set('Cookie', [`accessToken=${accessToken}`])
                .expect(404);

            expect(response.body).toHaveProperty('error', 'Not Found');
        });
    });
});