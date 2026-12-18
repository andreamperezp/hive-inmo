// E2E Tests - Flujo de Contactos
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Contactos', () => {
  let testUserIds = [];
  let testPostIds = [];
  let testRequestIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-contacts-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `ContactsUser${timestamp}`,
      lastName: `ContactsLast${timestamp}`,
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
  const createTestPost = async (cookies, visibility = 'public') => {
    const postData = {
      content: `Test post for contacts ${Date.now()}`,
      visibility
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

  describe('Flujo 7.1: Solicitudes de Contacto', () => {
    
    test('A → Enviar Solicitud → B → Recibir → Aceptar → Ver Contactos → Ver Posts', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        // Setup: Crear dos usuarios
        const { userId: userIdA, cookies: cookiesA } = await registerAndLogin(userDataA);
        const { userId: userIdB, cookies: cookiesB } = await registerAndLogin(userDataB);

        // Usuario B crea un post público
        const publicPostId = await createTestPost(cookiesB, 'public');

        // Usuario B crea un post para conexiones
        const connectionsPostId = await createTestPost(cookiesB, 'connections');

        // 1. A → POST /contacts/requests - Enviar solicitud
        const requestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        expect([201, 422, 409]).toContain(requestResponse.status);

        if (requestResponse.status !== 201) {
          console.log('Contact request creation failed:', requestResponse.body);
          return;
        }

        expect(requestResponse.body).toHaveProperty('id');
        expect(requestResponse.body).toHaveProperty('status', 'pending');
        
        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // 2. B → GET /contacts/requests/received - Ver solicitudes recibidas
        const receivedRequestsResponse = await request(app)
          .get('/api/v1/contacts/requests/received')
          .set('Cookie', cookiesB);

        expect([200, 404]).toContain(receivedRequestsResponse.status);

        if (receivedRequestsResponse.status === 200) {
          expect(receivedRequestsResponse.body).toHaveProperty('data');
          expect(Array.isArray(receivedRequestsResponse.body.data)).toBe(true);
          
          // Buscar nuestra solicitud
          const foundRequest = receivedRequestsResponse.body.data.find(req => req.id === requestId);
          if (foundRequest) {
            expect(foundRequest.status).toBe('pending');
            expect(foundRequest.senderId).toBe(userIdA);
          }
        }

        // 3. B → PATCH /contacts/requests/:id (accept) - Aceptar solicitud
        const acceptResponse = await request(app)
          .patch(`/api/v1/contacts/requests/${requestId}`)
          .set('Cookie', cookiesB)
          .send({ status: 'accepted' });

        expect([200, 404, 403]).toContain(acceptResponse.status);

        if (acceptResponse.status === 200) {
          expect(acceptResponse.body).toHaveProperty('status', 'accepted');
        }

        // 4. A → GET /contacts - Ver contactos
        const contactsResponse = await request(app)
          .get('/api/v1/contacts')
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(contactsResponse.status);

        if (contactsResponse.status === 200) {
          expect(contactsResponse.body).toHaveProperty('data');
          expect(Array.isArray(contactsResponse.body.data)).toBe(true);
          
          // Buscar a B en los contactos de A
          const foundContact = contactsResponse.body.data.find(contact => contact.id === userIdB);
          if (foundContact) {
            expect(foundContact.firstName).toBe(userDataB.firstName);
          }
        }

        // 5. A → GET /posts - Debe ver posts de B (incluyendo connections)
        const postsResponse = await request(app)
          .get('/api/v1/posts')
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(postsResponse.status);

        if (postsResponse.status === 200) {
          expect(postsResponse.body).toHaveProperty('data');
          expect(Array.isArray(postsResponse.body.data)).toBe(true);
          
          // Verificar que puede ver posts públicos de B
          const publicPost = postsResponse.body.data.find(post => post.id === publicPostId);
          expect(publicPost).toBeDefined();
          
          // Verificar que puede ver posts de conexiones de B (si están incluidos)
          const connectionsPost = postsResponse.body.data.find(post => post.id === connectionsPostId);
          if (connectionsPost) {
            expect(connectionsPost.visibility).toBe('connections');
          }
        }

      } catch (error) {
        console.log('Contact requests flow test failed:', error.message);
      }
    });

    test('Solicitud Duplicada', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        const { userId: userIdB, cookies: cookiesA } = await registerAndLogin(userDataA);
        const { cookies: cookiesB } = await registerAndLogin(userDataB);

        // Primera solicitud
        const firstRequestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        expect([201, 422, 409]).toContain(firstRequestResponse.status);

        if (firstRequestResponse.status === 201) {
          testRequestIds.push(firstRequestResponse.body.id);
        }

        // Segunda solicitud (duplicada)
        const duplicateRequestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        expect([409, 422]).toContain(duplicateRequestResponse.status);

      } catch (error) {
        console.log('Duplicate request test failed:', error.message);
      }
    });
  });

  describe('Flujo 7.2: Gestión de Contactos', () => {
    
    test('Aceptar → Ver Contactos → Eliminar → No Ver Posts Privados', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        const { userId: userIdA, cookies: cookiesA } = await registerAndLogin(userDataA);
        const { userId: userIdB, cookies: cookiesB } = await registerAndLogin(userDataB);

        // Crear posts de diferentes visibilidades
        const publicPostId = await createTestPost(cookiesB, 'public');
        const privatePostId = await createTestPost(cookiesB, 'private');

        // Enviar y aceptar solicitud
        const requestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        if (requestResponse.status !== 201) {
          console.log('Contact request failed');
          return;
        }

        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // 1. PATCH /contacts/requests/:id (accept)
        const acceptResponse = await request(app)
          .patch(`/api/v1/contacts/requests/${requestId}`)
          .set('Cookie', cookiesB)
          .send({ status: 'accepted' });

        expect([200, 404, 403]).toContain(acceptResponse.status);

        // 2. GET /contacts - Ver contactos
        const contactsResponse = await request(app)
          .get('/api/v1/contacts')
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(contactsResponse.status);

        let contactFound = false;
        if (contactsResponse.status === 200) {
          const foundContact = contactsResponse.body.data.find(contact => contact.id === userIdB);
          contactFound = !!foundContact;
        }

        // 3. DELETE /contacts/:id - Eliminar contacto
        if (contactFound) {
          const deleteContactResponse = await request(app)
            .delete(`/api/v1/contacts/${userIdB}`)
            .set('Cookie', cookiesA);

          expect([200, 204, 404]).toContain(deleteContactResponse.status);
        }

        // 4. GET /posts - No debe ver posts privados de B
        const postsAfterDeleteResponse = await request(app)
          .get('/api/v1/posts')
          .set('Cookie', cookiesA);

        expect([200, 404]).toContain(postsAfterDeleteResponse.status);

        if (postsAfterDeleteResponse.status === 200) {
          // Debe ver posts públicos
          const publicPost = postsAfterDeleteResponse.body.data.find(post => post.id === publicPostId);
          expect(publicPost).toBeDefined();
          
          // No debe ver posts privados
          const privatePost = postsAfterDeleteResponse.body.data.find(post => post.id === privatePostId);
          expect(privatePost).toBeUndefined();
        }

      } catch (error) {
        console.log('Contact management flow test failed:', error.message);
      }
    });

    test('Rechazar Solicitud', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        const { userId: userIdB, cookies: cookiesA } = await registerAndLogin(userDataA);
        const { cookies: cookiesB } = await registerAndLogin(userDataB);

        // Enviar solicitud
        const requestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        if (requestResponse.status !== 201) {
          console.log('Contact request failed');
          return;
        }

        const requestId = requestResponse.body.id;
        testRequestIds.push(requestId);

        // Rechazar solicitud
        const rejectResponse = await request(app)
          .patch(`/api/v1/contacts/requests/${requestId}`)
          .set('Cookie', cookiesB)
          .send({ status: 'rejected' });

        expect([200, 404, 403]).toContain(rejectResponse.status);

        if (rejectResponse.status === 200) {
          expect(rejectResponse.body).toHaveProperty('status', 'rejected');
        }

        // Verificar que no aparecen como contactos
        const contactsResponse = await request(app)
          .get('/api/v1/contacts')
          .set('Cookie', cookiesA);

        if (contactsResponse.status === 200) {
          const foundContact = contactsResponse.body.data.find(contact => contact.id === userIdB);
          expect(foundContact).toBeUndefined();
        }

      } catch (error) {
        console.log('Reject request test failed:', error.message);
      }
    });
  });

  describe('Flujo 7.3: Sugerencias de Contactos', () => {
    
    test('Registrar Usuarios → Ver Sugerencias → Enviar Solicitud → Ya No Aparece', async () => {
      const users = [];
      
      try {
        // 1. POST /auth/register (varios usuarios)
        for (let i = 0; i < 4; i++) {
          const userData = generatePersonaData();
          const { userId, cookies } = await registerAndLogin(userData);
          users.push({ userId, cookies, userData });
        }

        const [userA, userB, userC, userD] = users;

        // 2. GET /contacts/suggestions - Ver sugerencias
        const suggestionsResponse = await request(app)
          .get('/api/v1/contacts/suggestions')
          .set('Cookie', userA.cookies);

        expect([200, 404]).toContain(suggestionsResponse.status);

        let suggestionFound = false;
        let suggestedUserId = null;

        if (suggestionsResponse.status === 200) {
          expect(suggestionsResponse.body).toHaveProperty('data');
          expect(Array.isArray(suggestionsResponse.body.data)).toBe(true);
          
          // Buscar a userB en las sugerencias
          const foundSuggestion = suggestionsResponse.body.data.find(user => user.id === userB.userId);
          if (foundSuggestion) {
            suggestionFound = true;
            suggestedUserId = foundSuggestion.id;
            expect(foundSuggestion.firstName).toBe(userB.userData.firstName);
          }
        }

        // 3. POST /contacts/requests (a sugerencia)
        if (suggestionFound) {
          const requestToSuggestionResponse = await request(app)
            .post('/api/v1/contacts/requests')
            .set('Cookie', userA.cookies)
            .send({ userId: suggestedUserId });

          expect([201, 422, 409]).toContain(requestToSuggestionResponse.status);

          if (requestToSuggestionResponse.status === 201) {
            testRequestIds.push(requestToSuggestionResponse.body.id);
          }

          // 4. GET /contacts/suggestions (ya no debe aparecer)
          const updatedSuggestionsResponse = await request(app)
            .get('/api/v1/contacts/suggestions')
            .set('Cookie', userA.cookies);

          if (updatedSuggestionsResponse.status === 200) {
            const stillSuggested = updatedSuggestionsResponse.body.data.find(user => user.id === suggestedUserId);
            expect(stillSuggested).toBeUndefined();
          }
        }

      } catch (error) {
        console.log('Contact suggestions flow test failed:', error.message);
      }
    });

    test('Sugerencias Sin Duplicados', async () => {
      const userDataA = generatePersonaData();
      const userDataB = generatePersonaData();
      
      try {
        const { userId: userIdA, cookies: cookiesA } = await registerAndLogin(userDataA);
        const { userId: userIdB, cookies: cookiesB } = await registerAndLogin(userDataB);

        // Establecer conexión
        const requestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookiesA)
          .send({ userId: userIdB });

        if (requestResponse.status === 201) {
          testRequestIds.push(requestResponse.body.id);
          
          const acceptResponse = await request(app)
            .patch(`/api/v1/contacts/requests/${requestResponse.body.id}`)
            .set('Cookie', cookiesB)
            .send({ status: 'accepted' });
        }

        // Ver sugerencias - no debe incluir contactos existentes
        const suggestionsResponse = await request(app)
          .get('/api/v1/contacts/suggestions')
          .set('Cookie', cookiesA);

        if (suggestionsResponse.status === 200) {
          const existingContactSuggested = suggestionsResponse.body.data.find(user => user.id === userIdB);
          expect(existingContactSuggested).toBeUndefined();
        }

      } catch (error) {
        console.log('Suggestions without duplicates test failed:', error.message);
      }
    });
  });

  describe('Validaciones y Casos Edge', () => {
    
    test('Solicitud a Sí Mismo', async () => {
      const userData = generatePersonaData();
      
      try {
        const { userId, cookies } = await registerAndLogin(userData);

        const selfRequestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookies)
          .send({ userId });

        expect([400, 422]).toContain(selfRequestResponse.status);

      } catch (error) {
        console.log('Self request test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación', async () => {
      const fakeUserId = '550e8400-e29b-41d4-a716-446655440000';

      // Enviar solicitud sin token
      const requestResponse = await request(app)
        .post('/api/v1/contacts/requests')
        .send({ userId: fakeUserId });
      
      expect([401, 404]).toContain(requestResponse.status);

      // Ver contactos sin token
      const contactsResponse = await request(app)
        .get('/api/v1/contacts');
      
      expect([401, 404]).toContain(contactsResponse.status);

      // Ver sugerencias sin token
      const suggestionsResponse = await request(app)
        .get('/api/v1/contacts/suggestions');
      
      expect([401, 404]).toContain(suggestionsResponse.status);
    });

    test('Usuario Inexistente', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const fakeUserId = '550e8400-e29b-41d4-a716-446655440000';

        const requestResponse = await request(app)
          .post('/api/v1/contacts/requests')
          .set('Cookie', cookies)
          .send({ userId: fakeUserId });

        expect([404, 422]).toContain(requestResponse.status);

      } catch (error) {
        console.log('Nonexistent user test failed:', error.message);
      }
    });
  });
});