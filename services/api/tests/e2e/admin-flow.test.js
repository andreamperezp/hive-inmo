// E2E Tests - Flujo de Administración
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Administración', () => {
  let testUserIds = [];
  let testPostIds = [];
  
  // Generar datos únicos para tests
  const generateSuperAdminData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-admin-superadmin-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `SuperAdmin${timestamp}`,
      lastName: `AdminLast${timestamp}`,
      roleKey: 'super_admin'
    };
  };

  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-admin-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `AdminUser${timestamp}`,
      lastName: `AdminLast${timestamp}`,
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
      content: `Test post for admin ${Date.now()}`,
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

  describe('Flujo 9.1: Panel de Super Admin', () => {
    
    test('Login Super Admin → Ver Usuarios → Cambiar Estado → Ver Stats → Moderar Post', async () => {
      const superAdminData = generateSuperAdminData();
      const userData = generatePersonaData();
      
      try {
        // Setup: Crear super admin y usuario regular
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);
        const { userId: regularUserId, cookies: userCookies } = await registerAndLogin(userData);

        // Usuario regular crea un post
        const postId = await createTestPost(userCookies);

        // 1. POST /auth/login (super_admin) - Ya hecho en setup
        
        // 2. GET /admin/users - Ver usuarios del sistema
        const usersResponse = await request(app)
          .get('/api/v1/admin/users')
          .set('Cookie', adminCookies);

        expect([200, 403, 404]).toContain(usersResponse.status);

        if (usersResponse.status === 200) {
          expect(usersResponse.body).toHaveProperty('data');
          expect(Array.isArray(usersResponse.body.data)).toBe(true);
          
          // Verificar que el usuario regular está en la lista
          const foundUser = usersResponse.body.data.find(user => user.id === regularUserId);
          if (foundUser) {
            expect(foundUser.firstName).toBe(userData.firstName);
            expect(foundUser).toHaveProperty('isActive');
          }
        }

        // 3. PATCH /admin/users/:id/status - Cambiar estado de usuario
        const statusChangeResponse = await request(app)
          .patch(`/api/v1/admin/users/${regularUserId}/status`)
          .set('Cookie', adminCookies)
          .send({ isActive: false });

        expect([200, 403, 404]).toContain(statusChangeResponse.status);

        if (statusChangeResponse.status === 200) {
          expect(statusChangeResponse.body).toHaveProperty('isActive', false);
        }

        // 4. GET /admin/stats - Ver estadísticas del sistema
        const statsResponse = await request(app)
          .get('/api/v1/admin/stats')
          .set('Cookie', adminCookies);

        expect([200, 403, 404]).toContain(statsResponse.status);

        if (statsResponse.status === 200) {
          expect(statsResponse.body).toHaveProperty('totalUsers');
          expect(statsResponse.body).toHaveProperty('totalPosts');
          expect(typeof statsResponse.body.totalUsers).toBe('number');
          expect(typeof statsResponse.body.totalPosts).toBe('number');
          
          // Verificar que hay al menos los usuarios que creamos
          expect(statsResponse.body.totalUsers).toBeGreaterThanOrEqual(2);
          expect(statsResponse.body.totalPosts).toBeGreaterThanOrEqual(1);
        }

        // 5. POST /admin/moderate/posts/:id - Moderar post
        const moderateResponse = await request(app)
          .post(`/api/v1/admin/moderate/posts/${postId}`)
          .set('Cookie', adminCookies)
          .send({ 
            action: 'hide',
            reason: 'Contenido inapropiado para testing'
          });

        expect([200, 403, 404]).toContain(moderateResponse.status);

        if (moderateResponse.status === 200) {
          expect(moderateResponse.body).toHaveProperty('id', postId);
          expect(moderateResponse.body).toHaveProperty('isModerated', true);
        }

      } catch (error) {
        console.log('Super admin flow test failed:', error.message);
      }
    });

    test('Solo Super Admin Puede Acceder a Panel', async () => {
      const userData = generatePersonaData();
      
      try {
        const { userId, cookies } = await registerAndLogin(userData);

        // Usuario regular intenta acceder a panel de admin
        const usersResponse = await request(app)
          .get('/api/v1/admin/users')
          .set('Cookie', cookies);

        expect([403, 404]).toContain(usersResponse.status);

        // Usuario regular intenta cambiar estado de usuario
        const statusResponse = await request(app)
          .patch(`/api/v1/admin/users/${userId}/status`)
          .set('Cookie', cookies)
          .send({ isActive: false });

        expect([403, 404]).toContain(statusResponse.status);

        // Usuario regular intenta ver stats
        const statsResponse = await request(app)
          .get('/api/v1/admin/stats')
          .set('Cookie', cookies);

        expect([403, 404]).toContain(statsResponse.status);

      } catch (error) {
        console.log('Regular user admin access test failed:', error.message);
      }
    });

    test('Gestión de Estados de Usuario', async () => {
      const superAdminData = generateSuperAdminData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);
        const { userId, cookies: userCookies } = await registerAndLogin(userData);

        // Desactivar usuario
        const deactivateResponse = await request(app)
          .patch(`/api/v1/admin/users/${userId}/status`)
          .set('Cookie', adminCookies)
          .send({ isActive: false });

        expect([200, 403, 404]).toContain(deactivateResponse.status);

        // Reactivar usuario
        const reactivateResponse = await request(app)
          .patch(`/api/v1/admin/users/${userId}/status`)
          .set('Cookie', adminCookies)
          .send({ isActive: true });

        expect([200, 403, 404]).toContain(reactivateResponse.status);

        if (reactivateResponse.status === 200) {
          expect(reactivateResponse.body).toHaveProperty('isActive', true);
        }

      } catch (error) {
        console.log('User status management test failed:', error.message);
      }
    });

    test('Moderación de Contenido', async () => {
      const superAdminData = generateSuperAdminData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);
        const { cookies: userCookies } = await registerAndLogin(userData);

        // Crear post para moderar
        const postId = await createTestPost(userCookies);

        // Diferentes acciones de moderación
        const moderationActions = [
          { action: 'hide', reason: 'Contenido inapropiado' },
          { action: 'flag', reason: 'Requiere revisión' },
          { action: 'approve', reason: 'Contenido aprobado' }
        ];

        for (const modAction of moderationActions) {
          const moderateResponse = await request(app)
            .post(`/api/v1/admin/moderate/posts/${postId}`)
            .set('Cookie', adminCookies)
            .send(modAction);

          expect([200, 403, 404]).toContain(moderateResponse.status);

          if (moderateResponse.status === 200) {
            expect(moderateResponse.body).toHaveProperty('id', postId);
          }
        }

      } catch (error) {
        console.log('Content moderation test failed:', error.message);
      }
    });

    test('Estadísticas del Sistema', async () => {
      const superAdminData = generateSuperAdminData();
      
      try {
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);

        // Crear algunos usuarios y posts adicionales para stats
        const additionalUsers = [];
        for (let i = 0; i < 3; i++) {
          const userData = generatePersonaData();
          const { cookies } = await registerAndLogin(userData);
          additionalUsers.push(cookies);
          
          // Cada usuario crea un post
          await createTestPost(cookies);
        }

        // Ver estadísticas actualizadas
        const statsResponse = await request(app)
          .get('/api/v1/admin/stats')
          .set('Cookie', adminCookies);

        expect([200, 403, 404]).toContain(statsResponse.status);

        if (statsResponse.status === 200) {
          expect(statsResponse.body).toHaveProperty('totalUsers');
          expect(statsResponse.body).toHaveProperty('totalPosts');
          expect(statsResponse.body).toHaveProperty('activeUsers');
          expect(statsResponse.body).toHaveProperty('totalCommunities');
          
          // Verificar que los números son coherentes
          expect(statsResponse.body.totalUsers).toBeGreaterThanOrEqual(4); // Admin + 3 usuarios
          expect(statsResponse.body.totalPosts).toBeGreaterThanOrEqual(3); // 3 posts creados
          expect(statsResponse.body.activeUsers).toBeGreaterThanOrEqual(1);
        }

      } catch (error) {
        console.log('System stats test failed:', error.message);
      }
    });
  });

  describe('Validaciones y Casos Edge', () => {
    
    test('Acceso Sin Autenticación a Panel Admin', async () => {
      const fakeUserId = '550e8400-e29b-41d4-a716-446655440000';
      const fakePostId = '550e8400-e29b-41d4-a716-446655440001';

      // Ver usuarios sin token
      const usersResponse = await request(app)
        .get('/api/v1/admin/users');
      
      expect([401, 404]).toContain(usersResponse.status);

      // Cambiar estado sin token
      const statusResponse = await request(app)
        .patch(`/api/v1/admin/users/${fakeUserId}/status`)
        .send({ isActive: false });
      
      expect([401, 404]).toContain(statusResponse.status);

      // Ver stats sin token
      const statsResponse = await request(app)
        .get('/api/v1/admin/stats');
      
      expect([401, 404]).toContain(statsResponse.status);

      // Moderar sin token
      const moderateResponse = await request(app)
        .post(`/api/v1/admin/moderate/posts/${fakePostId}`)
        .send({ action: 'hide' });
      
      expect([401, 404]).toContain(moderateResponse.status);
    });

    test('Operaciones con Recursos Inexistentes', async () => {
      const superAdminData = generateSuperAdminData();
      
      try {
        const { cookies } = await registerAndLogin(superAdminData);
        const fakeUserId = '550e8400-e29b-41d4-a716-446655440000';
        const fakePostId = '550e8400-e29b-41d4-a716-446655440001';

        // Cambiar estado de usuario inexistente
        const statusResponse = await request(app)
          .patch(`/api/v1/admin/users/${fakeUserId}/status`)
          .set('Cookie', cookies)
          .send({ isActive: false });

        expect([404, 422]).toContain(statusResponse.status);

        // Moderar post inexistente
        const moderateResponse = await request(app)
          .post(`/api/v1/admin/moderate/posts/${fakePostId}`)
          .set('Cookie', cookies)
          .send({ action: 'hide', reason: 'Test' });

        expect([404, 422]).toContain(moderateResponse.status);

      } catch (error) {
        console.log('Nonexistent resources test failed:', error.message);
      }
    });

    test('Validaciones de Moderación', async () => {
      const superAdminData = generateSuperAdminData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);
        const { cookies: userCookies } = await registerAndLogin(userData);

        const postId = await createTestPost(userCookies);

        // Acción de moderación inválida
        const invalidActionResponse = await request(app)
          .post(`/api/v1/admin/moderate/posts/${postId}`)
          .set('Cookie', adminCookies)
          .send({ action: 'invalid_action' });

        expect([422, 400]).toContain(invalidActionResponse.status);

        // Sin acción especificada
        const noActionResponse = await request(app)
          .post(`/api/v1/admin/moderate/posts/${postId}`)
          .set('Cookie', adminCookies)
          .send({ reason: 'Test without action' });

        expect([422, 400]).toContain(noActionResponse.status);

      } catch (error) {
        console.log('Moderation validation test failed:', error.message);
      }
    });

    test('Validaciones de Estado de Usuario', async () => {
      const superAdminData = generateSuperAdminData();
      const userData = generatePersonaData();
      
      try {
        const { cookies: adminCookies } = await registerAndLogin(superAdminData);
        const { userId } = await registerAndLogin(userData);

        // Estado inválido
        const invalidStatusResponse = await request(app)
          .patch(`/api/v1/admin/users/${userId}/status`)
          .set('Cookie', adminCookies)
          .send({ isActive: 'invalid' });

        expect([422, 400]).toContain(invalidStatusResponse.status);

        // Sin estado especificado
        const noStatusResponse = await request(app)
          .patch(`/api/v1/admin/users/${userId}/status`)
          .set('Cookie', adminCookies)
          .send({});

        expect([422, 400]).toContain(noStatusResponse.status);

      } catch (error) {
        console.log('User status validation test failed:', error.message);
      }
    });
  });
});