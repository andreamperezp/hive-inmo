# 🚀 Guía Rápida de Inicio - APIA Backend

## 👋 Bienvenido al Equipo

Esta guía te ayudará a configurar tu entorno de desarrollo y entender la estructura del proyecto en menos de 30 minutos.

---

## 📋 Requisitos Previos

### Software Necesario
- **Node.js** 18+ ([Descargar](https://nodejs.org/))
- **PostgreSQL** 14+ ([Descargar](https://www.postgresql.org/download/))
- **Git** ([Descargar](https://git-scm.com/downloads))
- **Postman** (opcional, recomendado) ([Descargar](https://www.postman.com/downloads/))

### Cuentas Necesarias
- **AWS S3**: Para almacenamiento de archivos
- **SendGrid**: Para envío de emails
- **MercadoPago**: Para procesamiento de pagos
- **Google OAuth**: Para autenticación social

---

## ⚙️ Configuración Inicial

### 1. Clonar el Repositorio
```bash
git clone git@srv674661.hstgr.cloud:delsud/apia/apia-social-back.git
cd apia-social-back
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Configurar Variables de Entorno
```bash
# Copiar archivo de ejemplo
cp .env.example .env

# Editar .env con tus credenciales
nano .env
```

#### Variables Obligatorias
```env
# Base de datos
DB_NAME=apia_social
DB_USER=postgres
DB_PASSWORD=tu_password
DB_HOST=localhost
DB_PORT=5432

# JWT
SECRET_JWT_KEY=tu_secret_key_muy_segura

# AWS S3
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=tu_bucket

# SendGrid
SENDGRID_API_KEY=tu_api_key
SENDGRID_FROM_EMAIL=noreply@apia.com

# MercadoPago
MP_ACCESS_TOKEN=tu_access_token

# URLs
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001

# Google OAuth
GOOGLE_CLIENT_ID=tu_client_id
GOOGLE_CLIENT_SECRET=tu_client_secret
```

### 4. Crear Base de Datos
```bash
# Conectar a PostgreSQL
psql -U postgres

# Crear base de datos
CREATE DATABASE apia_social;

# Salir
\q
```

### 5. Ejecutar Migraciones
```bash
npm run migrate
```

### 6. Poblar Datos de Demostración
```bash
npm run seeders
```

### 7. Iniciar Servidor
```bash
# Modo desarrollo (con hot reload)
npm run dev

# Modo producción
npm start
```

El servidor estará disponible en `http://localhost:3001`

---

## 📁 Estructura del Proyecto

### Carpetas Principales
```
apia-social-back/
├── src/
│   ├── app/                    # Código de la aplicación
│   │   ├── config/            # Configuraciones
│   │   ├── controllers/       # Controladores HTTP
│   │   ├── services/          # Lógica de negocio
│   │   ├── middlewares/       # Middleware personalizado
│   │   ├── routes/            # Definición de rutas
│   │   ├── validators/        # Validaciones
│   │   ├── utils/             # Utilidades
│   │   ├── mails/             # Templates de email
│   │   └── jobs/              # Jobs programados
│   └── database/              # Base de datos
│       ├── models/            # Modelos Sequelize
│       ├── migrations/        # Migraciones
│       ├── seeders/           # Datos de prueba
│       └── manager.js         # Database Manager
├── tests/                     # Tests
│   ├── unit/                  # Tests unitarios
│   ├── integration/           # Tests de integración
│   └── e2e/                   # Tests end-to-end
├── documentacion/             # Documentación completa
├── scripts/                   # Scripts de utilidad
├── .env                       # Variables de entorno
├── server.js                  # Punto de entrada
└── package.json               # Dependencias
```

### Archivos Importantes
- **server.js**: Punto de entrada de la aplicación
- **src/app/index.js**: Configuración de Express
- **src/database/manager.js**: Gestión centralizada de modelos
- **src/database/connection.js**: Conexión a PostgreSQL

---

## 🎯 Flujo de Trabajo

### 1. Crear Nueva Funcionalidad

#### Paso 1: Crear Modelo (si es necesario)
```bash
# Crear migración
npx sequelize-cli migration:generate --name create-nueva-tabla

# Editar archivo en src/database/migrations/
# Ejecutar migración
npm run migrate
```

#### Paso 2: Crear Service
```javascript
// src/app/services/nuevaFuncionalidadService.js
import dbManager from '../../database/manager.js';
const { NuevoModelo } = dbManager.models;

class NuevaFuncionalidadService {
    async crear(data) {
        // Lógica de negocio
        return await NuevoModelo.create(data);
    }
}

export default new NuevaFuncionalidadService();
```

#### Paso 3: Crear Controller
```javascript
// src/app/controllers/nuevaFuncionalidadController.js
import { asyncHandler } from '../utils/errorHandler.js';
import nuevaFuncionalidadService from '../services/nuevaFuncionalidadService.js';

class NuevaFuncionalidadController {
    crear = asyncHandler(async (req, res) => {
        const resultado = await nuevaFuncionalidadService.crear(req.body);
        res.status(201).json(resultado);
    });
}

export default new NuevaFuncionalidadController();
```

#### Paso 4: Crear Validator
```javascript
// src/app/validators/nuevaFuncionalidadValidators.js
import { createValidationError } from './baseValidator.js';

export const validateCrear = (req, res, next) => {
    const errors = [];
    
    if (!req.body.campo) {
        errors.push('Campo es requerido');
    }
    
    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    
    next();
};
```

#### Paso 5: Crear Routes
```javascript
// src/app/routes/nuevaFuncionalidadRoutes.js
import { Router } from 'express';
import controller from '../controllers/nuevaFuncionalidadController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { validateCrear } from '../validators/nuevaFuncionalidadValidators.js';

const router = Router();

router.post('/', authenticateToken, validateCrear, controller.crear);

export default router;
```

#### Paso 6: Registrar Routes
```javascript
// src/app/routes/index.js
import nuevaFuncionalidadRoutes from './nuevaFuncionalidadRoutes.js';

// Agregar en la función setupRoutes
app.use(`${baseUrl}/nueva-funcionalidad`, nuevaFuncionalidadRoutes);
```

#### Paso 7: Crear Tests
```javascript
// tests/unit/services/nuevaFuncionalidadService.test.js
describe('NuevaFuncionalidadService', () => {
    test('debe crear correctamente', async () => {
        // Test implementation
    });
});
```

#### Paso 8: Actualizar Documentación
- Actualizar documento de sistema correspondiente
- Actualizar CHANGELOG.md
- Actualizar Postman collection

### 2. Ejecutar Tests
```bash
# Todos los tests
npm test

# Tests específicos
npm run test:unit
npm run test:integration
npm run test:e2e

# Con coverage
npm run test:coverage
```

### 3. Hacer Commit
```bash
# Verificar que tests pasen
npm test

# Agregar cambios
git add .

# Commit con mensaje descriptivo
git commit -m "feat: agregar nueva funcionalidad"

# Push
git push origin tu-rama
```

---

## 🔧 Comandos Útiles

### Servidor
```bash
npm run dev          # Desarrollo con hot reload
npm start            # Producción
```

### Base de Datos
```bash
npm run migrate                  # Ejecutar migraciones
npm run migrate:rollback         # Revertir última migración
npm run migrate:rollback:all     # Revertir todas las migraciones

npm run seeders                  # Ejecutar seeders
npm run seeders:rollback         # Revertir último seeder
npm run seeders:rollback:all     # Revertir todos los seeders

npm run db:fresh                 # Migrar y poblar
npm run db:reset                 # Reset completo
```

### Scripts Personalizados
```bash
npm run seed:all      # Poblar todos los datos
npm run seed:roles    # Solo roles
npm run seed:admin    # Solo admin
npm run seed:plans    # Solo planes
```

### Testing
```bash
npm test                    # Todos los tests
npm run test:unit           # Tests unitarios
npm run test:integration    # Tests de integración
npm run test:e2e            # Tests end-to-end
npm run test:coverage       # Con coverage
npm run test:watch          # Modo watch
```

### Versionado
```bash
npm run version:patch    # Incrementar patch (1.0.0 → 1.0.1)
npm run version:minor    # Incrementar minor (1.0.0 → 1.1.0)
npm run version:major    # Incrementar major (1.0.0 → 2.0.0)
```

---

## 📚 Recursos de Aprendizaje

### Documentación Esencial
1. **[README Principal](./README.md)** - Visión general
2. **[Índice Maestro](./INDICE-MAESTRO.md)** - Navegación completa
3. **[Resumen Ejecutivo](./RESUMEN-EJECUTIVO.md)** - Estado actual
4. **[Architecture](./sistema/ARCHITECTURE.md)** - Arquitectura del sistema

### Reglas de Backend (`.amazonq/rules/backend/`)
- **architecture.md** - Patrones arquitectónicos
- **api-design.md** - Diseño de API
- **database.md** - Base de datos
- **validation.md** - Validaciones
- **timestamps.md** - Timestamps (CRÍTICO)

### Flujos de Usuario (`flujos/`)
- **autenticacion.md** - Login, registro
- **perfiles.md** - Gestión de perfiles
- **posts.md** - Sistema social
- **contactos.md** - Red de contactos
- **comunidades.md** - Comunidades

### Postman Collections
- `1. APIA Social Backend.postman_collection.json`
- `2. APIA Social Backend (Super Admin).postman_collection.json`

---

## 🎓 Conceptos Clave

### Patrones Arquitectónicos
- **Controller-Service Pattern**: Separación de responsabilidades
- **Database Manager**: Gestión centralizada de modelos
- **Response Formatters**: Respuestas consistentes
- **AsyncHandler**: Manejo de errores centralizado

### Convenciones
- **ES Modules**: Usar `import/export` siempre
- **Timestamps**: SIEMPRE `snake_case` (created_at, updated_at)
- **Comentarios**: En español
- **Código**: Variables y funciones en inglés
- **Errores técnicos**: En inglés
- **Validaciones UI**: En español

### Reglas Obligatorias
- ✅ Actualizar CHANGELOG.md en cada cambio
- ✅ Crear tests para nueva funcionalidad
- ✅ Usar formatters centralizados
- ✅ Validar con validators manuales
- ✅ Documentar endpoints nuevos
- ✅ Usar Database Manager
- ✅ Timestamps en snake_case

---

## 🐛 Troubleshooting

### Problema: Error de conexión a BD
```bash
# Verificar que PostgreSQL esté corriendo
sudo service postgresql status

# Verificar credenciales en .env
cat .env | grep DB_
```

### Problema: Migraciones fallan
```bash
# Revertir todas las migraciones
npm run migrate:rollback:all

# Ejecutar de nuevo
npm run migrate
```

### Problema: Tests fallan
```bash
# Limpiar caché de Jest
npm test -- --clearCache

# Ejecutar tests específicos
npm run test:unit -- --verbose
```

### Problema: Puerto en uso
```bash
# Cambiar puerto en .env
PORT=3002

# O matar proceso en puerto 3001
lsof -ti:3001 | xargs kill -9
```

---

## 💡 Tips y Mejores Prácticas

### Desarrollo
- Usa `npm run dev` para hot reload
- Revisa logs en consola para debugging
- Usa Postman para probar endpoints
- Ejecuta tests antes de commit

### Base de Datos
- Siempre crea migraciones para cambios de esquema
- Usa seeders para datos de prueba
- Mantén modelos sincronizados con migraciones

### Código
- Sigue los patrones establecidos
- Reutiliza código existente
- Comenta código complejo
- Usa formatters centralizados

### Git
- Commits descriptivos en español
- Una funcionalidad por commit
- Tests pasando antes de push
- Actualizar CHANGELOG.md

---

¡Bienvenido al equipo! 🎉

*Guía actualizada: Enero 2025*
