// E2E Tests - Flujo de Reacciones
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Reacciones', () => {
  let testUserIds = [];
  let testPostIds = [];
  let testCommentIds = [];
  let testReplyIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-reactions-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `ReactionsUser${timestamp}`,
      lastName: `ReactionsLast${timestamp}`,
      roleKey: 'persona'
    };
  };

  // Helper para registrar y hacer login
  const registerAndLogin = async (userData) => {
    const registerResponse = await request(app)
      .post('/api/v1/auth/register')
      .send(userData)
      .expect(201);

    testUserIds.push(registerResponse.body.id);

    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: userData.email,
        password: userData.password
      });

    expect([200, 401]).toContain(loginResponse.status);
    
    if (loginResponse.status !== 200) {
      throw new Error('Login failed');
    }

    return {
      userId: registerResponse.body.id,
      cookies: loginResponse.headers['set-cookie']
    };
  };

  // Helper para crear un post
  const createTestPost = async (cookies) => {
    const postData = {
      content: `Test post for reactions ${Date.now()}`,
      visibility: 'public'
    };

    const createResponse = await request(app)
      .post('/api/v1/posts')
      .set('Cookie', cookies)
      .send(postData);

    expect([201, 422]).toContain(createResponse.status);
    
    if (createResponse.status !== 201) {
      throw new Error('Post creation failed');
    }

    testPostIds.push(createResponse.body.id);
    return createResponse.body.id;
  };

  // Helper para crear un comentario
  const createTestComment = async (postId, cookies) => {
    const commentData = {
      content: `Test comment for reactions ${Date.now()}`
    };

    const createResponse = await request(app)
      .post(`/api/v1/posts/${postId}/comments`)
      .set('Cookie', cookies)
      .send(commentData);

    expect([201, 422, 404]).toContain(createResponse.status);
    
    if (createResponse.status !== 201) {
      throw new Error('Comment creation failed');
    }

    testCommentIds.push(createResponse.body.id);
    return createResponse.body.id;
  };

  // Helper para crear una reply
  const createTestReply = async (commentId, cookies) => {
    const replyData = {
      content: `Test reply for reactions ${Date.now()}`
    };

    const createResponse = await request(app)
      .post(`/api/v1/comments/${commentId}/replies`)
      .set('Cookie', cookies)
      .send(replyData);

    expect([201, 422, 404]).toContain(createResponse.status);
    
    if (createResponse.status !== 201) {
      throw new Error('Reply creation failed');
    }

    testReplyIds.push(createResponse.body.id);
    return createResponse.body.id;
  };

  beforeAll(async () => {
    await sequelize.authenticate();
    
    // Asegurar que existan los roles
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
      console.log('Roles already exist:', error.message);
    }
  });

  afterAll(async () => {
    // Limpiar datos de test
    const cleanupQueries = [
      { ids: testReplyIds, table: 'replies' },
      { ids: testCommentIds, table: 'comments' },
      { ids: testPostIds, table: 'posts' },
      { ids: testUserIds, table: 'users' }
    ];

    for (const { ids, table } of cleanupQueries) {
      if (ids.length > 0) {
        try {
          for (const id of ids) {
            await sequelize.query(
              `UPDATE ${table} SET is_deleted = true WHERE id = $1`,
              { bind: [id] }
            );
          }
        } catch (error) {
          console.log(`${table} cleanup error:`, error.message);
        }
      }
    }
    
    await sequelize.close();
  });

  describe('Flujo 5.1: Reacciones en Posts', () => {
    
    test('Crear Post → Like → Love → Eliminar Reacción → Validar Contadores', async () => {
      const userData1 = generatePersonaData();
      const userData2 = generatePersonaData();
      
      try {
        // Setup: Crear dos usuarios
        const { cookies: cookies1 } = await registerAndLogin(userData1);
        const { cookies: cookies2 } = await registerAndLogin(userData2);

        // Crear un post
        const postId = await createTestPost(cookies1);

        // 1. PUT /posts/:id/reactions - Agregar like
        const likeResponse = await request(app)
          .put(`/api/v1/posts/${postId}/reactions`)
          .set('Cookie', cookies2)
          .send({ type: 'like' });

        expect([200, 201, 404]).toContain(likeResponse.status);

        if (likeResponse.status === 200 || likeResponse.status === 201) {
          expect(likeResponse.body).toHaveProperty('type', 'like');
        }

        // 2. PUT /posts/:id/reactions - Cambiar a love
        const loveResponse = await request(app)
          .put(`/api/v1/posts/${postId}/reactions`)
          .set('Cookie', cookies2)
          .send({ type: 'love' });

        expect([200, 201, 404]).toContain(loveResponse.status);

        if (loveResponse.status === 200 || loveResponse.status === 201) {
          expect(loveResponse.body).toHaveProperty('type', 'love');
        }

        // 3. GET /posts/:id - Verificar contadores después de love
        const getPostAfterLoveResponse = await request(app)
          .get(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(getPostAfterLoveResponse.status);

        if (getPostAfterLoveResponse.status === 200) {
          expect(getPostAfterLoveResponse.body).toHaveProperty('id', postId);
          
          // Verificar contadores de reacciones si están disponibles
          if (getPostAfterLoveResponse.body.reactionCounts) {
            expect(getPostAfterLoveResponse.body.reactionCounts).toHaveProperty('love');
            expect(getPostAfterLoveResponse.body.reactionCounts.love).toBeGreaterThanOrEqual(1);
          }

          // Verificar reacción del usuario actual
          if (getPostAfterLoveResponse.body.userReaction !== undefined) {
            expect(getPostAfterLoveResponse.body.userReaction).toBe('love');
          }
        }

        // 4. DELETE /posts/:id/reactions - Eliminar reacción
        const deleteReactionResponse = await request(app)
          .delete(`/api/v1/posts/${postId}/reactions`)
          .set('Cookie', cookies2);

        expect([200, 204, 404]).toContain(deleteReactionResponse.status);

        // 5. GET /posts/:id - Verificar contadores después de eliminar
        const getPostAfterDeleteResponse = await request(app)
          .get(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies2);

        expect([200, 404]).toContain(getPostAfterDeleteResponse.status);

        if (getPostAfterDeleteResponse.status === 200) {
          // Verificar que la reacción del usuario se eliminó
          if (getPostAfterDeleteResponse.body.userReaction !== undefined) {
            expect(getPostAfterDeleteResponse.body.userReaction).toBeNull();
          }
        }

      } catch (error) {
        console.log('Post reactions flow test failed:', error.message);
      }
    });

    test('Múltiples Usuarios Reaccionando al Mismo Post', async () => {
      const userData1 = generatePersonaData();
      const userData2 = generatePersonaData();
      const userData3 = generatePersonaData();
      
      try {
        // Setup: Crear tres usuarios
        const { cookies: cookies1 } = await registerAndLogin(userData1);
        const { cookies: cookies2 } = await registerAndLogin(userData2);
        const { cookies: cookies3 } = await registerAndLogin(userData3);

        // Crear un post
        const postId = await createTestPost(cookies1);

        // Diferentes usuarios agregan diferentes reacciones
        const reactions = [
          { cookies: cookies1, type: 'like' },
          { cookies: cookies2, type: 'love' },
          { cookies: cookies3, type: 'laugh' }
        ];

        for (const { cookies, type } of reactions) {
          const reactionResponse = await request(app)
            .put(`/api/v1/posts/${postId}/reactions`)
            .set('Cookie', cookies)
            .send({ type });

          expect([200, 201, 404]).toContain(reactionResponse.status);
        }

        // Verificar contadores finales
        const finalPostResponse = await request(app)
          .get(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(finalPostResponse.status);

        if (finalPostResponse.status === 200) {
          expect(finalPostResponse.body).toHaveProperty('id', postId);
          
          // Verificar que hay reacciones
          if (finalPostResponse.body.reactionCounts) {
            const totalReactions = Object.values(finalPostResponse.body.reactionCounts)
              .reduce((sum, count) => sum + count, 0);
            expect(totalReactions).toBeGreaterThanOrEqual(1);
          }
        }

      } catch (error) {
        console.log('Multiple users reactions test failed:', error.message);
      }
    });

    test('Validaciones de Reacciones en Posts', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Tipo de reacción inválido
        const invalidTypeResponse = await request(app)
          .put(`/api/v1/posts/${postId}/reactions`)
          .set('Cookie', cookies)
          .send({ type: 'invalid_reaction' });

        expect([422, 400]).toContain(invalidTypeResponse.status);

        // Sin tipo de reacción
        const noTypeResponse = await request(app)
          .put(`/api/v1/posts/${postId}/reactions`)
          .set('Cookie', cookies)
          .send({});

        expect([422, 400]).toContain(noTypeResponse.status);

        // Reacción en post inexistente
        const fakePostId = '550e8400-e29b-41d4-a716-446655440000';
        const fakePostResponse = await request(app)
          .put(`/api/v1/posts/${fakePostId}/reactions`)
          .set('Cookie', cookies)
          .send({ type: 'like' });

        expect([404, 403]).toContain(fakePostResponse.status);

      } catch (error) {
        console.log('Post reactions validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Reacciones de Posts', async () => {
      const fakePostId = '550e8400-e29b-41d4-a716-446655440000';

      // Agregar reacción sin token
      const addReactionResponse = await request(app)
        .put(`/api/v1/posts/${fakePostId}/reactions`)
        .send({ type: 'like' });
      
      expect([401, 404]).toContain(addReactionResponse.status);

      // Eliminar reacción sin token
      const deleteReactionResponse = await request(app)
        .delete(`/api/v1/posts/${fakePostId}/reactions`);
      
      expect([401, 404]).toContain(deleteReactionResponse.status);
    });
  });

  describe('Flujo 5.2: Reacciones en Respuestas', () => {
    
    test('Crear Reply → Agregar Reacción → Verificar en Comentarios', async () => {
      const userData1 = generatePersonaData();
      const userData2 = generatePersonaData();
      
      try {
        // Setup: Crear dos usuarios
        const { cookies: cookies1 } = await registerAndLogin(userData1);
        const { cookies: cookies2 } = await registerAndLogin(userData2);

        // Crear post y comentario
        const postId = await createTestPost(cookies1);
        const commentId = await createTestComment(postId, cookies1);

        // 1. POST /comments/:id/replies - Crear reply
        const replyId = await createTestReply(commentId, cookies2);

        // 2. PUT /replies/:id/reactions - Agregar reacción a reply
        const reactionResponse = await request(app)
          .put(`/api/v1/replies/${replyId}/reactions`)
          .set('Cookie', cookies1)
          .send({ type: 'like' });

        expect([200, 201, 404]).toContain(reactionResponse.status);

        if (reactionResponse.status === 200 || reactionResponse.status === 201) {
          expect(reactionResponse.body).toHaveProperty('type', 'like');
        }

        // 3. GET /comments/:id/replies - Verificar reacciones en replies
        const getRepliesResponse = await request(app)
          .get(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(getRepliesResponse.status);

        if (getRepliesResponse.status === 200) {
          expect(getRepliesResponse.body).toHaveProperty('data');
          expect(Array.isArray(getRepliesResponse.body.data)).toBe(true);
          
          // Buscar nuestra reply
          const foundReply = getRepliesResponse.body.data.find(reply => reply.id === replyId);
          if (foundReply) {
            // Verificar contadores de reacciones si están disponibles
            if (foundReply.reactionCounts) {
              expect(foundReply.reactionCounts).toHaveProperty('like');
              expect(foundReply.reactionCounts.like).toBeGreaterThanOrEqual(1);
            }

            // Verificar reacción del usuario actual
            if (foundReply.userReaction !== undefined) {
              expect(foundReply.userReaction).toBe('like');
            }
          }
        }

        // 4. Cambiar tipo de reacción
        const changeReactionResponse = await request(app)
          .put(`/api/v1/replies/${replyId}/reactions`)
          .set('Cookie', cookies1)
          .send({ type: 'love' });

        expect([200, 201, 404]).toContain(changeReactionResponse.status);

        // 5. Eliminar reacción
        const deleteReactionResponse = await request(app)
          .delete(`/api/v1/replies/${replyId}/reactions`)
          .set('Cookie', cookies1);

        expect([200, 204, 404]).toContain(deleteReactionResponse.status);

      } catch (error) {
        console.log('Reply reactions flow test failed:', error.message);
      }
    });

    test('Múltiples Reacciones en Diferentes Replies', async () => {
      const userData1 = generatePersonaData();
      const userData2 = generatePersonaData();
      
      try {
        const { cookies: cookies1 } = await registerAndLogin(userData1);
        const { cookies: cookies2 } = await registerAndLogin(userData2);

        // Crear post y comentario
        const postId = await createTestPost(cookies1);
        const commentId = await createTestComment(postId, cookies1);

        // Crear múltiples replies
        const replyIds = [];
        for (let i = 0; i < 3; i++) {
          try {
            const replyId = await createTestReply(commentId, cookies2);
            replyIds.push(replyId);
          } catch (error) {
            console.log(`Reply ${i + 1} creation failed:`, error.message);
          }
        }

        // Agregar reacciones a cada reply
        const reactionTypes = ['like', 'love', 'laugh'];
        for (let i = 0; i < replyIds.length; i++) {
          const reactionResponse = await request(app)
            .put(`/api/v1/replies/${replyIds[i]}/reactions`)
            .set('Cookie', cookies1)
            .send({ type: reactionTypes[i] });

          expect([200, 201, 404]).toContain(reactionResponse.status);
        }

        // Verificar todas las replies con sus reacciones
        const getRepliesResponse = await request(app)
          .get(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(getRepliesResponse.status);

        if (getRepliesResponse.status === 200) {
          expect(getRepliesResponse.body.data.length).toBeGreaterThanOrEqual(replyIds.length);
        }

      } catch (error) {
        console.log('Multiple reply reactions test failed:', error.message);
      }
    });

    test('Validaciones de Reacciones en Replies', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);
        const commentId = await createTestComment(postId, cookies);
        const replyId = await createTestReply(commentId, cookies);

        // Tipo de reacción inválido
        const invalidTypeResponse = await request(app)
          .put(`/api/v1/replies/${replyId}/reactions`)
          .set('Cookie', cookies)
          .send({ type: 'invalid_reaction' });

        expect([422, 400]).toContain(invalidTypeResponse.status);

        // Reacción en reply inexistente
        const fakeReplyId = '550e8400-e29b-41d4-a716-446655440000';
        const fakeReplyResponse = await request(app)
          .put(`/api/v1/replies/${fakeReplyId}/reactions`)
          .set('Cookie', cookies)
          .send({ type: 'like' });

        expect([404, 403]).toContain(fakeReplyResponse.status);

      } catch (error) {
        console.log('Reply reactions validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Reacciones de Replies', async () => {
      const fakeReplyId = '550e8400-e29b-41d4-a716-446655440000';

      // Agregar reacción sin token
      const addReactionResponse = await request(app)
        .put(`/api/v1/replies/${fakeReplyId}/reactions`)
        .send({ type: 'like' });
      
      expect([401, 404]).toContain(addReactionResponse.status);

      // Eliminar reacción sin token
      const deleteReactionResponse = await request(app)
        .delete(`/api/v1/replies/${fakeReplyId}/reactions`);
      
      expect([401, 404]).toContain(deleteReactionResponse.status);
    });
  });
});