# hive - Flujos de Usuarios y Permisos por Sección

## 👥 **Roles de Usuario**

| Rol | Descripción | Características |
|-----|-------------|-----------------|
| **Persona** | Usuario individual | Profesional independiente, empleado |
| **Empresa** | Organización comercial | Empresa privada, startup, corporación |
| **Parque Industrial** | Complejo industrial | Administrador de parque, facilitador |
| **Super Admin** | Administrador del sistema | Control total de la plataforma |

---

## 🔐 **1. Autenticación y Seguridad**

### **Acciones Disponibles por Rol**

| Acción | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Registro con email/password** | ✅ | ✅ | ✅ | ❌ |
| **Login con Google OAuth** | ✅ | ✅ | ✅ | ❌ |
| **Verificación de email** | ✅ | ✅ | ✅ | ✅ |
| **Recuperación de contraseña** | ✅ | ✅ | ✅ | ✅ |
| **Cambio de contraseña** | ✅ | ✅ | ✅ | ✅ |
| **Gestión de sesiones** | ✅ | ✅ | ✅ | ✅ |
| **Autenticación 2FA** | ✅ | ✅ | ✅ | ✅ |
| **Crear cuentas Super Admin** | ❌ | ❌ | ❌ | ✅ |

### **Flujo de Registro**

```
Usuario accede a registro
         ↓
Selecciona tipo de cuenta
    ↓      ↓      ↓
Persona Empresa Parque
    ↓      ↓      ↓
Datos   Datos   Datos
básicos empresa parque
    ↓      ↓      ↓
Verificación de email
         ↓
Cuenta activada
```

### **Validaciones Específicas**

| Campo | Persona | Empresa | Parque |
|-------|---------|---------|--------|
| **Nombre** | firstName + lastName | businessName | businessName |
| **Representante** | ❌ | ✅ Requerido | ✅ Requerido |
| **Documentos** | ❌ | logoFile + statuteFile | logoFile + statuteFile |
| **Ubicación** | Opcional | ✅ Requerido | ✅ Requerido |
| **Industria** | Opcional | ✅ Requerido | ✅ Requerido |

---

## 👤 **2. Gestión de Perfiles**

### **Acciones de Perfil por Rol**

| Acción | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Ver perfil propio** | ✅ | ✅ | ✅ | ✅ |
| **Editar información básica** | ✅ | ✅ | ✅ | ✅ |
| **Cambiar avatar** | ✅ | ✅ | ✅ | ✅ |
| **Cambiar banner** | ✅ | ✅ | ✅ | ✅ |
| **Gestionar bio** | ✅ | ✅ | ✅ | ✅ |
| **Configurar privacidad** | ✅ | ✅ | ✅ | ✅ |
| **Gestionar sectores industriales** | ✅ | ✅ | ✅ | ❌ |
| **Ver perfiles de otros** | ✅ | ✅ | ✅ | ✅ |
| **Acceder a datos completos** | Solo contactos | Solo contactos | Solo contactos | Todos |

### **Información Visible por Nivel de Privacidad**

| Información | Público | Solo Contactos | Privado |
|-------------|---------|----------------|---------|
| **Nombre completo** | ✅ | ✅ | ✅ |
| **Avatar** | ✅ | ✅ | ✅ |
| **Empresa/Organización** | ✅ | ✅ | ❌ |
| **Industria** | ✅ | ✅ | ❌ |
| **Ubicación** | ✅ | ✅ | ❌ |
| **Bio** | ✅ | ✅ | ❌ |
| **Email/Teléfono** | ❌ | ✅ | ❌ |
| **Posts privados** | ❌ | ✅ | ❌ |

---

## 📝 **3. Sistema de Posts**

### **Acciones de Contenido por Rol**

