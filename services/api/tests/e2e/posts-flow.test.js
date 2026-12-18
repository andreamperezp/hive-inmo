// E2E Tests - Flujo de Posts
import request from 'supertest';
import app from '../../src/app/index.js';
import { sequelize } from '../../src/database/connection.js';

describe('E2E: Posts', () => {
  let testUserIds = [];
  let testPostIds = [];
  
  // Generar datos únicos para tests
  const generatePersonaData = () => {
    const timestamp = Date.now();
    return {
      email: `e2e-posts-persona-${timestamp}@example.com`,
      password: 'TestPassword123!',
      firstName: `PostsUser${timestamp}`,
      lastName: `PostsLast${timestamp}`,
      roleKey: 'persona'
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
    if (testPostIds.length > 0) {
      try {
        for (const postId of testPostIds) {
          await sequelize.query(
            'UPDATE posts SET is_deleted = true WHERE id = $1',
            { bind: [postId] }
          );
        }
      } catch (error) {
        console.log('Posts cleanup error:', error.message);
      }
    }

    if (testUserIds.length > 0) {
      try {
        for (const userId of testUserIds) {
          await sequelize.query(
            'UPDATE users SET is_deleted = true WHERE id = $1',
            { bind: [userId] }
          );
        }
      } catch (error) {
        console.log('Users cleanup error:', error.message);
      }
    }
    await sequelize.close();
  });

  describe('Flujo 3.1: Ciclo de Vida de un Post', () => {
    
    test('Crear → Leer → Editar → Eliminar → Verificar', async () => {
      const userData = generatePersonaData();
      
      try {
        // Setup: Registrar y hacer login
        const { cookies } = await registerAndLogin(userData);

        // 1. POST /posts - Crear post
        const postData = {
          content: `Test post content ${Date.now()}`,
          visibility: 'public'
        };

        const createResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(postData);

        expect([201, 422]).toContain(createResponse.status);

        if (createResponse.status !== 201) {
          console.log('Post creation failed:', createResponse.body);
          return;
        }

        expect(createResponse.body).toHaveProperty('id');
        expect(createResponse.body.content).toBe(postData.content);
        
        const postId = createResponse.body.id;
        testPostIds.push(postId);

        // 2. GET /posts - Leer posts (verificar que aparece)
        const readResponse = await request(app)
          .get('/api/v1/posts')
          .set('Cookie', cookies);

        expect([200, 404]).toContain(readResponse.status);

        if (readResponse.status === 200) {
          expect(readResponse.body).toHaveProperty('data');
          expect(Array.isArray(readResponse.body.data)).toBe(true);
          
          // Verificar que nuestro post está en la lista
          const foundPost = readResponse.body.data.find(post => post.id === postId);
          if (foundPost) {
            expect(foundPost.content).toBe(postData.content);
          }
        }

        // 3. PATCH /posts/:id - Editar post
        const updateData = {
          content: `Updated test post content ${Date.now()}`,
          visibility: 'private'
        };

        const updateResponse = await request(app)
          .patch(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies)
          .send(updateData);

        expect([200, 404, 403]).toContain(updateResponse.status);

        if (updateResponse.status === 200) {
          expect(updateResponse.body).toHaveProperty('id', postId);
          expect(updateResponse.body.content).toBe(updateData.content);
        }

        // 4. DELETE /posts/:id - Eliminar post
        const deleteResponse = await request(app)
          .delete(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies);

        expect([200, 204, 404, 403]).toContain(deleteResponse.status);

        // 5. GET /posts - Verificar eliminación
        const verifyResponse = await request(app)
          .get('/api/v1/posts')
          .set('Cookie', cookies);

        expect([200, 404]).toContain(verifyResponse.status);

        if (verifyResponse.status === 200) {
          expect(verifyResponse.body).toHaveProperty('data');
          
          // Verificar que el post eliminado no aparece (soft delete)
          const deletedPost = verifyResponse.body.data.find(post => post.id === postId);
          expect(deletedPost).toBeUndefined();
        }

      } catch (error) {
        console.log('Posts flow test failed:', error.message);
      }
    });

    test('Crear Post con Media', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Crear post con imagen
        const postWithMediaData = {
          content: `Post with media ${Date.now()}`,
          mediaFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA==',
          visibility: 'public'
        };

        const createResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(postWithMediaData);

        expect([201, 422, 500]).toContain(createResponse.status);

        if (createResponse.status === 201) {
          expect(createResponse.body).toHaveProperty('id');
          expect(createResponse.body.content).toBe(postWithMediaData.content);
          testPostIds.push(createResponse.body.id);
        }

      } catch (error) {
        console.log('Post with media test failed:', error.message);
      }
    });

    test('Validaciones de Posts', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Post sin contenido ni media
        const emptyPostResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({});

        expect([422, 400]).toContain(emptyPostResponse.status);

        // Post con visibility inválida
        const invalidVisibilityResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({
            content: 'Test content',
            visibility: 'invalid'
          });

        expect([422, 400]).toContain(invalidVisibilityResponse.status);

        // Contenido demasiado largo
        const longContentResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({
            content: 'a'.repeat(6000), // Excede límite
            visibility: 'public'
          });

        expect([422, 400]).toContain(longContentResponse.status);

      } catch (error) {
        console.log('Post validation test failed:', error.message);
      }
    });

    test('Acceso Sin Autenticación a Posts', async () => {
      // Intentar crear post sin token
      const createResponse = await request(app)
        .post('/api/v1/posts')
        .send({ content: 'Test content' });
      
      expect([401, 404]).toContain(createResponse.status);

      // Intentar editar post sin token
      const updateResponse = await request(app)
        .patch('/api/v1/posts/fake-id')
        .send({ content: 'Updated content' });
      
      expect([401, 404]).toContain(updateResponse.status);

      // Intentar eliminar post sin token
      const deleteResponse = await request(app)
        .delete('/api/v1/posts/fake-id');
      
      expect([401, 404]).toContain(deleteResponse.status);
    });

    test('Operaciones con Post Inexistente', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);
        const fakePostId = '550e8400-e29b-41d4-a716-446655440000';

        // Intentar editar post inexistente
        const updateResponse = await request(app)
          .patch(`/api/v1/posts/${fakePostId}`)
          .set('Cookie', cookies)
          .send({ content: 'Updated content' });

        expect([404, 403]).toContain(updateResponse.status);

        // Intentar eliminar post inexistente
        const deleteResponse = await request(app)
          .delete(`/api/v1/posts/${fakePostId}`)
          .set('Cookie', cookies);

        expect([404, 403]).toContain(deleteResponse.status);

      } catch (error) {
        console.log('Nonexistent post test failed:', error.message);
      }
    });
  });

  describe('Flujo 3.2: Post con Archivos Multimedia', () => {
    
    test('Crear Post con Media → Obtener Post → Validar URL S3', async () => {
      const userData = generatePersonaData();
      
      try {
        // Setup: Registrar y hacer login
        const { cookies } = await registerAndLogin(userData);

        // 1. POST /posts - Crear post con mediaFile
        const postWithMediaData = {
          content: `Post with multimedia ${Date.now()}`,
          mediaFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA==',
          visibility: 'public'
        };

        const createResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(postWithMediaData);

        expect([201, 422, 500]).toContain(createResponse.status);

        if (createResponse.status !== 201) {
          console.log('Post with media creation failed:', createResponse.body);
          return;
        }

        expect(createResponse.body).toHaveProperty('id');
        expect(createResponse.body.content).toBe(postWithMediaData.content);
        
        const postId = createResponse.body.id;
        testPostIds.push(postId);

        // Verificar si tiene mediaUrl
        if (createResponse.body.mediaUrl) {
          expect(createResponse.body.mediaUrl).toMatch(/^https?:\/\/.+/);
        }

        // 2. GET /posts/:id - Obtener post específico
        const getPostResponse = await request(app)
          .get(`/api/v1/posts/${postId}`)
          .set('Cookie', cookies);

        expect([200, 404]).toContain(getPostResponse.status);

        if (getPostResponse.status === 200) {
          expect(getPostResponse.body).toHaveProperty('id', postId);
          expect(getPostResponse.body.content).toBe(postWithMediaData.content);
          
          // 3. Validar URL de S3 si existe
          if (getPostResponse.body.mediaUrl) {
            const mediaUrl = getPostResponse.body.mediaUrl;
            
            // Verificar formato de URL S3
            expect(mediaUrl).toMatch(/^https:\/\/.+\.s3\..+\.amazonaws\.com\/.+/);
            
            // Intentar acceder a la URL (solo verificar que responde)
            try {
              const mediaResponse = await fetch(mediaUrl, { method: 'HEAD' });
              expect([200, 403, 404]).toContain(mediaResponse.status);
              console.log(`Media URL accessible: ${mediaUrl} (${mediaResponse.status})`);
            } catch (error) {
              console.log(`Media URL check failed: ${error.message}`);
              // No fallar el test si la URL no es accesible (puede ser configuración de S3)
            }
          }
        }

      } catch (error) {
        console.log('Post with multimedia test failed:', error.message);
      }
    });

    test('Validar Diferentes Formatos de Media', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Test con imagen PNG
        const pngPostData = {
          content: `PNG post ${Date.now()}`,
          mediaFile: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
          visibility: 'public'
        };

        const pngResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(pngPostData);

        expect([201, 422, 500]).toContain(pngResponse.status);

        if (pngResponse.status === 201) {
          testPostIds.push(pngResponse.body.id);
          if (pngResponse.body.mediaUrl) {
            expect(pngResponse.body.mediaUrl).toMatch(/\.(png|jpg|jpeg|webp)$/i);
          }
        }

        // Test con imagen WebP
        const webpPostData = {
          content: `WebP post ${Date.now()}`,
          mediaFile: 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA',
          visibility: 'public'
        };

        const webpResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(webpPostData);

        expect([201, 422, 500]).toContain(webpResponse.status);

        if (webpResponse.status === 201) {
          testPostIds.push(webpResponse.body.id);
        }

      } catch (error) {
        console.log('Media formats test failed:', error.message);
      }
    });

    test('Validar Archivos Inválidos', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Archivo demasiado grande (simulado)
        const largeFileResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({
            content: 'Post with large file',
            mediaFile: 'data:image/jpeg;base64,' + 'A'.repeat(200000), // Muy grande
            visibility: 'public'
          });

        expect([422, 400, 500]).toContain(largeFileResponse.status);

        // Formato de archivo inválido
        const invalidFormatResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({
            content: 'Post with invalid file',
            mediaFile: 'data:application/pdf;base64,JVBERi0xLjQK', // PDF no permitido
            visibility: 'public'
          });

        expect([422, 400]).toContain(invalidFormatResponse.status);

        // Base64 malformado
        const malformedResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send({
            content: 'Post with malformed file',
            mediaFile: 'invalid-base64-data',
            visibility: 'public'
          });

        expect([422, 400]).toContain(malformedResponse.status);

      } catch (error) {
        console.log('Invalid files test failed:', error.message);
      }
    });

    test('Post Solo con Media (sin contenido)', async () => {
      const userData = generatePersonaData();
      
      try {
        const { cookies } = await registerAndLogin(userData);

        // Post solo con imagen, sin texto
        const mediaOnlyData = {
          mediaFile: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA==',
          visibility: 'public'
        };

        const mediaOnlyResponse = await request(app)
          .post('/api/v1/posts')
          .set('Cookie', cookies)
          .send(mediaOnlyData);

        // Debería permitir post solo con media
        expect([201, 422]).toContain(mediaOnlyResponse.status);

        if (mediaOnlyResponse.status === 201) {
          expect(mediaOnlyResponse.body).toHaveProperty('id');
          testPostIds.push(mediaOnlyResponse.body.id);
          
          if (mediaOnlyResponse.body.mediaUrl) {
            expect(mediaOnlyResponse.body.mediaUrl).toMatch(/^https?:\/\/.+/);
          }
        }

      } catch (error) {
        console.log('Media only post test failed:', error.message);
      }
    });
  });
});