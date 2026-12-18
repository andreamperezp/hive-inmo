// Setup para tests unitarios
import dotenv from 'dotenv';

// Cargar variables de entorno de test
dotenv.config({ path: '.env.test' });
process.env.NODE_ENV = 'test';

// Configuración global de timeouts
if (typeof jest !== 'undefined') {
  jest.setTimeout(10000); // 10 segundos para unit tests
}

// Mock console para tests más limpios (solo si jest está disponible)
if (typeof jest !== 'undefined') {
  global.console = {
    ...console,
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };
}

// Cleanup global después de todos los tests
if (typeof afterAll !== 'undefined') {
  afterAll(async () => {
    // Cerrar todas las conexiones de Sequelize
    try {
      const { sequelize } = await import('../src/database/connection.js');
      await sequelize.close();
    } catch (error) {
      // Ignorar errores de cleanup
    }
    
    // Limpiar timers
    if (typeof jest !== 'undefined') {
      jest.clearAllTimers();
    }
  });
}