| Acción | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Crear posts públicos** | ✅ | ✅ | ✅ | ✅ |
| **Crear posts privados** | ✅ | ✅ | ✅ | ✅ |
| **Crear posts en comunidades** | ✅ | ✅ | ✅ | ✅ |
| **Subir imágenes** | ✅ | ✅ | ✅ | ✅ |
| **Editar posts propios** | ✅ | ✅ | ✅ | ✅ |
| **Eliminar posts propios** | ✅ | ✅ | ✅ | ✅ |
| **Comentar posts** | ✅ | ✅ | ✅ | ✅ |
| **Responder comentarios** | ✅ | ✅ | ✅ | ✅ |
| **Reaccionar (like, love, etc.)** | ✅ | ✅ | ✅ | ✅ |
| **Compartir posts** | ✅ | ✅ | ✅ | ✅ |
| **Moderar contenido** | ❌ | ❌ | ❌ | ✅ |
| **Eliminar posts de otros** | ❌ | ❌ | ❌ | ✅ |

### **Visibilidad de Posts**

| Visibilidad | Descripción | Quién Puede Ver |
|-------------|-------------|-----------------|
| **public** | Visible para todos | Todos los usuarios |
| **private** | Solo para contactos | Solo contactos confirmados |
| **connections** | Red de contactos | Contactos + contactos de contactos |
| **community** | Dentro de comunidad | Solo miembros de la comunidad |

### **Límites de Contenido**

| Tipo | Límite Caracteres | Archivos | Frecuencia |
|------|-------------------|----------|------------|
| **Post** | 5,000 | 1 imagen | 50/día |
| **Comentario** | 1,000 | ❌ | 200/día |
| **Reply** | 500 | ❌ | 300/día |

---

## 🔍 **4. Búsqueda y Descubrimiento**

### **Capacidades de Búsqueda por Rol**

| Funcionalidad | Persona | Empresa | Parque | Super Admin |
|---------------|---------|---------|--------|-------------|
| **Buscar usuarios** | ✅ | ✅ | ✅ | ✅ |
| **Filtrar por industria** | ✅ | ✅ | ✅ | ✅ |
| **Filtrar por ubicación** | ✅ | ✅ | ✅ | ✅ |
| **Filtrar por rol** | ✅ | ✅ | ✅ | ✅ |
| **Buscar posts** | ✅ | ✅ | ✅ | ✅ |
| **Buscar comunidades** | ✅ | ✅ | ✅ | ✅ |
| **Ver datos completos** | Solo contactos | Solo contactos | Solo contactos | Todos |
| **Exportar resultados** | ❌ | ❌ | ❌ | ✅ |
| **Búsqueda avanzada** | ❌ | ❌ | ❌ | ✅ |

### **Filtros Disponibles**

| Filtro | Opciones | Aplicable A |
|--------|----------|-------------|
| **Rol** | persona, empresa, parque_industrial | Usuarios |
| **Industria** | tecnología, manufactura, servicios, etc. | Usuarios |
| **Ubicación** | provincia, ciudad | Usuarios |
| **Estado** | activo, verificado | Usuarios |
| **Visibilidad** | public, private, connections | Posts |
| **Tipo** | pública, privada | Comunidades |

---

## 📊 **5. Dashboard y Analytics**

### **Métricas Disponibles por Rol**

| Métrica | Persona | Empresa | Parque | Super Admin |
|---------|---------|---------|--------|-------------|
| **Posts creados** | ✅ | ✅ | ✅ | ✅ |
| **Interacciones recibidas** | ✅ | ✅ | ✅ | ✅ |
| **Contactos totales** | ✅ | ✅ | ✅ | ✅ |
| **Comunidades activas** | ✅ | ✅ | ✅ | ✅ |
| **Perfil visto** | ✅ | ✅ | ✅ | ✅ |
| **Alcance de posts** | ✅ | ✅ | ✅ | ✅ |
| **Métricas de comunidades propias** | ❌ | ✅ | ✅ | ✅ |
| **Analytics de la plataforma** | ❌ | ❌ | ❌ | ✅ |
| **Reportes de usuarios** | ❌ | ❌ | ❌ | ✅ |
| **Métricas de monetización** | ❌ | ❌ | ❌ | ✅ |

### **Widgets del Dashboard**

| Widget | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Actividad reciente** | ✅ | ✅ | ✅ | ✅ |
| **Notificaciones** | ✅ | ✅ | ✅ | ✅ |
| **Sugerencias de contactos** | ✅ | ✅ | ✅ | ❌ |
| **Posts trending** | ✅ | ✅ | ✅ | ✅ |
| **Comunidades sugeridas** | ✅ | ✅ | ✅ | ❌ |
| **Estadísticas de engagement** | ✅ | ✅ | ✅ | ✅ |
| **Panel de moderación** | ❌ | ❌ | ❌ | ✅ |
| **Métricas del sistema** | ❌ | ❌ | ❌ | ✅ |

