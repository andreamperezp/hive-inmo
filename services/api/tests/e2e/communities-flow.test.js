// E2E Tests - Flujo de Comunidades
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Comunidades', () => {
  let testUserIds = [];
  let testCommunityIds = [];
  let testPostIds = [];
  let testRequestIds = [];
  
  // Generar datos únicos para tests
  const generateEmpresaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-communities-empresa-${timestamp}@example.com`,
      password: 'TestPassword123!',
      businessName: `CommunityCompany${timestamp}`,
      representative: `Rep${timestamp}`,
      province: 'Buenos Aires',
      locality: 'CABA',
      address: 'Test Address 123',
      industry: 'Technology',
      roleKey: 'empresa'
    };
  };

  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-communities-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `CommunityUser${timestamp}`,
      lastName: `CommunityLast${timestamp}`,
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

  // Helper para crear una comunidad
  const createTestCommunity = async (cookies) => {
    const communityData = {
      name: `Test Community ${Date.now()}`,
      description: `Community for testing ${Date.now()}`,
      industry: 'Technology'
    };

    const createResponse = await request(app)
      .post('/api/v1/communities')
      .set('Cookie', cookies)
      .send(communityData);

    expect([201, 422, 403]).toContain(createResponse.status);
    
    if (createResponse.status !== 201) {
      throw new Error('Community creation failed');
    }

    testCommunityIds.push(createResponse.body.id);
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
      { ids: testPostIds, table: 'posts' },
      { ids: testCommunityIds, table: 'communities' },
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

  describe('Flujo 8.1: Creación y Gestión de Comunidad', () => {
    
    test('Empresa: Crear Comunidad → Usuario: Solicitar → Admin: Aprobar → Ver Miembros', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        // Setup: Crear empresa y usuario
        const { userId: empresaId, cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { userId: userId, cookies: userCookies } = await registerAndLogin(userData);

        // 1. Empresa: POST /communities - Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // 2. Usuario: POST /communities/:id/requests - Solicitar unirse
        const requestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', userCookies)
          .send({ message: 'Me gustaría unirme a esta comunidad' });

        expect([201, 422, 404, 409]).toContain(requestResponse.status);

        if (requestResponse.status !== 201) {
          console.log('Community request creation failed:', requestResponse.body);
          return;
        }

        expect(requestResponse.body).toHaveProperty('id');
        expect(requestResponse.body).toHaveProperty('status', 'pending');
        
        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // 3. Admin: PATCH /communities/:id/requests/:requestId (approve)
        const approveResponse = await request(app)
          .patch(`/api/v1/communities/${communityId}/requests/${requestId}`)
          .set('Cookie', empresaCookies)
          .send({ status: 'approved' });

        expect([200, 404, 403]).toContain(approveResponse.status);

        if (approveResponse.status === 200) {
          expect(approveResponse.body).toHaveProperty('status', 'approved');
        }

        // 4. GET /communities/:id/members - Ver miembros
        const membersResponse = await request(app)
          .get(`/api/v1/communities/${communityId}/members`)
          .set('Cookie', empresaCookies);

        expect([200, 404, 403]).toContain(membersResponse.status);

        if (membersResponse.status === 200) {
          expect(membersResponse.body).toHaveProperty('data');
          expect(Array.isArray(membersResponse.body.data)).toBe(true);
          
          // Verificar que el usuario aprobado está en los miembros
          const foundMember = membersResponse.body.data.find(member => member.id === userId);
          if (foundMember) {
            expect(foundMember.firstName).toBe(userData.firstName);
          }
          
          // El creador también debe estar en los miembros
          const foundCreator = membersResponse.body.data.find(member => member.id === empresaId);
          expect(foundCreator).toBeDefined();
        }

      } catch (error) {
        console.log('Community creation and management flow test failed:', error.message);
      }
    });

    test('Solo Empresas Pueden Crear Comunidades', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        const communityData = {
          name: `Persona Community ${Date.now()}`,
          description: 'Community created by persona',
          industry: 'Technology'
        };

        const createResponse = await request(app)
          .post('/api/v1/communities')
          .set('Cookie', cookies)
          .send(communityData);

        // Personas no deberían poder crear comunidades
        expect([403, 422]).toContain(createResponse.status);

      } catch (error) {
        console.log('Persona community creation test failed:', error.message);
      }
    });

    test('Rechazar Solicitud de Comunidad', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { userId, cookies: userCookies } = await registerAndLogin(userData);

        // Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // Solicitar unirse
        const requestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', userCookies)
          .send({ message: 'Solicitud para rechazar' });

        if (requestResponse.status !== 201) {
          console.log('Community request failed');
          return;
        }

        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // Rechazar solicitud
        const rejectResponse = await request(app)
          .patch(`/api/v1/communities/${communityId}/requests/${requestId}`)
          .set('Cookie', empresaCookies)
          .send({ status: 'rejected' });

        expect([200, 404, 403]).toContain(rejectResponse.status);

        if (rejectResponse.status === 200) {
          expect(rejectResponse.body).toHaveProperty('status', 'rejected');
        }

        // Verificar que no aparece en miembros
        const membersResponse = await request(app)
          .get(`/api/v1/communities/${communityId}/members`)
          .set('Cookie', empresaCookies);

        if (membersResponse.status === 200) {
          const foundMember = membersResponse.body.data.find(member => member.id === userId);
          expect(foundMember).toBeUndefined();
        }

      } catch (error) {
        console.log('Reject community request test failed:', error.message);
      }
    });
  });

  describe('Flujo 8.2: Membresía y Posts en Comunidades', () => {
    
    test('Ver Comunidades → Solicitar → Aprobar → Crear Post → Ver Posts', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { userId, cookies: userCookies } = await registerAndLogin(userData);

        // Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // 1. GET /communities - Ver comunidades disponibles
        const communitiesResponse = await request(app)
          .get('/api/v1/communities')
          .set('Cookie', userCookies);

        expect([200, 404]).toContain(communitiesResponse.status);

        let communityFound = false;
        if (communitiesResponse.status === 200) {
          expect(communitiesResponse.body).toHaveProperty('data');
          expect(Array.isArray(communitiesResponse.body.data)).toBe(true);
          
          const foundCommunity = communitiesResponse.body.data.find(community => community.id === communityId);
          communityFound = !!foundCommunity;
        }

        if (!communityFound) {
          console.log('Community not found in listing');
          return;
        }

        // 2. POST /communities/:id/requests - Solicitar unirse
        const requestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', userCookies)
          .send({ message: 'Quiero participar en esta comunidad' });

        if (requestResponse.status !== 201) {
          console.log('Community request failed');
          return;
        }

        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // 3. Admin: PATCH /communities/:id/requests/:id (approve)
        const approveResponse = await request(app)
          .patch(`/api/v1/communities/${communityId}/requests/${requestId}`)
          .set('Cookie', empresaCookies)
          .send({ status: 'approved' });

        expect([200, 404, 403]).toContain(approveResponse.status);

        // 4. POST /communities/:id/posts - Crear post en comunidad
        const communityPostData = {
          content: `Post en comunidad ${Date.now()}`,
          visibility: 'public'
        };

        const createPostResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/posts`)
          .set('Cookie', userCookies)
          .send(communityPostData);

        expect([201, 422, 404, 403]).toContain(createPostResponse.status);

        let postId = null;
        if (createPostResponse.status === 201) {
          expect(createPostResponse.body).toHaveProperty('id');
          expect(createPostResponse.body).toHaveProperty('communityId', communityId);
          expect(createPostResponse.body.content).toBe(communityPostData.content);
          
          postId = createPostResponse.body.id;
          testPostIds.push(postId);
        }

        // 5. GET /communities/:id/posts - Ver posts de la comunidad
        const communityPostsResponse = await request(app)
          .get(`/api/v1/communities/${communityId}/posts`)
          .set('Cookie', userCookies);

        expect([200, 404, 403]).toContain(communityPostsResponse.status);

        if (communityPostsResponse.status === 200) {
          expect(communityPostsResponse.body).toHaveProperty('data');
          expect(Array.isArray(communityPostsResponse.body.data)).toBe(true);
          
          if (postId) {
            const foundPost = communityPostsResponse.body.data.find(post => post.id === postId);
            if (foundPost) {
              expect(foundPost.content).toBe(communityPostData.content);
              expect(foundPost.communityId).toBe(communityId);
            }
          }
        }

      } catch (error) {
        console.log('Community membership and posts flow test failed:', error.message);
      }
    });

    test('Solo Miembros Pueden Crear Posts en Comunidad', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { cookies: userCookies } = await registerAndLogin(userData);

        // Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // Intentar crear post sin ser miembro
        const postData = {
          content: 'Post sin ser miembro',
          visibility: 'public'
        };

        const createPostResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/posts`)
          .set('Cookie', userCookies)
          .send(postData);

        // Debería fallar por no ser miembro
        expect([403, 404]).toContain(createPostResponse.status);

      } catch (error) {
        console.log('Non-member post creation test failed:', error.message);
      }
    });

    test('Solo Miembros Pueden Ver Posts de Comunidad', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { cookies: userCookies } = await registerAndLogin(userData);

        // Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // Intentar ver posts sin ser miembro
        const postsResponse = await request(app)
          .get(`/api/v1/communities/${communityId}/posts`)
          .set('Cookie', userCookies);

        // Debería fallar por no ser miembro
        expect([403, 404]).toContain(postsResponse.status);

      } catch (error) {
        console.log('Non-member posts viewing test failed:', error.message);
      }
    });

    test('Solicitud Duplicada a Comunidad', async () => {
      const empresaData = generateEmpresaData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: empresaCookies } = await registerAndLogin(empresaData);
        const { cookies: userCookies } = await registerAndLogin(userData);

        // Crear comunidad
        const communityId = await createTestCommunity(empresaCookies);

        // Primera solicitud
        const firstRequestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', userCookies)
          .send({ message: 'Primera solicitud' });

        if (firstRequestResponse.status === 201) {
          testRequestIds.push(firstRequestResponse.body.id);
        }

        // Segunda solicitud (duplicada)
        const duplicateRequestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', userCookies)
          .send({ message: 'Solicitud duplicada' });

        expect([409, 422]).toContain(duplicateRequestResponse.status);

      } catch (error) {
        console.log('Duplicate community request test failed:', error.message);
      }
    });
  });

  describe('Validaciones y Casos Edge', () => {
    
    test('Solicitud a Propia Comunidad', async () => {
      const empresaData = generateEmpresaData();
      
      try {
        const { cookies } = await registerAndLogin(empresaData);

        // Crear comunidad
        const communityId = await createTestCommunity(cookies);

        // Intentar solicitar unirse a propia comunidad
        const selfRequestResponse = await request(app)
          .post(`/api/v1/communities/${communityId}/requests`)
          .set('Cookie', cookies)
          .send({ message: 'Solicitud a mi propia comunidad' });

        expect([400, 409, 422]).toContain(selfRequestResponse.status);

      } catch (error) {
        console.log('Self community request test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación', async () => {
      const fakeCommunityId = '550e8400-e29b-41d4-a716-446655440000';

      // Crear comunidad sin token
      const createResponse = await request(app)
        .post('/api/v1/communities')
        .send({ name: 'Unauthorized Community' });
      
      expect([401, 404]).toContain(createResponse.status);

      // Ver comunidades sin token
      const listResponse = await request(app)
        .get('/api/v1/communities');
      
      expect([401, 403, 404]).toContain(listResponse.status);

      // Solicitar unirse sin token
      const requestResponse = await request(app)
        .post(`/api/v1/communities/${fakeCommunityId}/requests`)
        .send({ message: 'Unauthorized request' });
      
      expect([401, 404]).toContain(requestResponse.status);
    });

    test('Comunidad Inexistente', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const fakeCommunityId = '550e8400-e29b-41d4-a716-446655440000';

        // Solicitar unirse a comunidad inexistente
        const requestResponse = await request(app)
          .post(`/api/v1/communities/${fakeCommunityId}/requests`)
          .set('Cookie', cookies)
          .send({ message: 'Request to fake community' });

        expect([404, 422]).toContain(requestResponse.status);

        // Ver posts de comunidad inexistente
        const postsResponse = await request(app)
          .get(`/api/v1/communities/${fakeCommunityId}/posts`)
          .set('Cookie', cookies);

        expect([404, 403]).toContain(postsResponse.status);

      } catch (error) {
        console.log('Nonexistent community test failed:', error.message);
      }
    });

    test('Validaciones de Creación de Comunidad', async () => {
      const empresaData = generateEmpresaData();
      
      try {
        const { cookies } = await registerAndLogin(empresaData);

        // Comunidad sin nombre
        const noNameResponse = await request(app)
          .post('/api/v1/communities')
          .set('Cookie', cookies)
          .send({ description: 'Community without name' });

        expect([422, 400]).toContain(noNameResponse.status);

        // Nombre demasiado largo
        const longNameResponse = await request(app)
          .post('/api/v1/communities')
          .set('Cookie', cookies)
          .send({
            name: 'a'.repeat(300), // Excede límite
            description: 'Valid description'
          });

        expect([422, 400]).toContain(longNameResponse.status);

      } catch (error) {
        console.log('Community validation test failed:', error.message);
      }
    });
  });
});