# E2E Tests - hive Backend

## 🎯 Propósito

Los tests E2E (End-to-End) validan flujos completos de la aplicación, simulando el comportamiento real de usuarios desde el registro hasta el uso de funcionalidades.

## 📁 Estructura

```
tests/e2e/
├── setup.js              # Configuración global para E2E
├── helpers.js             # Funciones auxiliares
├── auth-flow.test.js      # Flujos de autenticación
└── README.md              # Esta documentación
```

## 🚀 Ejecutar Tests

### Comandos Disponibles

```bash
# Ejecutar solo E2E tests
npm run test:e2e

# E2E tests en modo watch
npm run test:e2e:watch

# Todos los tests (unit + integration + e2e)
npm run test

# Tests con verbose output
npm run test:verbose
```

### Preparación de Base de Datos

```bash
# Preparar BD de test (solo primera vez)
npm run test:db

# O manualmente:
npm run test:migrate
npm run test:seed
```

## 📋 Tests Implementados

### 1. Autenticación y Gestión de Sesiones

#### Flujo 1.1: Registro Completo
- ✅ **Registro de Persona** → Login → Acceso a Perfil
- ✅ **Registro de Empresa** → Login → Acceso a Perfil  
- ✅ **Registro de Parque Industrial** → Login → Acceso a Perfil
- ✅ **Validaciones de Registro** - Datos inválidos
- ✅ **Login con Credenciales Inválidas**
- ✅ **Acceso Sin Autenticación**
- ✅ **Flujo con Refresh Token**
- ✅ **Logout y Revocación de Tokens**

## 🔧 Configuración

### Variables de Entorno

Los E2E tests usan `.env.test` con:

```env
NODE_ENV=test
DB_NAME=hive_test
DB_USER=postgres
DB_PASSWORD=password
DB_HOST=localhost
DB_PORT=5432
```

### Timeouts

- **E2E Tests**: 30 segundos (más tiempo para operaciones completas)
- **Unit/Integration**: 10 segundos

## 📊 Características

### Datos de Test Únicos
- Cada test genera datos únicos con timestamp y UUID
- Evita conflictos entre tests paralelos
- Emails únicos: `test-{timestamp}-{uuid}@example.com`

### Limpieza Automática
- Soft delete de usuarios de test después de cada suite
- No afecta seeders ni datos permanentes
- Mantiene integridad de BD de test

### Autenticación Real
- Usa cookies HTTP-only como en producción
- Valida tokens JWT reales
- Prueba refresh token rotation

## 🎯 Flujos Validados

### Registro y Login
1. **POST** `/api/v1/auth/register` - Crear cuenta
2. **POST** `/api/v1/auth/login` - Iniciar sesión
3. **GET** `/api/v1/profile/me` - Verificar acceso

### Gestión de Sesiones
1. **POST** `/api/v1/auth/refresh` - Renovar tokens
2. **POST** `/api/v1/auth/logout` - Cerrar sesión
3. Validación de revocación de tokens

### Validaciones
- Formatos de email y password
- Campos requeridos por rol
- Respuestas de error consistentes
- Códigos HTTP correctos

## 🚨 Consideraciones

### Performance
- Tests E2E son más lentos que unitarios
- Usan BD real y servidor completo
- Ejecutar con menos frecuencia

### Datos de Test
- Generación automática de datos únicos
- Limpieza después de cada suite
- No interferir con seeders

### Debugging
- Usar `test:e2e:watch` para desarrollo
- Logs detallados en modo verbose
- Verificar `.env.test` si fallan conexiones

## 📚 Próximos Flujos

### Planificados
- **Posts y Contenido Social**
- **Sistema de Contactos**
- **Comunidades**
- **Reacciones y Comentarios**
- **File Upload**

### Estructura Futura
```
tests/e2e/
├── auth-flow.test.js      # ✅ Implementado
├── posts-flow.test.js     # 📋 Planificado
├── contacts-flow.test.js  # 📋 Planificado
├── communities-flow.test.js # 📋 Planificado
└── files-flow.test.js     # 📋 Planificado
```

Esta configuración garantiza tests E2E robustos y mantenibles para validar la funcionalidad completa del backend hive.