---

## 🤝 **6. Red de Contactos**

### **Gestión de Contactos por Rol**

| Acción | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Enviar solicitudes** | ✅ | ✅ | ✅ | ✅ |
| **Aceptar/rechazar solicitudes** | ✅ | ✅ | ✅ | ✅ |
| **Ver lista de contactos** | ✅ | ✅ | ✅ | ✅ |
| **Eliminar contactos** | ✅ | ✅ | ✅ | ✅ |
| **Bloquear usuarios** | ✅ | ✅ | ✅ | ✅ |
| **Ver sugerencias** | ✅ | ✅ | ✅ | ❌ |
| **Exportar contactos** | ❌ | ✅ | ✅ | ✅ |
| **Ver red completa de usuarios** | ❌ | ❌ | ❌ | ✅ |

### **Límites por Rol**

| Límite | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Contactos máximos** | 2,000 | 5,000 | 10,000 | Sin límite |
| **Solicitudes por día** | 20 | 50 | 100 | Sin límite |
| **Solicitudes pendientes** | 50 | 100 | 200 | Sin límite |

---

## 🏢 **7. Comunidades**

### **Gestión de Comunidades por Rol**

| Acción | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Ver comunidades públicas** | ✅ | ✅ | ✅ | ✅ |
| **Unirse a comunidades** | ✅ | ✅ | ✅ | ✅ |
| **Crear comunidades** | ❌ | ✅ | ✅ | ✅ |
| **Administrar comunidades propias** | ❌ | ✅ | ✅ | ✅ |
| **Moderar contenido** | ❌ | Solo propias | Solo propias | Todas |
| **Gestionar miembros** | ❌ | Solo propias | Solo propias | Todas |
| **Eliminar comunidades** | ❌ | Solo propias | Solo propias | Todas |
| **Ver estadísticas** | ❌ | Solo propias | Solo propias | Todas |

### **Roles en Comunidades**

| Rol en Comunidad | Permisos |
|------------------|----------|
| **Creator** | • Eliminar comunidad<br>• Gestionar admins<br>• Moderar contenido<br>• Configurar comunidad |
| **Admin** | • Gestionar miembros<br>• Moderar contenido<br>• Aprobar solicitudes |
| **Member** | • Crear posts<br>• Comentar<br>• Invitar usuarios |
| **Pending** | • Solo ver información básica |

### **Límites de Comunidades**

| Límite | Persona | Empresa | Parque | Super Admin |
|--------|---------|---------|--------|-------------|
| **Comunidades creadas** | 0 | 5 | 10 | Sin límite |
| **Comunidades unidas** | 20 | 50 | 100 | Sin límite |
| **Miembros por comunidad** | ❌ | 1,000 | 5,000 | Sin límite |

---

## 💬 **8. Chat & Notificaciones**

### **Funcionalidades de Comunicación**

| Funcionalidad | Persona | Empresa | Parque | Super Admin |
|---------------|---------|---------|--------|-------------|
| **Chat directo con contactos** | ✅ | ✅ | ✅ | ✅ |
| **Chat grupal en comunidades** | ✅ | ✅ | ✅ | ✅ |
| **Notificaciones en tiempo real** | ✅ | ✅ | ✅ | ✅ |
| **Notificaciones por email** | ✅ | ✅ | ✅ | ✅ |
| **Configurar preferencias** | ✅ | ✅ | ✅ | ✅ |
| **Historial de mensajes** | ✅ | ✅ | ✅ | ✅ |
| **Enviar archivos** | ✅ | ✅ | ✅ | ✅ |
| **Moderar chats** | ❌ | Solo comunidades propias | Solo comunidades propias | Todos |
| **Ver todos los chats** | ❌ | ❌ | ❌ | ✅ |

### **Tipos de Notificaciones**

