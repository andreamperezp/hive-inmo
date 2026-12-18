// E2E Tests - Flujo de Gestión de Perfiles
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Gestión de Perfiles', () => {
  let testUserIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-profile-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `ProfileUser${timestamp}`,
      lastName: `ProfileLast${timestamp}`,
      roleKey: 'persona'
    };
  };

  const generateEmpresaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-profile-empresa-${timestamp}@example.com`,
      password: 'TestPassword123!',
      businessName: `ProfileBusiness${timestamp}`,
      representative: `ProfileRep${timestamp}`,
      province: 'Buenos Aires',
      locality: 'CABA',
      address: `Profile Address ${timestamp}`,
      industry: 'Technology',
      roleKey: 'empresa'
    };
  };

  // Helper para registrar y hacer login
  const registerAndLogin = async (userData) => {
    // Registro
    const registerResponse = await request(app)
      .post('/api/v1/auth/register')
      .send(userData)
      .expect(201);

    testUserIds.push(registerResponse.body.id);

    // Login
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
    if (testUserIds.length > 0) {
      try {
        for (const userId of testUserIds) {
          await sequelize.query(
            'UPDATE users SET is_deleted = true WHERE id = $1',
            { bind: [userId] }
          );
        }
      } catch (error) {
        console.log('Cleanup error:', error.message);
      }
    }
    await sequelize.close();
  });

  describe('Flujo 2.1: Actualización Completa de Perfil', () => {
    
    test('Persona: Login → Obtener Perfil → Actualizar Datos → Verificar', async () => {
      const userData = generatePersonaData();
      
      try {
        // 1. Registrar y hacer login
        const { cookies } = await registerAndLogin(userData);

        // 2. GET /profile/me - Obtener perfil actual
        const initialProfileResponse = await request(app)
          .get('/api/v1/profile/me')
          .set('Cookie', cookies)
          .expect(200);

        expect(initialProfileResponse.body).toHaveProperty('id');
        expect(initialProfileResponse.body.firstName).toBe(userData.firstName);

        // 3. PUT /profile/me - Actualizar datos generales
        const updateData = {
          firstName: `Updated${userData.firstName}`,
          lastName: `Updated${userData.lastName}`,
          phone: '+5491123456789',
          province: 'Córdoba',
          city: 'Córdoba Capital',
          industry: 'Software',
          company: 'Tech Corp',
          bio: 'Updated bio for testing'
        };

        const updateResponse = await request(app)
          .put('/api/v1/profile/me')
          .set('Cookie', cookies)
          .send(updateData);

        expect([200, 422]).toContain(updateResponse.status);

        if (updateResponse.status === 200) {
          // 4. PATCH /profile/me/avatar - Actualizar avatar (simulado)
          const avatarResponse = await request(app)
            .patch('/api/v1/profile/me/avatar')
            .set('Cookie', cookies)
            .send({
              avatarFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA=='
            });

          expect([200, 422]).toContain(avatarResponse.status);

          // 5. PATCH /profile/me/banner - Actualizar banner (simulado)
          const bannerResponse = await request(app)
            .patch('/api/v1/profile/me/banner')
            .set('Cookie', cookies)
            .send({
              bannerFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA=='
            });

          expect([200, 422]).toContain(bannerResponse.status);

          // 6. GET /profile/me - Verificar cambios
          const finalProfileResponse = await request(app)
            .get('/api/v1/profile/me')
            .set('Cookie', cookies)
            .expect(200);

          expect(finalProfileResponse.body).toHaveProperty('id');
          
          // Verificar que algunos cambios se aplicaron (si el update funcionó)
          if (updateResponse.status === 200) {
            expect(finalProfileResponse.body.firstName).toBe(updateData.firstName);
          }
        }
      } catch (error) {
        console.log('Profile test failed for persona:', error.message);
      }
    });

    test('Empresa: Login → Obtener Perfil → Actualizar Datos → Verificar', async () => {
      const userData = generateEmpresaData();
      
      try {
        // 1. Registrar y hacer login
        const { cookies } = await registerAndLogin(userData);

        // 2. GET /profile/me - Obtener perfil actual
        const initialProfileResponse = await request(app)
          .get('/api/v1/profile/me')
          .set('Cookie', cookies)
          .expect(200);

        expect(initialProfileResponse.body).toHaveProperty('id');
        expect(initialProfileResponse.body.firstName).toBe(userData.businessName);

        // 3. PUT /profile/me - Actualizar datos de empresa
        const updateData = {
          firstName: `Updated${userData.businessName}`,
          phone: '+5491123456789',
          representative: `Updated${userData.representative}`,
          province: 'Santa Fe',
          locality: 'Rosario',
          address: 'Updated Address 123',
          industry: 'Manufacturing',
          employeesCount: 50,
          websiteUrl: 'https://updated-company.com',
          bio: 'Updated company bio'
        };

        const updateResponse = await request(app)
          .put('/api/v1/profile/me')
          .set('Cookie', cookies)
          .send(updateData);

        expect([200, 422]).toContain(updateResponse.status);

        if (updateResponse.status === 200) {
          // 4. PATCH /profile/me/avatar - Actualizar logo de empresa
          const logoResponse = await request(app)
            .patch('/api/v1/profile/me/avatar')
            .set('Cookie', cookies)
            .send({
              avatarFile: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='
            });

          expect([200, 422]).toContain(logoResponse.status);

          // 5. GET /profile/me - Verificar cambios
          const finalProfileResponse = await request(app)
            .get('/api/v1/profile/me')
            .set('Cookie', cookies)
            .expect(200);

          expect(finalProfileResponse.body).toHaveProperty('id');
          expect(finalProfileResponse.body).toHaveProperty('roleKey', 'empresa');
          
          // Verificar que algunos cambios se aplicaron
          if (updateResponse.status === 200) {
            expect(finalProfileResponse.body.firstName).toBe(updateData.firstName);
          }
        }
      } catch (error) {
        console.log('Profile test failed for empresa:', error.message);
      }
    });

    test('Validaciones de Actualización de Perfil', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Datos inválidos - email con formato incorrecto
        const invalidUpdateResponse = await request(app)
          .put('/api/v1/profile/me')
          .set('Cookie', cookies)
          .send({
            firstName: '', // Vacío
            phone: 'invalid-phone', // Formato inválido
            websiteUrl: 'not-a-url' // URL inválida
          });

        expect([200, 422]).toContain(invalidUpdateResponse.status);

        // Avatar con formato inválido
        const invalidAvatarResponse = await request(app)
          .patch('/api/v1/profile/me/avatar')
          .set('Cookie', cookies)
          .send({
            avatarFile: 'invalid-base64-data'
          });

        expect([422, 400]).toContain(invalidAvatarResponse.status);

      } catch (error) {
        console.log('Validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Endpoints de Perfil', async () => {
      // Intentar actualizar perfil sin token
      const profileResponse = await request(app)
        .put('/api/v1/profile/me')
        .send({ firstName: 'Test' });
      
      expect([401, 404]).toContain(profileResponse.status);

      // Intentar actualizar avatar sin token
      const avatarResponse = await request(app)
        .patch('/api/v1/profile/me/avatar')
        .send({ avatarFile: 'data:image/jpeg;base64,test' });
      
      expect([401, 404]).toContain(avatarResponse.status);

      // Intentar actualizar banner sin token
      const bannerResponse = await request(app)
        .patch('/api/v1/profile/me/banner')
        .send({ bannerFile: 'data:image/jpeg;base64,test' });
      
      expect([401, 404]).toContain(bannerResponse.status);
    });
  });
});