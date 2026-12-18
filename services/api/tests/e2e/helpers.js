// Helpers para E2E tests
import request from 'supertest';
import { v4 as uuidv4 } from 'uuid';

// Función removida - usar app directamente desde src/app/index.js

/**
 * Generar datos únicos para tests E2E
 */
export const generateUniqueTestData = () => {
  const timestamp = Date.now();
  const uuid = uuidv4().substring(0, 8);
  
  return {
    email: `test-${timestamp}-${uuid}@example.com`,
    businessEmail: `business-${timestamp}-${uuid}@example.com`,
    parqueEmail: `parque-${timestamp}-${uuid}@example.com`,
    password: 'TestPassword123!',
    firstName: `TestUser${timestamp}`,
    lastName: `LastName${timestamp}`,
    businessName: `TestBusiness${timestamp}`,
    representative: `TestRep${timestamp}`,
    province: 'Buenos Aires',
    locality: 'CABA',
    address: `Test Address ${timestamp}`,
    industry: 'Technology'
  };
};

/**
 * Registrar usuario y obtener tokens
 */
export const registerAndLogin = async (app, userData) => {
  // Registro
  const registerResponse = await request(app)
    .post('/api/v1/auth/register')
    .send(userData)
    .expect(201);

  const userId = registerResponse.body.id;

  // Login para obtener tokens
  const loginResponse = await request(app)
    .post('/api/v1/auth/login')
    .send({
      email: userData.email,
      password: userData.password
    })
    .expect(200);

  // Extraer cookies
  const cookies = loginResponse.headers['set-cookie'];
  const accessToken = extractTokenFromCookies(cookies, 'accessToken');
  const refreshToken = extractTokenFromCookies(cookies, 'refreshToken');

  return {
    userId,
    accessToken,
    refreshToken,
    cookies,
    userData: registerResponse.body
  };
};

/**
 * Extraer token específico de cookies
 */
export const extractTokenFromCookies = (cookies, tokenName) => {
  if (!cookies) return null;
  
  const tokenCookie = cookies.find(cookie => 
    cookie.startsWith(`${tokenName}=`)
  );
  
  if (!tokenCookie) return null;
  
  return tokenCookie.split('=')[1].split(';')[0];
};

/**
 * Hacer request autenticado con cookies
 */
export const authenticatedRequest = (app, method, url, cookies) => {
  const req = request(app)[method.toLowerCase()](url);
  
  if (cookies) {
    req.set('Cookie', cookies);
  }
  
  return req;
};

/**
 * Verificar estructura de respuesta de usuario
 */
export const expectUserStructure = (user) => {
  expect(user).toHaveProperty('id');
  expect(user).toHaveProperty('email');
  expect(user).toHaveProperty('firstName');
  expect(user).toHaveProperty('emailVerified');
  expect(user).toHaveProperty('role');
  expect(user.role).toHaveProperty('key');
};

/**
 * Verificar estructura de respuesta de error
 */
export const expectErrorStructure = (error, expectedMessage = null) => {
  expect(error).toHaveProperty('error');
  expect(error).toHaveProperty('message');
  
  if (expectedMessage) {
    expect(error.message).toBe(expectedMessage);
  }
};

/**
 * Limpiar datos de test específicos
 */
export const cleanupTestData = async (userIds = []) => {
  if (userIds.length === 0) return;
  
  try {
    const { sequelize } = await import('../../src/database/connection.js');
    
    // Soft delete de usuarios de test
    await sequelize.query(
      'UPDATE users SET is_deleted = true WHERE id = ANY($1)',
      {
        bind: [userIds],
        type: sequelize.QueryTypes.UPDATE
      }
    );
  } catch (error) {
    console.error('Error cleaning up test data:', error);
  }
};