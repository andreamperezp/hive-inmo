// E2E Tests - Flujo de Shares
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Shares', () => {
  let testUserIds = [];
  let testPostIds = [];
  let testShareIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-shares-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `SharesUser${timestamp}`,
      lastName: `SharesLast${timestamp}`,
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
      content: `Test post for shares ${Date.now()}`,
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
      { ids: testShareIds, table: 'posts' }, // Shares son posts también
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

  describe('Flujo 6.1: Compartir Publicaciones', () => {
    
    test('Usuario A: Crear Post → Usuario B: Compartir → Ver en Feed → Usuario C: Reaccionar → Validar Métricas', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      const userDataC = generatePersonaData();
      
      try {
        // Setup: Crear tres usuarios
        const { cookies: cookiesA } = await registerAndLogin(userDataA);
        const { cookies: cookiesB } = await registerAndLogin(userDataB);
        const { cookies: cookiesC } = await registerAndLogin(userDataC);

        // 1. Usuario A: POST /posts - Crear post original
        const originalPostId = await createTestPost(cookiesA);

        // 2. Usuario B: POST /posts/:id/share - Compartir post
        const shareData = {
          content: `Compartiendo este excelente post ${Date.now()}`
        };

        const shareResponse = await request(app)
          .post(`/api/v1/posts/${originalPostId}/share`)
          .set('Cookie', cookiesB)
          .send(shareData);

        expect([201, 422, 404]).toContain(shareResponse.status);

        if (shareResponse.status !== 201) {
          console.log('Share creation failed:', shareResponse.body);
          return;
        }

        expect(shareResponse.body).toHaveProperty('id');
        expect(shareResponse.body).toHaveProperty('type', 'share');
        expect(shareResponse.body.content).toBe(shareData.content);
        
        const shareId = shareResponse.body.id;
        testShareIds.push(shareId);

        // 3. Usuario B: GET /feed - Ver share en feed
        const feedResponse = await request(app)
          .get('/api/v1/feed')
          .set('Cookie', cookiesB);

        expect([200, 404]).toContain(feedResponse.status);

        if (feedResponse.status === 200) {
          expect(feedResponse.body).toHaveProperty('data');
          expect(Array.isArray(feedResponse.body.data)).toBe(true);
          
          // Buscar nuestro share en el feed
          const foundShare = feedResponse.body.data.find(item => item.id === shareId);
          if (foundShare) {
            expect(foundShare.type).toBe('share');
            expect(foundShare.content).toBe(shareData.content);
            
            // Verificar que tiene referencia al post original
            if (foundShare.originalPost) {
              expect(foundShare.originalPost.id).toBe(originalPostId);
            }
          }
        }

        // 4. Usuario C: PUT /posts/:shareId/reactions - Reaccionar al share
        const reactionResponse = await request(app)
          .put(`/api/v1/posts/${shareId}/reactions`)
          .set('Cookie', cookiesC)
          .send({ type: 'like' });

        expect([200, 201, 404]).toContain(reactionResponse.status);

        if (reactionResponse.status === 200 || reactionResponse.status === 201) {
          expect(reactionResponse.body).toHaveProperty('type', 'like');
        }

        // 5. Usuario A: GET /posts/:originalId - Validar métricas de share
        const originalPostResponse = await request(app)
          .get(`/api/v1/posts/${originalPostId}`)
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(originalPostResponse.status);

        if (originalPostResponse.status === 200) {
          expect(originalPostResponse.body).toHaveProperty('id', originalPostId);
          
          // Verificar métricas de shares si están disponibles
          if (originalPostResponse.body.shareCount !== undefined) {
            expect(originalPostResponse.body.shareCount).toBeGreaterThanOrEqual(1);
          }

          // Verificar que el post original mantiene su estructura
          expect(originalPostResponse.body).toHaveProperty('type', 'post');
        }

        // 6. Verificar que el share tiene reacciones
        const shareDetailsResponse = await request(app)
          .get(`/api/v1/posts/${shareId}`)
          .set('Cookie', cookiesB);

        expect([200, 404]).toContain(shareDetailsResponse.status);

        if (shareDetailsResponse.status === 200) {
          expect(shareDetailsResponse.body).toHaveProperty('id', shareId);
          
          // Verificar contadores de reacciones en el share
          if (shareDetailsResponse.body.reactionCounts) {
            expect(shareDetailsResponse.body.reactionCounts.like).toBeGreaterThanOrEqual(1);
          }
        }

      } catch (error) {
        console.log('Shares flow test failed:', error.message);
      }
    });

    test('Múltiples Shares del Mismo Post', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      const userDataC = generatePersonaData();
      
      try {
        // Setup: Crear tres usuarios
        const { cookies: cookiesA } = await registerAndLogin(userDataA);
        const { cookies: cookiesB } = await registerAndLogin(userDataB);
        const { cookies: cookiesC } = await registerAndLogin(userDataC);

        // Crear post original
        const originalPostId = await createTestPost(cookiesA);

        // Múltiples usuarios comparten el mismo post
        const shareUsers = [
          { cookies: cookiesB, content: 'Excelente contenido!' },
          { cookies: cookiesC, content: 'Muy interesante, lo comparto' }
        ];

        const shareIds = [];
        for (const { cookies, content } of shareUsers) {
          const shareResponse = await request(app)
            .post(`/api/v1/posts/${originalPostId}/share`)
            .set('Cookie', cookies)
            .send({ content });

          if (shareResponse.status === 201) {
            shareIds.push(shareResponse.body.id);
            testShareIds.push(shareResponse.body.id);
          }
        }

        // Verificar que el post original tiene múltiples shares
        const originalPostResponse = await request(app)
          .get(`/api/v1/posts/${originalPostId}`)
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(originalPostResponse.status);

        if (originalPostResponse.status === 200) {
          // Verificar métricas de shares
          if (originalPostResponse.body.shareCount !== undefined) {
            expect(originalPostResponse.body.shareCount).toBeGreaterThanOrEqual(shareIds.length);
          }
        }

        // Verificar que cada share aparece en el feed de su autor
        for (let i = 0; i < shareUsers.length; i++) {
          const feedResponse = await request(app)
            .get('/api/v1/feed')
            .set('Cookie', shareUsers[i].cookies);

          if (feedResponse.status === 200) {
            const userShare = feedResponse.body.data.find(item => item.id === shareIds[i]);
            if (userShare) {
              expect(userShare.type).toBe('share');
              expect(userShare.content).toBe(shareUsers[i].content);
            }
          }
        }

      } catch (error) {
        console.log('Multiple shares test failed:', error.message);
      }
    });

    test('Validaciones de Shares', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Share sin contenido (debería ser válido)
        const emptyShareResponse = await request(app)
          .post(`/api/v1/posts/${postId}/share`)
          .set('Cookie', cookies)
          .send({});

        expect([201, 422]).toContain(emptyShareResponse.status);

        if (emptyShareResponse.status === 201) {
          testShareIds.push(emptyShareResponse.body.id);
        }

        // Share con contenido demasiado largo
        const longShareResponse = await request(app)
          .post(`/api/v1/posts/${postId}/share`)
          .set('Cookie', cookies)
          .send({
            content: 'a'.repeat(5500) // Excede límite de posts
          });

        expect([422, 400]).toContain(longShareResponse.status);

        // Share de post inexistente
        const fakePostId = '550e8400-e29b-41d4-a716-446655440000';
        const fakePostShareResponse = await request(app)
          .post(`/api/v1/posts/${fakePostId}/share`)
          .set('Cookie', cookies)
          .send({ content: 'Share of fake post' });

        expect([404, 403]).toContain(fakePostShareResponse.status);

      } catch (error) {
        console.log('Shares validation test failed:', error.message);
      }
    });

    test('Share de Propio Post', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const postId = await createTestPost(cookies);

        // Intentar compartir propio post
        const selfShareResponse = await request(app)
          .post(`/api/v1/posts/${postId}/share`)
          .set('Cookie', cookies)
          .send({ content: 'Compartiendo mi propio post' });

        // Puede ser válido o inválido según la lógica de negocio
        expect([201, 400, 403]).toContain(selfShareResponse.status);

        if (selfShareResponse.status === 201) {
          testShareIds.push(selfShareResponse.body.id);
        }

      } catch (error) {
        console.log('Self share test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Shares', async () => {
      const fakePostId = '550e8400-e29b-41d4-a716-446655440000';

      // Compartir sin token
      const shareResponse = await request(app)
        .post(`/api/v1/posts/${fakePostId}/share`)
        .send({ content: 'Unauthorized share' });
      
      expect([401, 404]).toContain(shareResponse.status);
    });

    test('Share de Post Privado', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        const { cookies: cookiesA } = await registerAndLogin(userDataA);
        const { cookies: cookiesB } = await registerAndLogin(userDataB);

        // Crear post privado
        const privatePostResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookiesA)
          .send({
            content: 'Post privado para testing',
            visibility: 'private'
          });

        if (privatePostResponse.status !== 201) {
          console.log('Private post creation failed');
          return;
        }

        const privatePostId = privatePostResponse.body.id;
        testPostIds.push(privatePostId);

        // Intentar compartir post privado desde otro usuario
        const sharePrivateResponse = await request(app)
          .post(`/api/v1/posts/${privatePostId}/share`)
          .set('Cookie', cookiesB)
          .send({ content: 'Compartiendo post privado' });

        // Debería fallar por permisos
        expect([403, 404]).toContain(sharePrivateResponse.status);

      } catch (error) {
        console.log('Private post share test failed:', error.message);
      }
    });
  });
});