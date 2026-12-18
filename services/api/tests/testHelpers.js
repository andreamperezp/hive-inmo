// Helpers básicos para tests unitarios
import { jest } from '@jest/globals';

/**
 * Mock de request para controladores
 */
export const createMockRequest = (body = {}, params = {}, query = {}, user = null) => ({
  body,
  params,
  query,
  user,
  headers: {},
  cookies: {}
});

/**
 * Mock de response para controladores
 */
export const createMockResponse = () => {
  const res = {
    statusCode: null,
    data: null,
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis()
  };

  // Capturar status y data para assertions
  res.status.mockImplementation((code) => {
    res.statusCode = code;
    return res;
  });

  res.json.mockImplementation((data) => {
    res.data = data;
    return res;
  });

  return res;
};

/**
 * Mock de next function
 */
export const createMockNext = () => jest.fn();

/**
 * Generar datos de usuario de prueba
 */
export const generateTestUser = (overrides = {}) => ({
  id: 'test-user-id',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  roleId: 2,
  emailVerified: true,
  isActive: true,
  ...overrides
});

/**
 * Generar datos de post de prueba
 */
export const generateTestPost = (overrides = {}) => ({
  id: 'test-post-id',
  userId: 'test-user-id',
  content: 'Test post content',
  visibility: 'public',
  mediaUrl: null,
  isDeleted: false,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides
});

/**
 * Validar que se llamó res.status con código específico
 */
export const expectStatus = (res, expectedStatus) => {
  expect(res.status).toHaveBeenCalledWith(expectedStatus);
};

/**
 * Validar que se llamó res.json con data específica
 */
export const expectJsonResponse = (res, expectedData) => {
  expect(res.json).toHaveBeenCalledWith(expectedData);
};