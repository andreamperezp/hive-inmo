# APIA Email Templates - Estructura CSS Separada

## 📁 Estructura de Archivos

```
src/app/mails/
├── styles/                     # Archivos CSS separados
│   ├── baseTemplate.css        # Estilos base comunes
│   ├── authTemplates.css       # Estilos para autenticación
│   ├── contactRequest.css      # Estilos específicos solicitud contacto
│   ├── contactAccepted.css     # Estilos específicos contacto aceptado
│   ├── communityJoinRequest.css # Estilos específicos solicitud comunidad
│   ├── communityInvitation.css # Estilos específicos invitación comunidad
│   └── communityRequestAccepted.css # Estilos específicos solicitud aceptada
├── templates/                  # Templates de email
│   ├── contactRequest.js
│   ├── contactAccepted.js
│   ├── communityJoinRequest.js
│   ├── communityInvitation.js
│   ├── communityRequestAccepted.js
│   ├── emailVerification.js
│   ├── passwordReset.js
│   └── welcomeVerification.js
├── utils/                      # Utilidades
│   └── cssLoader.js           # Cargador de CSS con cache
└── README.md                  # Esta documentación
```

## 🎨 Tipos de CSS

### 1. Base Template (baseTemplate.css)
Estilos comunes para todos los templates sociales:
- Reset CSS
- Layout base (body, wrap, frame, card)
- Logo y título
- Banners de usuario/comunidad
- Botones y acciones
- Footer

### 2. Auth Templates (authTemplates.css)
Estilos específicos para templates de autenticación:
- Layout móvil (375px)
- Diseño de verificación
- Estilos de perfil de usuario
- Badges de verificación

### 3. Templates Específicos
Cada template social tiene su archivo CSS específico con:
- Colores de tema (azul para solicitudes, verde para aceptaciones)
- Gradientes específicos
- Estados de botones
- Elementos únicos del template

## 🔧 Uso del CSS Loader

### Importar CSS en Templates

```javascript
import { loadTemplateCSS, loadAuthCSS } from '../utils/cssLoader.js';

// Para templates sociales (base + específico)
const css = loadTemplateCSS('contactRequest.css');

// Para templates de autenticación
const css = loadAuthCSS();
```

### Funciones Disponibles

- `loadTemplateCSS(specificFile)`: Carga base + específico
- `loadAuthCSS()`: Carga CSS de autenticación
- `loadCSS(filename)`: Carga archivo específico
- `clearCSSCache()`: Limpia cache (desarrollo)

## 🎯 Beneficios de la Separación

### ✅ Mantenibilidad
- CSS organizado por funcionalidad
- Cambios centralizados en archivos base
- Fácil identificación de estilos específicos

### ✅ Performance
- Cache de archivos CSS
- Carga única por template
- Reducción de duplicación

### ✅ Escalabilidad
- Fácil agregar nuevos templates
- Reutilización de estilos base
- Estructura consistente

## 🔄 Workflow de Desarrollo

### Agregar Nuevo Template
1. Crear archivo CSS específico en `styles/`
2. Crear template en `templates/`
3. Usar `loadTemplateCSS('nuevoTemplate.css')`
4. Documentar en este README

### Modificar Estilos
- **Cambios globales**: Editar `baseTemplate.css`
- **Cambios específicos**: Editar archivo CSS del template
- **Nuevos templates auth**: Editar `authTemplates.css`

### Testing
- Cache se limpia automáticamente en desarrollo
- Usar `clearCSSCache()` si es necesario
- Verificar que todos los templates cargan correctamente

## 📋 Templates por Categoría

### 🤝 Templates Sociales (usan baseTemplate.css)
- `contactRequest.js` → `contactRequest.css`
- `contactAccepted.js` → `contactAccepted.css`
- `communityJoinRequest.js` → `communityJoinRequest.css`
- `communityInvitation.js` → `communityInvitation.css`
- `communityRequestAccepted.js` → `communityRequestAccepted.css`

### 🔐 Templates de Autenticación (usan authTemplates.css)
- `emailVerification.js`
- `passwordReset.js`
- `welcomeVerification.js`

## 🎨 Paleta de Colores por Template

### Azul (Solicitudes)
- `contactRequest.css`
- `communityJoinRequest.css`

### Verde (Aceptaciones)
- `contactAccepted.css`
- `communityInvitation.css`
- `communityRequestAccepted.css`

### Azul Corporativo (Autenticación)
- `authTemplates.css`

Esta estructura garantiza mantenibilidad, performance y escalabilidad en el sistema de emails de APIA.