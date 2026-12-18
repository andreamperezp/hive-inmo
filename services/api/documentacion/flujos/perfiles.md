# 👤 APIA Social - Flujos de Usuario: Perfiles

## 📋 Índice de Flujos

1. [Visualización de Perfil](#1-visualización-de-perfil)
2. [Edición de Perfil Personal](#2-edición-de-perfil-personal)
3. [Gestión de Avatar](#3-gestión-de-avatar)
4. [Perfil de Empresa](#4-perfil-de-empresa)
5. [Búsqueda de Perfiles](#5-búsqueda-de-perfiles)
6. [Configuración de Privacidad](#6-configuración-de-privacidad)

---

## 1. 👁️ Visualización de Perfil

### **Flujo A: Ver Perfil Propio**

```
Usuario → GET /api/v1/profile/me
```

**Pasos del flujo:**
1. **Usuario accede** a "Mi perfil"
2. **Sistema retorna** datos completos del perfil:
   - Información personal
   - Estadísticas de actividad
   - Posts recientes
   - Configuración de privacidad
3. **UI muestra** opciones de edición
4. **Usuario puede** navegar a configuración

**Datos mostrados:**
- Información básica (nombre, email, ubicación)
- Bio/descripción personal
- Avatar y fecha de registro
- Contadores (posts, contactos, seguidores)
- Posts recientes del usuario

### **Flujo B: Ver Perfil de Otro Usuario**

```
Usuario → GET /api/v1/profile/:userId
```

**Pasos del flujo:**
1. **Usuario visita** perfil de otro usuario
2. **Sistema verifica** permisos de visualización
3. **Sistema determina** nivel de acceso:
   - Contacto confirmado: Acceso completo
   - No contacto: Solo información pública
4. **Sistema retorna** datos según permisos
5. **UI muestra** opciones de interacción:
   - Botón de conectar/estado de conexión
   - Posts públicos
   - Información de contacto (si es contacto)

**Niveles de visibilidad:**
- **Público**: Nombre, avatar, bio, posts públicos
- **Contactos**: + información de contacto, posts privados
- **Propio**: + configuración, estadísticas completas

---

## 2. ✏️ Edición de Perfil Personal

### **Flujo Principal: Actualizar Información Personal**

```
Usuario → PUT /api/v1/profile/me
```

**Pasos del flujo:**
1. **Usuario accede** a "Editar perfil"
2. **Sistema carga** formulario con datos actuales
3. **Usuario modifica** campos editables:
   - Nombre y apellido
   - Bio/descripción (máx 500 caracteres)
   - Ubicación (provincia/ciudad)
   - Información de contacto
4. **Sistema valida** datos en tiempo real:
   - Nombres no vacíos
   - Bio dentro del límite
   - Formato de ubicación válido
5. **Usuario guarda** cambios
6. **Sistema actualiza** perfil en BD
7. **Sistema retorna** perfil actualizado
8. **UI muestra** confirmación de cambios

**Campos editables:**
- `firstName`, `lastName`
- `bio` (texto libre, máx 500 chars)
- `province`, `city`
- `phone` (opcional)
- Configuración de privacidad

**Validaciones aplicadas:**
- Nombres: mínimo 2 caracteres, solo letras
- Bio: máximo 500 caracteres
- Teléfono: formato válido (opcional)
- Ubicación: valores de lista predefinida

---

## 3. 🖼️ Gestión de Avatar

### **Flujo Principal: Cambiar Foto de Perfil**

```
Usuario → POST /api/v1/profile/avatar
```

**Pasos del flujo:**
1. **Usuario selecciona** "Cambiar foto"
2. **Usuario sube** nueva imagen:
   - Formatos: JPG, PNG, GIF
   - Tamaño máximo: 2MB
   - Resolución mínima: 100x100px
3. **Sistema valida** imagen:
   - Formato permitido
   - Tamaño dentro del límite
   - No contiene contenido inapropiado
4. **Sistema procesa** imagen:
   - Redimensiona a múltiples tamaños
   - Optimiza calidad/peso
   - Genera thumbnails
5. **Sistema sube** a S3 con URLs únicas
6. **Sistema actualiza** `avatarUrl` en BD
7. **Sistema elimina** avatar anterior (si existe)
8. **UI actualiza** avatar en toda la aplicación

**Procesamiento de imagen:**
- Tamaño principal: 400x400px
- Thumbnail: 100x100px
- Formato de salida: WebP (con fallback JPG)
- Compresión optimizada

### **Flujo Alternativo: Eliminar Avatar**

```
Usuario → DELETE /api/v1/profile/avatar
```

**Pasos del flujo:**
1. **Usuario selecciona** "Eliminar foto"
2. **Sistema solicita** confirmación
3. **Sistema elimina** imagen de S3
4. **Sistema actualiza** `avatarUrl` a `null`
5. **UI muestra** avatar por defecto

---

## 4. 🏢 Perfil de Empresa

### **Flujo Principal: Gestionar Perfil Empresarial**

```
Usuario Empresa → PUT /api/v1/profile/business
```

**Pasos del flujo:**
1. **Usuario empresa** accede a perfil empresarial
2. **Sistema carga** datos del `BusinessProfile`
3. **Usuario edita** información específica:
   - Descripción de la empresa
   - Sector/industria
   - Tamaño de la empresa
   - Sitio web y redes sociales
   - Información de contacto
4. **Sistema valida** datos empresariales:
   - URL de sitio web válida
   - Formato de redes sociales
   - Sector de lista predefinida
5. **Sistema actualiza** perfil empresarial
6. **UI muestra** vista previa del perfil público

**Campos específicos de empresa:**
- `companyDescription` (texto largo)
- `industry` (sector predefinido)
- `companySize` (rango de empleados)
- `website` (URL válida)
- `linkedinUrl`, `twitterUrl` (URLs sociales)
- `contactEmail`, `contactPhone`

**Validaciones empresariales:**
- Website: formato URL válido
- Redes sociales: URLs de plataformas específicas
- Industria: valor de lista predefinida
- Tamaño: rango válido (1-10, 11-50, 51-200, etc.)

---

## 5. 🔍 Búsqueda de Perfiles

### **Flujo Principal: Encontrar Usuarios**

```
Usuario → GET /api/v1/profiles/search?q=término
```

**Pasos del flujo:**
1. **Usuario ingresa** término de búsqueda
2. **Sistema busca** en múltiples campos:
   - Nombre y apellido
   - Bio/descripción
   - Ubicación
   - Empresa (para perfiles empresariales)
3. **Sistema aplica** filtros de relevancia:
   - Coincidencia exacta > parcial
   - Contactos existentes > no contactos
   - Usuarios activos > inactivos
4. **Sistema pagina** resultados (20 por página)
5. **Sistema retorna** perfiles con datos públicos
6. **UI muestra** resultados con opciones de conexión

**Filtros disponibles:**
- `type`: "persona" | "empresa"
- `location`: provincia/ciudad
- `industry`: sector (solo empresas)
- `sort`: "relevance" | "name" | "recent"

### **Flujo Avanzado: Filtros de Búsqueda**

```
Usuario → GET /api/v1/profiles/search?filters[type]=empresa&filters[location]=Buenos Aires
```

**Opciones de filtrado:**
- Por tipo de usuario
- Por ubicación geográfica
- Por sector/industria
- Por fecha de registro
- Por nivel de actividad

---

## 6. 🔒 Configuración de Privacidad

### **Flujo Principal: Gestionar Visibilidad del Perfil**

```
Usuario → PUT /api/v1/profile/privacy
```

**Pasos del flujo:**
1. **Usuario accede** a configuración de privacidad
2. **Sistema muestra** opciones disponibles:
   - Visibilidad del perfil
   - Quién puede contactarme
   - Mostrar información de contacto
   - Aparecer en búsquedas
3. **Usuario configura** preferencias:
   - Perfil público/solo contactos
   - Solicitudes de cualquiera/solo contactos de contactos
   - Email/teléfono visible/oculto
4. **Sistema valida** configuración
5. **Sistema actualiza** configuración en BD
6. **Sistema aplica** cambios inmediatamente

**Opciones de privacidad:**
- `profileVisibility`: "public" | "contacts" | "private"
- `allowContactRequests`: "everyone" | "contacts_of_contacts" | "none"
- `showContactInfo`: boolean
- `showInSearch`: boolean
- `showActivity`: boolean

### **Flujo de Aplicación de Privacidad**

**En cada consulta de perfil:**
1. **Sistema verifica** configuración de privacidad
2. **Sistema determina** relación entre usuarios
3. **Sistema filtra** datos según configuración
4. **Sistema retorna** solo datos permitidos

---

## 🔄 Estados del Perfil

### **Completitud del Perfil**

```
[Perfil básico] (30%)
    ↓ (Agregar bio)
[Perfil intermedio] (60%)
    ↓ (Agregar avatar + ubicación)
[Perfil completo] (100%)
```

**Factores de completitud:**
- Información básica: 30%
- Bio/descripción: +20%
- Avatar: +25%
- Ubicación: +15%
- Información de contacto: +10%

### **Estados de Verificación**

- **No verificado**: Email pendiente de verificación
- **Verificado**: Email confirmado, perfil activo
- **Verificado+**: Perfil con información completa
- **Empresa verificada**: Perfil empresarial con datos validados

---

## 📊 Métricas de Perfil

### **KPIs de Completitud**
- Porcentaje de perfiles completos
- Tiempo promedio para completar perfil
- Tasa de abandono en edición
- Campos más/menos completados

### **Métricas de Interacción**
- Visualizaciones de perfil por usuario
- Tasa de conversión vista → solicitud de contacto
- Perfiles más visitados
- Búsquedas más frecuentes

### **Analíticas de Privacidad**
- Distribución de configuraciones de privacidad
- Impacto de privacidad en descubrimiento
- Solicitudes bloqueadas por configuración

---

## 🎯 Optimizaciones de UX

### **Onboarding de Perfil**
- Wizard de completitud paso a paso
- Sugerencias inteligentes de bio
- Importación desde redes sociales
- Gamificación de completitud

### **Personalización**
- Temas de perfil personalizables
- Orden de secciones configurable
- Destacar habilidades/logros
- Portfolio/galería de trabajos

### **Recomendaciones**
- Sugerencias de mejora de perfil
- Análisis de palabras clave en bio
- Comparación con perfiles similares
- Tips de optimización para búsquedas