# 🔐 APIA Social - Flujos de Usuario: Autenticación

## 📋 Índice de Flujos

1. [Registro de Usuario](#1-registro-de-usuario)
2. [Verificación de Email](#2-verificación-de-email)
3. [Inicio de Sesión](#3-inicio-de-sesión)
4. [Autenticación con Google](#4-autenticación-con-google)
5. [Recuperación de Contraseña](#5-recuperación-de-contraseña)
6. [Renovación de Tokens](#6-renovación-de-tokens)
7. [Cierre de Sesión](#7-cierre-de-sesión)

---

## 1. 📝 Registro de Usuario

### **Flujo Principal: Crear Nueva Cuenta**

```
Usuario → POST /api/v1/auth/register
```

**Pasos del flujo:**
1. **Usuario completa** formulario de registro:
   - Email único
   - Contraseña segura
   - Nombre y apellido
   - Tipo de rol (persona/empresa)
   - Ubicación (provincia/ciudad)
2. **Sistema valida** datos de entrada
3. **Sistema verifica** que email no existe
4. **Sistema hashea** contraseña con bcrypt
5. **Sistema crea** usuario con estado `unverified`
6. **Sistema genera** token de verificación
7. **Sistema envía** email de verificación
8. **Sistema retorna** confirmación (sin datos sensibles)

**Validaciones aplicadas:**
- Email formato válido y único
- Contraseña mínimo 8 caracteres
- Nombres no vacíos
- Rol válido (persona/empresa)

**Estados después del registro:**
- ✅ **201 Created**: Usuario creado, verificación pendiente
- ❌ **400 Bad Request**: Datos inválidos
- ❌ **409 Conflict**: Email ya registrado

---

## 2. ✉️ Verificación de Email

### **Flujo Principal: Activar Cuenta**

```
Usuario → GET /api/v1/auth/verify-email/:token
```

**Pasos del flujo:**
1. **Usuario recibe** email con enlace de verificación
2. **Usuario hace clic** en enlace del email
3. **Sistema valida** token de verificación:
   - Token existe y no expiró
   - Usuario asociado existe
4. **Sistema actualiza** estado a `verified`
5. **Sistema elimina** token usado
6. **Sistema redirige** a página de confirmación
7. **Usuario puede** iniciar sesión normalmente

**Casos especiales:**
- **Token expirado**: Reenvío de verificación
- **Token inválido**: Error de verificación
- **Usuario ya verificado**: Redirección a login

---

## 3. 🔑 Inicio de Sesión

### **Flujo Principal: Acceso al Sistema**

```
Usuario → POST /api/v1/auth/login
```

**Pasos del flujo:**
1. **Usuario ingresa** credenciales:
   - Email
   - Contraseña
2. **Sistema valida** formato de datos
3. **Sistema busca** usuario por email
4. **Sistema verifica** contraseña con bcrypt
5. **Sistema valida** estado del usuario:
   - Debe estar verificado
   - No debe estar bloqueado
6. **Sistema genera** tokens JWT:
   - Access token (15 min)
   - Refresh token (7 días)
7. **Sistema guarda** refresh token en BD
8. **Sistema retorna** tokens y datos del usuario

**Validaciones de seguridad:**
- Usuario debe estar verificado
- Contraseña debe coincidir
- Límite de intentos fallidos
- Tokens con expiración apropiada

**Estados de respuesta:**
- ✅ **200 OK**: Login exitoso con tokens
- ❌ **401 Unauthorized**: Credenciales inválidas
- ❌ **403 Forbidden**: Usuario no verificado/bloqueado

---

## 4. 🌐 Autenticación con Google

### **Flujo Principal: Login Social**

```
Usuario → POST /api/v1/auth/google
```

**Pasos del flujo:**
1. **Usuario selecciona** "Continuar con Google"
2. **Frontend obtiene** token de Google OAuth
3. **Sistema valida** token con Google API
4. **Sistema extrae** información del perfil:
   - Email verificado
   - Nombre completo
   - Avatar (opcional)
5. **Sistema busca** usuario existente por email
6. **Si usuario existe:**
   - Actualiza datos de Google
   - Genera tokens JWT
7. **Si usuario no existe:**
   - Crea nuevo usuario verificado
   - Asigna rol por defecto
   - Genera tokens JWT
8. **Sistema retorna** tokens y datos del usuario

**Ventajas del flujo Google:**
- Verificación automática de email
- Registro simplificado
- Mayor seguridad (OAuth 2.0)
- Experiencia de usuario mejorada

---

## 5. 🔄 Recuperación de Contraseña

### **Flujo Principal: Restablecer Contraseña Olvidada**

#### **Paso 1: Solicitar Recuperación**
```
Usuario → POST /api/v1/auth/forgot-password
```

**Pasos del flujo:**
1. **Usuario ingresa** email en formulario
2. **Sistema valida** formato del email
3. **Sistema busca** usuario por email
4. **Sistema genera** token de recuperación
5. **Sistema envía** email con enlace de reset
6. **Sistema retorna** confirmación genérica

#### **Paso 2: Restablecer Contraseña**
```
Usuario → POST /api/v1/auth/reset-password
```

**Pasos del flujo:**
1. **Usuario hace clic** en enlace del email
2. **Usuario ingresa** nueva contraseña
3. **Sistema valida** token de recuperación
4. **Sistema valida** nueva contraseña
5. **Sistema hashea** nueva contraseña
6. **Sistema actualiza** contraseña del usuario
7. **Sistema invalida** todos los refresh tokens
8. **Sistema elimina** token de recuperación
9. **Sistema retorna** confirmación

**Medidas de seguridad:**
- Token de un solo uso
- Expiración de 1 hora
- Invalidación de sesiones activas
- Confirmación por email

---

## 6. 🔄 Renovación de Tokens

### **Flujo Principal: Mantener Sesión Activa**

```
Usuario → POST /api/v1/auth/refresh
```

**Pasos del flujo:**
1. **Frontend detecta** access token expirado
2. **Sistema valida** refresh token:
   - Token existe en BD
   - No ha expirado
   - Usuario asociado está activo
3. **Sistema genera** nuevo access token
4. **Sistema puede rotar** refresh token (opcional)
5. **Sistema retorna** nuevos tokens
6. **Frontend actualiza** tokens almacenados

**Estrategia de rotación:**
- Refresh token se renueva cada uso
- Token anterior se invalida
- Mayor seguridad contra ataques

---

## 7. 🚪 Cierre de Sesión

### **Flujo Principal: Terminar Sesión Segura**

```
Usuario → POST /api/v1/auth/logout
```

**Pasos del flujo:**
1. **Usuario selecciona** "Cerrar sesión"
2. **Sistema valida** refresh token actual
3. **Sistema elimina** refresh token de BD
4. **Sistema invalida** token específico
5. **Frontend elimina** tokens almacenados
6. **Sistema retorna** confirmación
7. **Usuario es redirigido** a página de login

**Cierre de todas las sesiones:**
```
Usuario → POST /api/v1/auth/logout-all
```
- Elimina todos los refresh tokens del usuario
- Invalida todas las sesiones activas
- Útil para casos de seguridad comprometida

---

## 🔄 Flujos de Estados del Usuario

### **Diagrama de Estados de Cuenta**

```
[Registro] 
    ↓ (Crear cuenta)
[No verificado]
    ↓ (Verificar email)
[Verificado/Activo]
    ↓ (Bloqueo admin)
[Bloqueado]
    ↓ (Desbloqueo admin)
[Verificado/Activo]
```

### **Estados de Sesión**

```
[Sin sesión]
    ↓ (Login exitoso)
[Sesión activa]
    ↓ (Token expira)
[Token expirado]
    ↓ (Refresh exitoso)    ↓ (Refresh falla)
[Sesión activa]          [Sin sesión]
```

---

## 🛡️ Medidas de Seguridad

### **Protección contra Ataques**
- Rate limiting en endpoints sensibles
- Validación de tokens JWT
- Hashing seguro de contraseñas (bcrypt)
- Tokens de un solo uso para verificaciones
- Expiración apropiada de tokens

### **Validaciones de Entrada**
- Sanitización de datos
- Validación de formatos
- Prevención de inyección SQL
- Escape de caracteres especiales

### **Monitoreo y Logs**
- Registro de intentos de login
- Alertas por actividad sospechosa
- Tracking de tokens comprometidos
- Auditoría de cambios de contraseña

---

## 📊 Métricas de Autenticación

### **KPIs del Sistema**
- Tasa de conversión de registro
- Tiempo de verificación de email
- Intentos de login fallidos
- Uso de autenticación social vs tradicional
- Frecuencia de recuperación de contraseñas

### **Optimizaciones Sugeridas**
- Implementar 2FA opcional
- Mejorar UX de verificación
- Optimizar tiempos de respuesta
- Personalizar emails de verificación