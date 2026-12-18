// Setup para E2E tests
import dotenv from 'dotenv';
import { sequelize } from '../../src/database/connection.js';

// Cargar variables de entorno de test
dotenv.config({ path: '.env.test' });
process.env.NODE_ENV = 'test';

// Configuración global de timeouts para E2E
if (typeof jest !== 'undefined') {
  jest.setTimeout(30000); // 30 segundos para E2E tests
}

// Setup global antes de todos los tests E2E
beforeAll(async () => {
  try {
    // Verificar conexión a BD
    await sequelize.authenticate();
    
    // Ejecutar migraciones si es necesario
    await sequelize.sync({ force: false });
    
    console.log('E2E Test Database connected successfully');
  } catch (error) {
    console.error('E2E Test Database connection failed:', error);
    throw error;
  }
});

// Cleanup después de todos los tests E2E
afterAll(async () => {
  try {
    await sequelize.close();
    console.log('E2E Test Database connection closed');
  } catch (error) {
    console.error('Error closing E2E test database:', error);
  }
});

// Cleanup después de cada test E2E
afterEach(async () => {
  // Limpiar datos de test específicos si es necesario
  // No hacer truncate completo para mantener seeders
});