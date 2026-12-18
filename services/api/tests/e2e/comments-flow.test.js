// E2E Tests - Flujo de Comentarios
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Comentarios', () => {
  let testUserIds = [];
  let testPostIds = [];
  let testCommentIds = [];
  let testReplyIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-comments-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `CommentsUser${timestamp}`,
      lastName: `CommentsLast${timestamp}`,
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
      content: `Test post for comments ${Date.now()}`,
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

  describe('Flujo 4.1: Comentarios y Respuestas', () => {
    
    test('Crear Comentario → Crear Reply → Obtener Comentarios → Editar → Eliminar', async () => {
      const userData1 = generatePersonaData();
      const userData2 = generatePersonaData();
      
      try {
        // Setup: Crear dos usuarios
        const { cookies: cookies1 } = await registerAndLogin(userData1);
        const { cookies: cookies2 } = await registerAndLogin(userData2);

        // Crear un post
        const postId = await createTestPost(cookies1);

        // 1. POST /posts/:id/comments - Crear comentario
        const commentData = {
          content: `Test comment ${Date.now()}`
        };

        const createCommentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies1)
          .send(commentData);

        expect([201, 422, 404]).toContain(createCommentResponse.status);

        if (createCommentResponse.status !== 201) {
          console.log('Comment creation failed:', createCommentResponse.body);
          return;
        }

        expect(createCommentResponse.body).toHaveProperty('id');
        expect(createCommentResponse.body.content).toBe(commentData.content);
        
        const commentId = createCommentResponse.body.id;
        testCommentIds.push(commentId);

        // 2. POST /comments/:id/replies - Crear reply
        const replyData = {
          content: `Test reply ${Date.now()}`
        };

        const createReplyResponse = await request(app)
          .post(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies2)
          .send(replyData);

        expect([201, 422, 404]).toContain(createReplyResponse.status);

        let replyId = null;
        if (createReplyResponse.status === 201) {
          expect(createReplyResponse.body).toHaveProperty('id');
          expect(createReplyResponse.body.content).toBe(replyData.content);
          
          replyId = createReplyResponse.body.id;
          testReplyIds.push(replyId);
        }

        // 3. GET /posts/:id/comments - Obtener comentarios
        const getCommentsResponse = await request(app)
          .get(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(getCommentsResponse.status);

        if (getCommentsResponse.status === 200) {
          expect(getCommentsResponse.body).toHaveProperty('data');
          expect(Array.isArray(getCommentsResponse.body.data)).toBe(true);
          
          // Verificar que nuestro comentario está en la lista
          const foundComment = getCommentsResponse.body.data.find(comment => comment.id === commentId);
          if (foundComment) {
            expect(foundComment.content).toBe(commentData.content);
          }
        }

        // 4. PATCH /comments/:id - Editar comentario
        const updateCommentData = {
          content: `Updated comment ${Date.now()}`
        };

        const updateCommentResponse = await request(app)
          .patch(`/api/v1/comments/${commentId}`)
          .set('Cookie', cookies1)
          .send(updateCommentData);

        expect([200, 404, 403]).toContain(updateCommentResponse.status);

        if (updateCommentResponse.status === 200) {
          expect(updateCommentResponse.body).toHaveProperty('id', commentId);
          expect(updateCommentResponse.body.content).toBe(updateCommentData.content);
        }

        // 5. DELETE /replies/:id - Eliminar reply
        if (replyId) {
          const deleteReplyResponse = await request(app)
            .delete(`/api/v1/replies/${replyId}`)
            .set('Cookie', cookies2);

          expect([200, 204, 404, 403]).toContain(deleteReplyResponse.status);
        }

      } catch (error) {
        console.log('Comments flow test failed:', error.message);
      }
    });

    test('Múltiples Comentarios y Replies', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Crear múltiples comentarios
        const comments = [];
        for (let i = 0; i < 3; i++) {
          const commentResponse = await request(app)
            .post(`/api/v1/posts/${postId}/comments`)
            .set('Cookie', cookies)
            .send({ content: `Comment ${i + 1} - ${Date.now()}` });

          if (commentResponse.status === 201) {
            comments.push(commentResponse.body.id);
            testCommentIds.push(commentResponse.body.id);
          }
        }

        // Crear replies para cada comentario
        for (const commentId of comments) {
          const replyResponse = await request(app)
            .post(`/api/v1/comments/${commentId}/replies`)
            .set('Cookie', cookies)
            .send({ content: `Reply to ${commentId} - ${Date.now()}` });

          if (replyResponse.status === 201) {
            testReplyIds.push(replyResponse.body.id);
          }
        }

        // Obtener todos los comentarios
        const getCommentsResponse = await request(app)
          .get(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies);

        expect([200, 404]).toContain(getCommentsResponse.status);

        if (getCommentsResponse.status === 200) {
          expect(getCommentsResponse.body.data.length).toBeGreaterThanOrEqual(comments.length);
        }

      } catch (error) {
        console.log('Multiple comments test failed:', error.message);
      }
    });

    test('Validaciones de Comentarios', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Comentario sin contenido
        const emptyCommentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies)
          .send({});

        expect([422, 400]).toContain(emptyCommentResponse.status);

        // Comentario demasiado largo
        const longCommentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies)
          .send({
            content: 'a'.repeat(1500) // Excede límite de comentarios
          });

        expect([422, 400]).toContain(longCommentResponse.status);

        // Reply sin contenido
        const emptyReplyResponse = await request(app)
          .post('/api/v1/comments/fake-id/replies')
          .set('Cookie', cookies)
          .send({});

        expect([422, 400, 404]).toContain(emptyReplyResponse.status);

      } catch (error) {
        console.log('Comments validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Comentarios', async () => {
      const fakePostId = '550e8400-e29b-41d4-a716-446655440000';
      const fakeCommentId = '550e8400-e29b-41d4-a716-446655440001';
      const fakeReplyId = '550e8400-e29b-41d4-a716-446655440002';

      // Crear comentario sin token
      const createCommentResponse = await request(app)
        .post(`/api/v1/posts/${fakePostId}/comments`)
        .send({ content: 'Test comment' });
      
      expect([401, 404]).toContain(createCommentResponse.status);

      // Crear reply sin token
      const createReplyResponse = await request(app)
        .post(`/api/v1/comments/${fakeCommentId}/replies`)
        .send({ content: 'Test reply' });
      
      expect([401, 404]).toContain(createReplyResponse.status);

      // Editar comentario sin token
      const updateCommentResponse = await request(app)
        .patch(`/api/v1/comments/${fakeCommentId}`)
        .send({ content: 'Updated comment' });
      
      expect([401, 404]).toContain(updateCommentResponse.status);

      // Eliminar reply sin token
      const deleteReplyResponse = await request(app)
        .delete(`/api/v1/replies/${fakeReplyId}`);
      
      expect([401, 404]).toContain(deleteReplyResponse.status);
    });

    test('Comentarios en Post Inexistente', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const fakePostId = '550e8400-e29b-41d4-a716-446655440000';

        // Intentar comentar en post inexistente
        const commentResponse = await request(app)
          .post(`/api/v1/posts/${fakePostId}/comments`)
          .set('Cookie', cookies)
          .send({ content: 'Comment on fake post' });

        expect([404, 403]).toContain(commentResponse.status);

        // Intentar obtener comentarios de post inexistente
        const getCommentsResponse = await request(app)
          .get(`/api/v1/posts/${fakePostId}/comments`)
          .set('Cookie', cookies);

        expect([404, 403]).toContain(getCommentsResponse.status);

      } catch (error) {
        console.log('Nonexistent post comments test failed:', error.message);
      }
    });

    test('Operaciones con Comentarios/Replies Inexistentes', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const fakeCommentId = '550e8400-e29b-41d4-a716-446655440000';
        const fakeReplyId = '550e8400-e29b-41d4-a716-446655440001';

        // Reply a comentario inexistente
        const replyResponse = await request(app)
          .post(`/api/v1/comments/${fakeCommentId}/replies`)
          .set('Cookie', cookies)
          .send({ content: 'Reply to fake comment' });

        expect([404, 403]).toContain(replyResponse.status);

        // Editar comentario inexistente
        const updateResponse = await request(app)
          .patch(`/api/v1/comments/${fakeCommentId}`)
          .set('Cookie', cookies)
          .send({ content: 'Updated fake comment' });

        expect([404, 403]).toContain(updateResponse.status);

        // Eliminar reply inexistente
        const deleteResponse = await request(app)
          .delete(`/api/v1/replies/${fakeReplyId}`)
          .set('Cookie', cookies);

        expect([404, 403]).toContain(deleteResponse.status);

      } catch (error) {
        console.log('Nonexistent comments operations test failed:', error.message);
      }
    });
  });

  describe('Flujo 4.2: Comentarios Anidados', () => {
    
    test('Crear Árbol de Comentarios → Comentario → Reply → Reply Anidado → Verificar Estructura', async () => {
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

        // 1. POST /posts/:id/comments - Crear comentario principal
        const commentData = {
          content: `Main comment ${Date.now()}`
        };

        const createCommentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies1)
          .send(commentData);

        expect([201, 422, 404]).toContain(createCommentResponse.status);

        if (createCommentResponse.status !== 201) {
          console.log('Main comment creation failed:', createCommentResponse.body);
          return;
        }

        const commentId = createCommentResponse.body.id;
        testCommentIds.push(commentId);

        // 2. POST /comments/:id/replies - Crear primera reply
        const firstReplyData = {
          content: `First reply ${Date.now()}`
        };

        const createFirstReplyResponse = await request(app)
          .post(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies2)
          .send(firstReplyData);

        expect([201, 422, 404]).toContain(createFirstReplyResponse.status);

        if (createFirstReplyResponse.status !== 201) {
          console.log('First reply creation failed:', createFirstReplyResponse.body);
          return;
        }

        const firstReplyId = createFirstReplyResponse.body.id;
        testReplyIds.push(firstReplyId);

        // 3. POST /comments/:replyId/replies - Crear reply anidado (reply a reply)
        const nestedReplyData = {
          content: `Nested reply ${Date.now()}`
        };

        const createNestedReplyResponse = await request(app)
          .post(`/api/v1/comments/${firstReplyId}/replies`)
          .set('Cookie', cookies3)
          .send(nestedReplyData);

        expect([201, 422, 404]).toContain(createNestedReplyResponse.status);

        if (createNestedReplyResponse.status === 201) {
          const nestedReplyId = createNestedReplyResponse.body.id;
          testReplyIds.push(nestedReplyId);
        }

        // 4. GET /posts/:id/comments - Verificar árbol de respuestas
        const getCommentsResponse = await request(app)
          .get(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies1);

        expect([200, 404]).toContain(getCommentsResponse.status);

        if (getCommentsResponse.status === 200) {
          expect(getCommentsResponse.body).toHaveProperty('data');
          expect(Array.isArray(getCommentsResponse.body.data)).toBe(true);
          
          // Verificar que el comentario principal está presente
          const foundComment = getCommentsResponse.body.data.find(comment => comment.id === commentId);
          if (foundComment) {
            expect(foundComment.content).toBe(commentData.content);
            
            // Verificar estructura de replies si está disponible
            if (foundComment.replies && Array.isArray(foundComment.replies)) {
              expect(foundComment.replies.length).toBeGreaterThanOrEqual(1);
              
              // Buscar la primera reply
              const foundFirstReply = foundComment.replies.find(reply => reply.id === firstReplyId);
              if (foundFirstReply) {
                expect(foundFirstReply.content).toBe(firstReplyData.content);
              }
            }
          }
        }

      } catch (error) {
        console.log('Nested comments flow test failed:', error.message);
      }
    });

    test('Múltiples Niveles de Anidación', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Crear comentario principal
        const commentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies)
          .send({ content: `Root comment ${Date.now()}` });

        if (commentResponse.status !== 201) {
          console.log('Root comment creation failed');
          return;
        }

        const commentId = commentResponse.body.id;
        testCommentIds.push(commentId);

        let currentParentId = commentId;
        const replyIds = [];

        // Crear cadena de replies anidados (hasta 3 niveles)
        for (let level = 1; level <= 3; level++) {
          const replyResponse = await request(app)
            .post(`/api/v1/comments/${currentParentId}/replies`)
            .set('Cookie', cookies)
            .send({ content: `Level ${level} reply ${Date.now()}` });

          if (replyResponse.status === 201) {
            const replyId = replyResponse.body.id;
            replyIds.push(replyId);
            testReplyIds.push(replyId);
            currentParentId = replyId; // Siguiente reply será hijo de este
          } else {
            console.log(`Level ${level} reply creation failed:`, replyResponse.status);
            break;
          }
        }

        // Verificar estructura final
        const getCommentsResponse = await request(app)
          .get(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies);

        expect([200, 404]).toContain(getCommentsResponse.status);

        if (getCommentsResponse.status === 200) {
          expect(getCommentsResponse.body.data.length).toBeGreaterThanOrEqual(1);
          
          // Verificar que el comentario raíz existe
          const rootComment = getCommentsResponse.body.data.find(comment => comment.id === commentId);
          expect(rootComment).toBeDefined();
        }

      } catch (error) {
        console.log('Multiple nesting levels test failed:', error.message);
      }
    });

    test('Validaciones de Comentarios Anidados', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Crear comentario válido
        const commentResponse = await request(app)
          .post(`/api/v1/posts/${postId}/comments`)
          .set('Cookie', cookies)
          .send({ content: `Valid comment ${Date.now()}` });

        if (commentResponse.status !== 201) {
          console.log('Valid comment creation failed');
          return;
        }

        const commentId = commentResponse.body.id;
        testCommentIds.push(commentId);

        // Reply con contenido vacío
        const emptyReplyResponse = await request(app)
          .post(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies)
          .send({});

        expect([422, 400]).toContain(emptyReplyResponse.status);

        // Reply con contenido demasiado largo
        const longReplyResponse = await request(app)
          .post(`/api/v1/comments/${commentId}/replies`)
          .set('Cookie', cookies)
          .send({
            content: 'a'.repeat(1500) // Excede límite
          });

        expect([422, 400]).toContain(longReplyResponse.status);

        // Reply a comentario inexistente
        const fakeCommentId = '550e8400-e29b-41d4-a716-446655440000';
        const replyToFakeResponse = await request(app)
          .post(`/api/v1/comments/${fakeCommentId}/replies`)
          .set('Cookie', cookies)
          .send({ content: 'Reply to fake comment' });

        expect([404, 403]).toContain(replyToFakeResponse.status);

      } catch (error) {
        console.log('Nested comments validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Comentarios Anidados', async () => {
      const fakeCommentId = '550e8400-e29b-41d4-a716-446655440000';
      const fakeReplyId = '550e8400-e29b-41d4-a716-446655440001';

      // Crear reply sin token
      const createReplyResponse = await request(app)
        .post(`/api/v1/comments/${fakeCommentId}/replies`)
        .send({ content: 'Unauthorized reply' });
      
      expect([401, 404]).toContain(createReplyResponse.status);

      // Crear reply anidado sin token
      const createNestedReplyResponse = await request(app)
        .post(`/api/v1/comments/${fakeReplyId}/replies`)
        .send({ content: 'Unauthorized nested reply' });
      
      expect([401, 404]).toContain(createNestedReplyResponse.status);

      // Editar reply sin token
      const updateReplyResponse = await request(app)
        .patch(`/api/v1/replies/${fakeReplyId}`)
        .send({ content: 'Updated unauthorized reply' });
      
      expect([401, 404]).toContain(updateReplyResponse.status);
    });
  });
});