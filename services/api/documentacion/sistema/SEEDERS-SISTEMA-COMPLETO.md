# 🌱 hive - Sistema Completo de Seeders

## 📋 **Índice**
- [Arquitectura de Seeders](#-arquitectura-de-seeders)
- [Reglas Obligatorias](#-reglas-obligatorias)
- [Orden de Dependencias](#-orden-de-dependencias)
- [Seeders Implementados](#-seeders-implementados)
- [Datos de Demostración](#-datos-de-demostración)
- [Comandos y Uso](#-comandos-y-uso)
- [Validación y Testing](#-validación-y-testing)
- [Troubleshooting](#-troubleshooting)

---

## 🏗️ **Arquitectura de Seeders**

### **Concepto General**
Los seeders de hive proporcionan datos de demostración realistas y seguros para:
- **Desarrollo local**: Datos consistentes para todos los desarrolladores
- **Testing**: Datos predecibles para pruebas automatizadas
- **Demos**: Escenarios completos para presentaciones
- **QA**: Datos de prueba para validación manual

### **Principios de Diseño**
- ✅ **Seguridad**: Solo eliminar registros específicos creados por seeders
- ✅ **Consistencia**: Datos realistas que reflejan casos de uso reales
- ✅ **Dependencias**: Orden estricto respetando relaciones de BD
- ✅ **Reversibilidad**: Rollback seguro sin afectar datos de producción
- ✅ **Escalabilidad**: Datos suficientes para probar performance

---

## 🚨 **Reglas Obligatorias**

### **1. Eliminación Segura (CRÍTICO)**
```javascript
// ✅ CORRECTO - Eliminar solo registros específicos
async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('table_name', {
        id: [
            'specific-uuid-1',
            'specific-uuid-2',
            'specific-uuid-3'
        ]
    }, {});
}

// ❌ PROHIBIDO - NUNCA eliminar todos los registros
async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('table_name', null, {}); // MAL
    await queryInterface.bulkDelete('table_name', {}, {}); // MAL
}
```

### **2. Numeración Secuencial**
```bash
# ✅ Verificar numeración antes de crear nuevo seeder
ls src/database/seeders/ | sort

# Formato obligatorio: YYYYMMDDHHMMSS-demo-[entity].cjs
20250814100001-demo-roles.cjs
20250814100002-demo-users.cjs
20250814100003-demo-business-profiles.cjs
# ... continuar secuencialmente
```

### **3. IDs Específicos**
```javascript
// ✅ CORRECTO - IDs específicos para tracking
{
    id: '550e8400-e29b-41d4-a716-446655440001', // ID específico
    email: 'juan.perez@example.com',
    // ... otros campos
}

// ❌ PROHIBIDO - IDs generados automáticamente
{
    // id: generado automáticamente - NO HACER
    email: 'juan.perez@example.com',
}
```

### **4. Timestamps Obligatorios**
```javascript
// ✅ CORRECTO - Timestamps explícitos
{
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'user@example.com',
    created_at: new Date(),
    updated_at: new Date()
}
```

---

## 📊 **Orden de Dependencias**

### **Secuencia Obligatoria**
```
1. 20250814100001-demo-roles.cjs                    # Base del sistema
2. 20250814100002-demo-users.cjs                    # Depende de roles
3. 20250814100003-demo-business-profiles.cjs        # Depende de users
4. 20250814100004-demo-posts.cjs                    # Depende de users
5. 20250814100005-demo-comments.cjs                 # Depende de posts
6. 20250814100006-demo-reactions.cjs                # Depende de posts
7. 20250814100007-demo-replies.cjs                  # Depende de comments
8. 20250814100008-demo-reply-reactions.cjs          # Depende de replies
9. 20250825000001-demo-contact-requests.cjs         # Depende de users
10. 20250825000002-demo-contacts.cjs                # Depende de requests
11. 20250901000001-demo-shares.cjs                  # Depende de posts
12. 20250902000001-demo-communities.cjs             # Depende de users
13. 20250902000002-demo-community-requests.cjs      # Depende de communities
14. 20250902000003-demo-community-invitations.cjs   # Depende de communities
15. 20250908160004-demo-community-admins.cjs        # Depende de communities
16. 20250902000004-demo-complex-user-scenario.cjs   # Escenario completo
```

### **Matriz de Dependencias**
```
roles → users → business_profiles
users → posts → comments → replies
posts → reactions
replies → reply_reactions
users → contact_requests → contacts
posts → shares
users → communities → community_requests
communities → community_invitations
communities → community_admins
```

---

## 🗄️ **Seeders Implementados**

### **1. Roles Base (20250814100001)**
```javascript
// 4 roles del sistema hive
const roles = [
    { id: 1, key: 'persona', name: 'Persona', description: 'Usuario individual' },
    { id: 2, key: 'empresa', name: 'Empresa', description: 'Entidad comercial' },
    { id: 3, key: 'parque_industrial', name: 'Parque Industrial', description: 'Parque industrial' },
    { id: 4, key: 'super_admin', name: 'Super Admin', description: 'Administrador del sistema' }
];
```

### **2. Usuarios Diversos (20250814100002)**
```javascript
// 8 usuarios representativos
const users = [
    // Personas (4)
    { id: '550e8400-e29b-41d4-a716-446655440001', email: 'juan.perez@example.com', role: 'persona' },
    { id: '550e8400-e29b-41d4-a716-446655440002', email: 'maria.gonzalez@example.com', role: 'persona' },
    { id: '550e8400-e29b-41d4-a716-446655440003', email: 'carlos.rodriguez@example.com', role: 'persona' },
    { id: '550e8400-e29b-41d4-a716-446655440004', email: 'ana.martinez@example.com', role: 'persona' },
    
    // Empresas (3)
    { id: '550e8400-e29b-41d4-a716-446655440005', email: 'contacto@techcorp.com', role: 'empresa' },
    { id: '550e8400-e29b-41d4-a716-446655440006', email: 'info@innovatech.com', role: 'empresa' },
    { id: '550e8400-e29b-41d4-a716-446655440007', email: 'admin@metalurgica.com', role: 'empresa' },
    
    // Parque Industrial (1)
    { id: '550e8400-e29b-41d4-a716-446655440008', email: 'admin@parquetecnologico.com', role: 'parque_industrial' }
];
```

### **3. Perfiles Empresariales (20250814100003)**
```javascript
// 4 perfiles empresariales completos
const businessProfiles = [
    {
        id: '550e8400-e29b-41d4-a716-446655440101',
        user_id: '550e8400-e29b-41d4-a716-446655440005', // TechCorp SA
        representative: 'Roberto Silva',
        province: 'Buenos Aires',
        locality: 'CABA',
        address: 'Av. Corrientes 1234, Piso 5',
        industry: 'Tecnología',
        linkedin_url: 'https://linkedin.com/company/techcorp',
        website_url: 'https://techcorp.com',
        employees_count: 50,
        bio: 'Empresa líder en desarrollo de software empresarial'
    }
    // ... más perfiles
];
```

### **4. Posts Variados (20250814100004)**
```javascript
// 12 posts con diferentes tipos de contenido
const posts = [
    // Posts de personas
    {
        id: '550e8400-e29b-41d4-a716-446655440201',
        user_id: '550e8400-e29b-41d4-a716-446655440001', // Juan Pérez
        content: '¡Excelente conferencia sobre IA en la industria! Aprendí mucho sobre automatización.',
        visibility: 'public'
    },
    
    // Posts de empresas
    {
        id: '550e8400-e29b-41d4-a716-446655440202',
        user_id: '550e8400-e29b-41d4-a716-446655440005', // TechCorp
        content: 'Estamos buscando desarrolladores Full Stack para unirse a nuestro equipo. ¡Excelente ambiente de trabajo!',
        visibility: 'public'
    },
    
    // Posts con media
    {
        id: '550e8400-e29b-41d4-a716-446655440203',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // María González
        content: 'Nueva línea de producción instalada en nuestra planta. #Industria40',
        media_url: 'https://hive-bucket.s3.amazonaws.com/posts/demo-factory.jpg',
        visibility: 'public'
    }
    // ... más posts
];
```

### **5. Sistema Social Completo**
```javascript
// Comments (20250814100005) - 18 comentarios
// Reactions (20250814100006) - 25 reacciones variadas
// Replies (20250814100007) - 12 respuestas anidadas
// Reply Reactions (20250814100008) - 15 reacciones en replies
```

### **6. Red de Contactos (20250825000001-002)**
```javascript
// Contact Requests - 8 solicitudes en diferentes estados
const contactRequests = [
    {
        id: '550e8400-e29b-41d4-a716-446655440401',
        sender_id: '550e8400-e29b-41d4-a716-446655440001', // Juan
        receiver_id: '550e8400-e29b-41d4-a716-446655440002', // María
        status: 'accepted',
        message: 'Me gustaría conectar contigo para colaborar en proyectos'
    }
    // ... más solicitudes
];

// Contacts - 6 conexiones bidireccionales (12 registros)
```

### **7. Sistema de Shares (20250901000001)**
```javascript
// 6 shares con comentarios adicionales
const shares = [
    {
        id: '550e8400-e29b-41d4-a716-446655440501',
        user_id: '550e8400-e29b-41d4-a716-446655440002', // María
        post_id: '550e8400-e29b-41d4-a716-446655440201', // Post de Juan
        content: 'Totalmente de acuerdo. La IA está revolucionando nuestra industria.',
        visibility: 'public'
    }
    // ... más shares
];
```

### **8. Sistema de Comunidades (20250902000001-004)**
```javascript
// Communities - 4 comunidades por sector
const communities = [
    {
        id: '550e8400-e29b-41d4-a716-446655440601',
        name: 'Tecnología Argentina',
        bio: 'Comunidad de profesionales y empresas del sector tecnológico',
        sector: 'Tecnología',
        creator_id: '550e8400-e29b-41d4-a716-446655440005' // TechCorp
    }
    // ... más comunidades
];

// Community Requests - 8 solicitudes
// Community Invitations - 4 invitaciones
// Community Admins - 3 administradores
```

### **9. Escenario Complejo (20250902000004)**
```javascript
// Escenario realista: Usuario activo con múltiples interacciones
// - Posts propios y compartidos
// - Comentarios y respuestas
// - Red de contactos establecida
// - Miembro de múltiples comunidades
// - Reacciones diversas
```

---

## 📊 **Datos de Demostración**

### **Estadísticas del Sistema**
```
👥 Usuarios: 8 (4 personas, 3 empresas, 1 parque)
🏢 Perfiles empresariales: 4
💬 Posts: 12 (variedad de contenido)
💭 Comentarios: 18 (conversaciones realistas)
😍 Reacciones: 25 (distribución natural)
💬 Replies: 12 (conversaciones anidadas)
😊 Reply Reactions: 15
🤝 Solicitudes de contacto: 8
👫 Conexiones: 6 bidireccionales (12 registros)
🔄 Shares: 6 (con comentarios adicionales)
🏢 Comunidades: 4 (por sector)
📝 Solicitudes comunidad: 8
📧 Invitaciones: 4
👑 Administradores: 3
```

### **Distribución por Roles**
```
Personas (4):
- Juan Pérez (Desarrollador, Buenos Aires)
- María González (Ingeniera Industrial, Córdoba)
- Carlos Rodríguez (Consultor, Santa Fe)
- Ana Martínez (Project Manager, Mendoza)

Empresas (3):
- TechCorp SA (Tecnología, 50 empleados)
- InnovaTech SRL (Innovación, 25 empleados)
- Metalúrgica del Sur SA (Metalurgia, 100 empleados)

Parques (1):
- Parque Tecnológico Rosario (Administración)
```

### **Sectores Representados**
```
🔧 Tecnología: 40% (usuarios y comunidades)
🏭 Industria: 30% (metalurgia, manufactura)
💡 Innovación: 20% (I+D, startups)
🏢 Servicios: 10% (consultoría, gestión)
```

### **Tipos de Contenido**
```
📝 Posts de texto: 60%
🖼️ Posts con media: 25%
🔄 Shares con comentario: 15%

Visibilidad:
- Público: 80%
- Conexiones: 15%
- Privado: 5%
```

---

## 🚀 **Comandos y Uso**

### **Scripts Disponibles**
```json
{
  "db:seed": "sequelize-cli db:seed:all",
  "db:seed:undo": "sequelize-cli db:seed:undo:all",
  "db:seed:specific": "sequelize-cli db:seed --seed",
  "db:seed:undo:specific": "sequelize-cli db:seed:undo --seed"
}
```

### **Comandos Básicos**
```bash
# Poblar todos los seeders (orden automático)
npm run db:seed

# Rollback seguro de todos los seeders
npm run db:seed:undo

# Seeder específico
npm run db:seed:specific 20250814100001-demo-roles.cjs

# Rollback específico
npm run db:seed:undo:specific 20250814100001-demo-roles.cjs
```

### **Comandos Avanzados**
```bash
# Solo seeders básicos (usuarios y roles)
sequelize-cli db:seed --seed 20250814100001-demo-roles.cjs
sequelize-cli db:seed --seed 20250814100002-demo-users.cjs
sequelize-cli db:seed --seed 20250814100003-demo-business-profiles.cjs

# Solo sistema social
sequelize-cli db:seed --seed 20250814100004-demo-posts.cjs
sequelize-cli db:seed --seed 20250814100005-demo-comments.cjs
sequelize-cli db:seed --seed 20250814100006-demo-reactions.cjs

# Solo sistema de contactos
sequelize-cli db:seed --seed 20250825000001-demo-contact-requests.cjs
sequelize-cli db:seed --seed 20250825000002-demo-contacts.cjs

# Solo comunidades
sequelize-cli db:seed --seed 20250902000001-demo-communities.cjs
sequelize-cli db:seed --seed 20250902000002-demo-community-requests.cjs
```

### **Flujo de Desarrollo**
```bash
# 1. Reset completo de BD
npm run db:drop
npm run db:create
npm run db:migrate

# 2. Poblar datos de demostración
npm run db:seed

# 3. Verificar datos
npm run test:integration

# 4. Si necesitas limpiar
npm run db:seed:undo
```

---

## ✅ **Validación y Testing**

### **Checklist Pre-Commit**
```bash
# 1. Verificar que no hay eliminaciones peligrosas
grep -r "bulkDelete.*null\|bulkDelete.*{}" src/database/seeders/

# 2. Verificar numeración secuencial
ls src/database/seeders/ | sort

# 3. Ejecutar seeders
npm run db:seed

# 4. Verificar datos en BD
npm run test:seeders

# 5. Rollback seguro
npm run db:seed:undo
```

### **Tests de Seeders**
```javascript
// tests/seeders/seeders.test.js
describe('Seeders System', () => {
    beforeEach(async () => {
        await sequelize.query('TRUNCATE TABLE users CASCADE');
        await sequelize.query('TRUNCATE TABLE roles CASCADE');
    });

    it('should seed all data successfully', async () => {
        // Ejecutar todos los seeders
        await execSync('npm run db:seed');

        // Verificar datos
        const users = await User.findAll();
        const posts = await Post.findAll();
        const communities = await Community.findAll();

        expect(users).toHaveLength(8);
        expect(posts).toHaveLength(12);
        expect(communities).toHaveLength(4);
    });

    it('should rollback safely', async () => {
        // Poblar datos
        await execSync('npm run db:seed');

        // Rollback
        await execSync('npm run db:seed:undo');

        // Verificar que solo se eliminaron datos de seeders
        const users = await User.findAll();
        expect(users).toHaveLength(0);
    });
});
```

### **Validación de Integridad**
```javascript
// tests/seeders/integrity.test.js
describe('Data Integrity', () => {
    beforeAll(async () => {
        await execSync('npm run db:seed');
    });

    it('should have valid foreign key relationships', async () => {
        // Verificar que todos los posts tienen usuarios válidos
        const posts = await Post.findAll({ include: [{ model: User, as: 'author' }] });
        posts.forEach(post => {
            expect(post.author).toBeDefined();
        });

        // Verificar que todos los comentarios tienen posts válidos
        const comments = await Comment.findAll({ include: [{ model: Post, as: 'post' }] });
        comments.forEach(comment => {
            expect(comment.post).toBeDefined();
        });
    });

    it('should have realistic data distribution', async () => {
        const users = await User.findAll({ include: [{ model: Role, as: 'role' }] });
        
        const personas = users.filter(u => u.role.key === 'persona');
        const empresas = users.filter(u => u.role.key === 'empresa');
        
        expect(personas).toHaveLength(4);
        expect(empresas).toHaveLength(3);
    });
});
```

---

## 🔧 **Troubleshooting**

### **Errores Comunes**

#### **1. Error de Dependencias**
```bash
# Error: Foreign key constraint fails
# Solución: Verificar orden de seeders
ls src/database/seeders/ | sort
```

#### **2. IDs Duplicados**
```bash
# Error: Duplicate entry for key 'PRIMARY'
# Solución: Verificar que IDs sean únicos
grep -r "550e8400-e29b-41d4-a716-446655440001" src/database/seeders/
```

#### **3. Rollback Fallido**
```bash
# Error: Cannot delete referenced rows
# Solución: Rollback en orden inverso
npm run db:seed:undo:specific 20250902000004-demo-complex-user-scenario.cjs
npm run db:seed:undo:specific 20250902000003-demo-community-invitations.cjs
# ... continuar en orden inverso
```

### **Comandos de Diagnóstico**
```bash
# Ver estado de seeders
sequelize-cli db:seed:status

# Verificar datos en BD
psql -d hive_development -c "SELECT COUNT(*) FROM users;"
psql -d hive_development -c "SELECT COUNT(*) FROM posts;"
psql -d hive_development -c "SELECT COUNT(*) FROM communities;"

# Verificar integridad referencial
psql -d hive_development -c "
SELECT 
    p.id, p.content, u.email 
FROM posts p 
LEFT JOIN users u ON p.user_id = u.id 
WHERE u.id IS NULL;
"
```

### **Reset Completo**
```bash
# Si algo sale mal, reset completo
npm run db:drop
npm run db:create
npm run db:migrate
npm run db:seed
```

---

## 📈 **Métricas y Monitoreo**

### **KPIs de Seeders**
- ✅ **Tiempo de ejecución**: < 30 segundos para todos los seeders
- ✅ **Integridad**: 0 errores de foreign key
- ✅ **Cobertura**: 100% de tablas principales pobladas
- ✅ **Realismo**: Datos que reflejan casos de uso reales

### **Logs de Ejecución**
```javascript
// utils/seederLogger.js
export const logSeederExecution = (seederName, action, duration, recordCount) => {
    const logEntry = {
        timestamp: new Date().toISOString(),
        seeder: seederName,
        action, // 'up' o 'down'
        duration: `${duration}ms`,
        recordCount,
        type: 'SEEDER_EXECUTION'
    };
    
    console.log(JSON.stringify(logEntry));
};

// Uso en seeders
const startTime = Date.now();
await queryInterface.bulkInsert('users', users);
const duration = Date.now() - startTime;
logSeederExecution('demo-users', 'up', duration, users.length);
```

---

## 🚀 **Roadmap de Seeders**

### **Próximas Mejoras**
- [ ] **Seeders por ambiente**: Diferentes datos para dev/staging/demo
- [ ] **Seeders incrementales**: Agregar datos sin recrear todo
- [ ] **Seeders de performance**: Datos masivos para testing de carga
- [ ] **Seeders de localización**: Datos específicos por región
- [ ] **Seeders de A/B testing**: Diferentes escenarios para experimentos

### **Automatización**
- [ ] **CI/CD integration**: Seeders automáticos en deploy
- [ ] **Health checks**: Validación automática post-seeding
- [ ] **Backup/Restore**: Snapshots de datos de demostración
- [ ] **Monitoring**: Alertas si seeders fallan

---

**Total del Sistema:** 16 seeders, 100+ registros, datos realistas para desarrollo, testing y demos completos del ecosistema hive.