| Tipo | Persona | Empresa | Parque | Super Admin |
|------|---------|---------|--------|-------------|
| **Nuevos contactos** | ✅ | ✅ | ✅ | ✅ |
| **Actividad en posts** | ✅ | ✅ | ✅ | ✅ |
| **Actividad en comunidades** | ✅ | ✅ | ✅ | ✅ |
| **Mensajes directos** | ✅ | ✅ | ✅ | ✅ |
| **Menciones** | ✅ | ✅ | ✅ | ✅ |
| **Alertas del sistema** | ✅ | ✅ | ✅ | ✅ |
| **Reportes de moderación** | ❌ | ❌ | ❌ | ✅ |

---

## 👑 **9. Rol Super Admin**

### **Capacidades Exclusivas**

| Funcionalidad | Descripción |
|---------------|-------------|
| **Gestión de usuarios** | Ver, editar, suspender, eliminar cualquier cuenta |
| **Moderación global** | Moderar contenido en toda la plataforma |
| **Gestión de comunidades** | Administrar todas las comunidades |
| **Analytics completos** | Acceso a todas las métricas del sistema |
| **Configuración del sistema** | Modificar parámetros globales |
| **Gestión de reportes** | Revisar y resolver reportes de usuarios |
| **Logs y auditoría** | Acceso completo a logs del sistema |
| **Gestión de anuncios** | Aprobar, rechazar, configurar publicidad |

### **Panel de Control Super Admin**

| Sección | Funcionalidades |
|---------|-----------------|
| **Dashboard** | Métricas generales, alertas, actividad |
| **Usuarios** | Búsqueda avanzada, gestión masiva |
| **Contenido** | Moderación, reportes, estadísticas |
| **Comunidades** | Supervisión, intervención, métricas |
| **Sistema** | Configuración, logs, mantenimiento |
| **Monetización** | Anuncios, facturación, reportes |

---

## 💰 **10. Anuncios y Monetización**

### **Acceso a Funcionalidades Publicitarias**

| Funcionalidad | Persona | Empresa | Parque | Super Admin |
|---------------|---------|---------|--------|-------------|
| **Ver anuncios** | ✅ | ✅ | ✅ | ✅ |
| **Crear campañas** | ❌ | ✅ | ✅ | ✅ |
| **Gestionar anuncios** | ❌ | ✅ | ✅ | ✅ |
| **Ver métricas de campaña** | ❌ | ✅ | ✅ | ✅ |
| **Configurar presupuesto** | ❌ | ✅ | ✅ | ✅ |
| **Segmentación avanzada** | ❌ | ✅ | ✅ | ✅ |
| **Aprobar/rechazar anuncios** | ❌ | ❌ | ❌ | ✅ |
| **Configurar tarifas** | ❌ | ❌ | ❌ | ✅ |
| **Reportes de ingresos** | ❌ | ❌ | ❌ | ✅ |

### **Tipos de Anuncios por Rol**

| Tipo de Anuncio | Empresa | Parque | Descripción |
|-----------------|---------|--------|-------------|
| **Post promocionado** | ✅ | ✅ | Promocionar posts existentes |
| **Banner display** | ✅ | ✅ | Banners en feed y perfiles |
| **Anuncio de empleo** | ✅ | ✅ | Ofertas laborales destacadas |
| **Evento promocionado** | ✅ | ✅ | Promocionar eventos |
| **Producto/servicio** | ✅ | ❌ | Promocionar productos |
| **Espacios disponibles** | ❌ | ✅ | Promocionar espacios en parque |

---

## 🔄 **Flujos de Usuario Principales**

### **Flujo de Nuevo Usuario**
```
Registro → Verificación Email → Completar Perfil → Buscar Contactos → Unirse a Comunidades → Crear Contenido
```

### **Flujo de Empresa**
```
Registro → Verificación → Perfil Empresarial → Crear Comunidad → Invitar Contactos → Publicar Contenido → Crear Anuncios
```

### **Flujo de Networking**
```
Buscar Usuarios → Enviar Solicitudes → Conectar → Interactuar → Colaborar → Generar Oportunidades
```

### **Flujo de Comunidad**
```
Descubrir → Solicitar Unirse → Participar → Crear Contenido → Moderar (si es admin) → Crecer Red
```

Esta documentación establece claramente qué puede hacer cada tipo de usuario en cada sección de hive, facilitando el desarrollo y la experiencia de usuario.