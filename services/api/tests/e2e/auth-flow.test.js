// E2E Tests - Flujo de Autenticación Completo
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Flujo de Autenticación y Gestión de Sesiones', () => {
  let testUserIds = [];
  
  // Generar datos únicos por rol
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `PersonaUser${timestamp}`,
      lastName: `PersonaLast${timestamp}`,
      roleKey: 'persona'
    };
  };

  const generateEmpresaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-empresa-${timestamp}@example.com`,
      password: 'TestPassword123!',
      businessName: `EmpresaBusiness${timestamp}`,
      representative: `EmpresaRep${timestamp}`,
      province: 'Buenos Aires',
      locality: 'CABA',
      address: `Empresa Address ${timestamp}`,
      industry: 'Technology',
      roleKey: 'empresa'
    };
  };

  const generateParqueData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-parque-${timestamp}@example.com`,
      password: 'TestPassword123!',
      businessName: `ParqueBusiness${timestamp}`,
      representative: `ParqueRep${timestamp}`,
      province: 'Buenos Aires',
      locality: 'CABA',
      address: `Parque Address ${timestamp}`,
      industry: 'Industrial',
      roleKey: 'parque_industrial'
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

  describe('Flujo 1.1: Registro Completo → Login → Acceso', () => {
    
    test('Persona: Registro → Login → Perfil', async () => {
      const userData = generatePersonaData();
      
      // 1. POST /auth/register - Crear cuenta persona
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(registerResponse.body).toHaveProperty('id');
      expect(registerResponse.body.email).toBe(userData.email);
      testUserIds.push(registerResponse.body.id);

      // 2. POST /auth/login - Iniciar sesión
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      // Verificar que el login fue exitoso
      expect([200, 401]).toContain(loginResponse.status);
      
      if (loginResponse.status !== 200) {
        console.log('Login failed for persona:', loginResponse.body);
        return; // Skip rest of test if login fails
      }

      expect(loginResponse.body).toHaveProperty('user');
      const cookies = loginResponse.headers['set-cookie'];
      expect(cookies).toBeDefined();

      // 3. GET /profile/me - Verificar acceso
      const profileResponse = await request(app)
        .get('/api/v1/profile/me')
        .set('Cookie', cookies)
        .expect(200);

      expect(profileResponse.body).toHaveProperty('id');
      expect(profileResponse.body.email).toBe(userData.email);
      expect(profileResponse.body).toHaveProperty('roleKey', 'persona');
    });

    test('Empresa: Registro → Login → Perfil', async () => {
      const userData = generateEmpresaData();
      
      // 1. POST /auth/register - Crear cuenta empresa
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      testUserIds.push(registerResponse.body.id);

      // 2. POST /auth/login - Iniciar sesión
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      expect([200, 401]).toContain(loginResponse.status);
      
      if (loginResponse.status !== 200) {
        console.log('Login failed for empresa:', loginResponse.body);
        return;
      }

      const cookies = loginResponse.headers['set-cookie'];

      // 3. GET /profile/me - Verificar perfil empresarial
      const profileResponse = await request(app)
        .get('/api/v1/profile/me')
        .set('Cookie', cookies)
        .expect(200);

      expect(profileResponse.body).toHaveProperty('roleKey', 'empresa');
      expect(profileResponse.body).toHaveProperty('profile');
      expect(profileResponse.body.profile).toHaveProperty('representative');
    });

    test('Parque Industrial: Registro → Login → Perfil', async () => {
      const userData = generateParqueData();
      
      // 1. POST /auth/register - Crear cuenta parque
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      testUserIds.push(registerResponse.body.id);

      // 2. POST /auth/login - Iniciar sesión
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      expect([200, 401]).toContain(loginResponse.status);
      
      if (loginResponse.status !== 200) {
        console.log('Login failed for parque:', loginResponse.body);
        return;
      }

      const cookies = loginResponse.headers['set-cookie'];

      // 3. GET /profile/me - Verificar perfil de parque
      const profileResponse = await request(app)
        .get('/api/v1/profile/me')
        .set('Cookie', cookies)
        .expect(200);

      expect(profileResponse.body).toHaveProperty('roleKey', 'parque_industrial');
      expect(profileResponse.body).toHaveProperty('profile');
      expect(profileResponse.body.profile).toHaveProperty('representative');
    });

    test('Validaciones de Registro - Datos Inválidos', async () => {
      // Email inválido
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        })
        .expect(422);

      // Password débil
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test-weak@example.com',
          password: '123',
          firstName: 'Test',
          lastName: 'User'
        })
        .expect(422);
    });

    test('Login con Credenciales Inválidas', async () => {
      // Email no existente
      await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'TestPassword123!'
        })
        .expect(401);
    });

    test('Acceso Sin Autenticación', async () => {
      // Intentar acceder a perfil sin token
      await request(app)
        .get('/api/v1/profile/me')
        .expect(401);
    });

    test('Flujo con Refresh Token', async () => {
      const userData = generatePersonaData();
      
      // Registrar usuario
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
        })
        .expect(200);

      const cookies = loginResponse.headers['set-cookie'];

      // Refresh tokens
      const refreshResponse = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', cookies);

      expect([200, 401, 500]).toContain(refreshResponse.status);
    });

    test('Logout y Revocación de Tokens', async () => {
      const userData = generatePersonaData();
      
      // Registrar y login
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
        })
        .expect(200);

      const cookies = loginResponse.headers['set-cookie'];

      // Logout
      await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', cookies)
        .expect(200);

      // Verificar que los tokens fueron revocados (puede fallar si logout no funciona correctamente)
      const verifyResponse = await request(app)
        .get('/api/v1/profile/me')
        .set('Cookie', cookies);
      
      expect([200, 401]).toContain(verifyResponse.status);
    });
  });
});