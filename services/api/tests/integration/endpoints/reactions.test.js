import request from 'supertest';
import app from '../../../src/app/index.js';
import { sequelize } from '../../../src/database/connection.js';

describe('Reactions Integration Tests', () => {
    let testUser = {
        email: 'reactions@integration.com',
        password: 'TestPassword123!',
        firstName: 'Reactions',
        lastName: 'User',
        roleKey: 'persona'
    };

    let otherUser = {
        email: 'other-reactions@integration.com',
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

        // Create test post
        if (accessToken) {
            const postResponse = await request(app)
                .post('/api/v1/posts')
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({
                    content: 'Test post for reactions',
                    visibility: 'public'
                });
            
            if (postResponse.status === 201) {
                testPostId = postResponse.body.id;
            }
        }

        // Create test comment
        if (accessToken && testPostId) {
            const commentResponse = await request(app)
                .post(`/api/v1/posts/${testPostId}/comments`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({
                    content: 'Test comment for reactions'
                });
            
            if (commentResponse.status === 201) {
                testCommentId = commentResponse.body.id;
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

    describe('POST Reactions', () => {
        describe('PUT /api/v1/posts/:id/reactions', () => {
            it('should add reaction to post successfully', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(200);

                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('type', 'like');
                expect(response.body).toHaveProperty('userId', userId);
                expect(response.body).toHaveProperty('postId', testPostId);
            });

            it('should change reaction type when reacting again', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'love' })
                    .expect(200);

                expect(response.body).toHaveProperty('type', 'love');
                expect(response.body).toHaveProperty('userId', userId);
                expect(response.body).toHaveProperty('postId', testPostId);
            });

            it('should remove reaction when same type is sent again', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                // First add a reaction
                await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'laugh' });

                // Then send same reaction to remove it
                const response = await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'laugh' })
                    .expect(200);

                // The API returns the reaction object with isDeleted: true when removing
                expect(response.body).toHaveProperty('isDeleted', true);
                expect(response.body).toHaveProperty('type', 'laugh');
            });

            it('should return 404 for non-existent post', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .put(`/api/v1/posts/${fakeId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 404 for invalid post ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .put('/api/v1/posts/invalid-id/reactions')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 422 for invalid reaction type', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'invalid_type' })
                    .expect(422);

                expect(response.body).toHaveProperty('error', 'Validation Error');
            });

            it('should return 401 for missing token', async () => {
                if (!testPostId) {
                    console.log('Skipping test - no test post ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .send({ type: 'like' })
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/posts/:id/reactions', () => {
            it('should get post reactions successfully', async () => {
                if (!testPostId) {
                    console.log('Skipping test - no test post ID');
                    return;
                }

                const response = await request(app)
                    .get(`/api/v1/posts/${testPostId}/reactions`)
                    .expect(200);

                expect(Array.isArray(response.body)).toBe(true);
                
                if (response.body.length > 0) {
                    expect(response.body[0]).toHaveProperty('id');
                    expect(response.body[0]).toHaveProperty('type');
                    expect(response.body[0]).toHaveProperty('user');
                    expect(response.body[0].user).toHaveProperty('id');
                    expect(response.body[0].user).toHaveProperty('firstName');
                }
            });

            it('should return empty array for post with no reactions', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                // Create a new post without reactions
                const postResponse = await request(app)
                    .post('/api/v1/posts')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({
                        content: 'Post without reactions',
                        visibility: 'public'
                    });

                if (postResponse.status === 201) {
                    const postId = postResponse.body.id;

                    const response = await request(app)
                        .get(`/api/v1/posts/${postId}/reactions`)
                        .expect(200);

                    expect(Array.isArray(response.body)).toBe(true);
                    expect(response.body).toHaveLength(0);
                }
            });

            it('should return empty array for non-existent post', async () => {
                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .get(`/api/v1/posts/${fakeId}/reactions`)
                    .expect(200);

                // The API returns empty array for non-existent posts instead of 404
                expect(Array.isArray(response.body)).toBe(true);
                expect(response.body).toHaveLength(0);
            });

            it('should return 404 for invalid post ID format', async () => {
                const response = await request(app)
                    .get('/api/v1/posts/invalid-id/reactions')
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });
        });

        describe('DELETE /api/v1/posts/:id/reactions', () => {
            it('should remove post reaction successfully', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                // First add a reaction
                await request(app)
                    .put(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' });

                // Then remove it
                const response = await request(app)
                    .delete(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(204);

                expect(response.body).toEqual({});
            });

            it('should return 404 when no reaction exists to remove', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                const response = await request(app)
                    .delete(`/api/v1/posts/${testPostId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 404 for non-existent post', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/posts/${fakeId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 401 for missing token', async () => {
                if (!testPostId) {
                    console.log('Skipping test - no test post ID');
                    return;
                }

                const response = await request(app)
                    .delete(`/api/v1/posts/${testPostId}/reactions`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });

    describe('Comment Reactions', () => {
        describe('PUT /api/v1/comments/:id/reactions', () => {
            it('should add reaction to comment successfully', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(200);

                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('type', 'like');
                expect(response.body).toHaveProperty('userId', userId);
                expect(response.body).toHaveProperty('commentId', testCommentId);
            });

            it('should change comment reaction type when reacting again', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'love' })
                    .expect(200);

                expect(response.body).toHaveProperty('type', 'love');
                expect(response.body).toHaveProperty('userId', userId);
                expect(response.body).toHaveProperty('commentId', testCommentId);
            });

            it('should remove comment reaction when same type is sent again', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                // First add a reaction
                await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'laugh' });

                // Then send same reaction to remove it
                const response = await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'laugh' })
                    .expect(200);

                // The API returns the reaction object with isDeleted: true when removing
                expect(response.body).toHaveProperty('isDeleted', true);
                expect(response.body).toHaveProperty('type', 'laugh');
            });

            it('should return 404 for non-existent comment', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .put(`/api/v1/comments/${fakeId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 400 for invalid comment ID format', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const response = await request(app)
                    .put('/api/v1/comments/invalid-id/reactions')
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' })
                    .expect(400);

                expect(response.body).toHaveProperty('error', 'Bad Request');
            });

            it('should return 422 for invalid reaction type', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'invalid_type' })
                    .expect(422);

                expect(response.body).toHaveProperty('error', 'Validation Error');
            });

            it('should return 401 for missing token', async () => {
                if (!testCommentId) {
                    console.log('Skipping test - no test comment ID');
                    return;
                }

                const response = await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .send({ type: 'like' })
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });

        describe('GET /api/v1/comments/:id/reactions', () => {
            it('should get comment reactions successfully', async () => {
                if (!testCommentId) {
                    console.log('Skipping test - no test comment ID');
                    return;
                }

                const response = await request(app)
                    .get(`/api/v1/comments/${testCommentId}/reactions`)
                    .expect(200);

                expect(Array.isArray(response.body)).toBe(true);
                
                if (response.body.length > 0) {
                    expect(response.body[0]).toHaveProperty('id');
                    expect(response.body[0]).toHaveProperty('type');
                    expect(response.body[0]).toHaveProperty('user');
                    expect(response.body[0].user).toHaveProperty('id');
                    expect(response.body[0].user).toHaveProperty('firstName');
                }
            });

            it('should return empty array for comment with no reactions', async () => {
                if (!accessToken || !testPostId) {
                    console.log('Skipping test - no access token or test post ID');
                    return;
                }

                // Create a new comment without reactions
                const commentResponse = await request(app)
                    .post(`/api/v1/posts/${testPostId}/comments`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({
                        content: 'Comment without reactions'
                    });

                if (commentResponse.status === 201) {
                    const commentId = commentResponse.body.id;

                    const response = await request(app)
                        .get(`/api/v1/comments/${commentId}/reactions`)
                        .expect(200);

                    expect(Array.isArray(response.body)).toBe(true);
                    expect(response.body).toHaveLength(0);
                }
            });

            it('should return empty array for non-existent comment', async () => {
                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .get(`/api/v1/comments/${fakeId}/reactions`)
                    .expect(200);

                // The API returns empty array for non-existent comments instead of 404
                expect(Array.isArray(response.body)).toBe(true);
                expect(response.body).toHaveLength(0);
            });

            it('should return 404 for invalid comment ID format', async () => {
                const response = await request(app)
                    .get('/api/v1/comments/invalid-id/reactions')
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });
        });

        describe('DELETE /api/v1/comments/:id/reactions', () => {
            it('should remove comment reaction successfully', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                // First add a reaction
                await request(app)
                    .put(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .send({ type: 'like' });

                // Then remove it
                const response = await request(app)
                    .delete(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(204);

                expect(response.body).toEqual({});
            });

            it('should return 404 when no comment reaction exists to remove', async () => {
                if (!accessToken || !testCommentId) {
                    console.log('Skipping test - no access token or test comment ID');
                    return;
                }

                const response = await request(app)
                    .delete(`/api/v1/comments/${testCommentId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 404 for non-existent comment', async () => {
                if (!accessToken) {
                    console.log('Skipping test - no access token');
                    return;
                }

                const fakeId = '550e8400-e29b-41d4-a716-446655440000';
                
                const response = await request(app)
                    .delete(`/api/v1/comments/${fakeId}/reactions`)
                    .set('Cookie', [`accessToken=${accessToken}`])
                    .expect(404);

                expect(response.body).toHaveProperty('error', 'Not Found');
            });

            it('should return 401 for missing token', async () => {
                if (!testCommentId) {
                    console.log('Skipping test - no test comment ID');
                    return;
                }

                const response = await request(app)
                    .delete(`/api/v1/comments/${testCommentId}/reactions`)
                    .expect(401);

                expect(response.body).toHaveProperty('error', 'Unauthorized');
            });
        });
    });

    describe('Multiple Users Reactions', () => {
        it('should allow different users to react to same post', async () => {
            if (!accessToken || !otherAccessToken || !testPostId) {
                console.log('Skipping test - missing tokens or test post ID');
                return;
            }

            // First user reacts
            const firstReaction = await request(app)
                .put(`/api/v1/posts/${testPostId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ type: 'like' })
                .expect(200);

            expect(firstReaction.body).toHaveProperty('userId', userId);

            // Second user reacts
            const secondReaction = await request(app)
                .put(`/api/v1/posts/${testPostId}/reactions`)
                .set('Cookie', [`accessToken=${otherAccessToken}`])
                .send({ type: 'love' })
                .expect(200);

            expect(secondReaction.body).toHaveProperty('userId', otherUserId);

            // Get all reactions
            const reactions = await request(app)
                .get(`/api/v1/posts/${testPostId}/reactions`)
                .expect(200);

            expect(reactions.body.length).toBeGreaterThanOrEqual(2);
            
            const userIds = reactions.body.map(r => r.user.id);
            expect(userIds).toContain(userId);
            expect(userIds).toContain(otherUserId);
        });

        it('should allow different users to react to same comment', async () => {
            if (!accessToken || !otherAccessToken || !testCommentId) {
                console.log('Skipping test - missing tokens or test comment ID');
                return;
            }

            // First user reacts
            const firstReaction = await request(app)
                .put(`/api/v1/comments/${testCommentId}/reactions`)
                .set('Cookie', [`accessToken=${accessToken}`])
                .send({ type: 'like' })
                .expect(200);

            expect(firstReaction.body).toHaveProperty('userId', userId);

            // Second user reacts
            const secondReaction = await request(app)
                .put(`/api/v1/comments/${testCommentId}/reactions`)
                .set('Cookie', [`accessToken=${otherAccessToken}`])
                .send({ type: 'love' })
                .expect(200);

            expect(secondReaction.body).toHaveProperty('userId', otherUserId);

            // Get all reactions
            const reactions = await request(app)
                .get(`/api/v1/comments/${testCommentId}/reactions`)
                .expect(200);

            expect(reactions.body.length).toBeGreaterThanOrEqual(2);
            
            const userIds = reactions.body.map(r => r.user.id);
            expect(userIds).toContain(userId);
            expect(userIds).toContain(otherUserId);
        });
    });
});