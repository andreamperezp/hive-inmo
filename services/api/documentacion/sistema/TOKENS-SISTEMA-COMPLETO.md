# hive Backend - Sistema de Tokens Completo

## 🎯 **Descripción General**

Sistema completo de gestión de tokens para autenticación, verificación de email, recuperación de contraseñas y cambio de email con seguridad avanzada.

## 🔑 **Tipos de Tokens**

### **JWT Access Tokens**
- **Duración**: 15 minutos
- **Uso**: Autenticación de requests
- **Almacenamiento**: Cookie httpOnly
- **Rotación**: Automática con refresh token

### **JWT Refresh Tokens**
- **Duración**: 7 días
- **Uso**: Renovación de access tokens
- **Almacenamiento**: Cookie httpOnly con path específico
- **Rotación**: Cada uso (security best practice)

### **Verification Tokens**
- **Duración**: 24 horas
- **Uso**: Verificación de email, cambio de email
- **Almacenamiento**: Base de datos hasheado
- **Uso único**: Se invalida después del primer uso

### **Password Reset Tokens**
- **Duración**: 1 hora
- **Uso**: Recuperación de contraseñas
- **Almacenamiento**: Base de datos hasheado
- **Uso único**: Se invalida después del primer uso

## 📋 **Endpoints del Sistema de Tokens**

### GET `/api/v1/tokens/validate/:token`
**Descripción:** Validar token de verificación (email, password reset)

**Parámetros:** `token` - Token a validar

**Respuestas:**
- `200` - Token válido
- `400` - Token inválido o expirado
- `404` - Token no encontrado

**Ejemplo de respuesta:**
```json
{
  "valid": true,
  "tokenType": "email_verification",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "expiresAt": "2025-01-29T10:30:45.123Z",
  "metadata": {
    "newEmail": "nuevo@email.com"
  }
}
```

---

### POST `/api/v1/tokens/refresh`
**Descripción:** Renovar access token usando refresh token

**Headers:** Cookie con refresh token

**Respuestas:**
- `200` - Tokens renovados exitosamente
- `401` - Refresh token inválido o expirado
- `403` - Refresh token revocado

**Ejemplo de respuesta:**
```json
{
  "message": "Tokens refreshed successfully",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "email": "usuario@email.com",
    "firstName": "Juan",
    "role": {
      "key": "persona"
    }
  },
  "tokenExpiry": "2025-01-28T11:00:45.123Z"
}
```

---

### POST `/api/v1/tokens/revoke`
**Descripción:** Revocar todos los refresh tokens del usuario

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Tokens revocados exitosamente
- `401` - No autenticado

**Ejemplo de respuesta:**
```json
{
  "message": "All refresh tokens revoked",
  "revokedCount": 3,
  "timestamp": "2025-01-28T10:30:45.123Z"
}
```

---

### GET `/api/v1/tokens/active-sessions`
**Descripción:** Obtener sesiones activas del usuario

**Headers:** `Authorization: Bearer {token}`

**Respuestas:**
- `200` - Lista de sesiones activas
- `401` - No autenticado

**Ejemplo de respuesta:**
```json
{
  "activeSessions": [
    {
      "id": "750e8400-e29b-41d4-a716-446655440400",
      "jti": "unique-jwt-id-1",
      "createdAt": "2025-01-28T09:15:30.456Z",
      "expiresAt": "2025-02-04T09:15:30.456Z",
      "lastUsed": "2025-01-28T10:30:45.123Z",
      "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
      "ipAddress": "192.168.1.100",
      "isCurrent": true
    },
    {
      "id": "750e8400-e29b-41d4-a716-446655440401",
      "jti": "unique-jwt-id-2",
      "createdAt": "2025-01-27T14:20:15.789Z",
      "expiresAt": "2025-02-03T14:20:15.789Z",
      "lastUsed": "2025-01-27T18:45:22.456Z",
      "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0...)...",
      "ipAddress": "192.168.1.101",
      "isCurrent": false
    }
  ],
  "totalSessions": 2
}
```

---

### DELETE `/api/v1/tokens/sessions/:sessionId`
**Descripción:** Revocar sesión específica

**Headers:** `Authorization: Bearer {token}`

**Parámetros:** `sessionId` - ID de la sesión a revocar

**Respuestas:**
- `204` - Sesión revocada exitosamente
- `403` - No autorizado (no es tu sesión)
- `404` - Sesión no encontrada

---

## 🔐 **Generación de Tokens**

### **JWT Token Generation**
```javascript
// services/tokenService.js
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

class TokenService {
  /**
   * Generar access token (15 minutos)
   */
  generateAccessToken(user) {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        roleId: user.roleId,
        iat: Math.floor(Date.now() / 1000)
      },
      process.env.SECRET_JWT_KEY,
      { expiresIn: '15m' }
    );
  }

  /**
   * Generar refresh token con JTI único
   */
  generateRefreshToken(user, jti = null) {
    const tokenJti = jti || uuidv4();
    
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        roleId: user.roleId,
        jti: tokenJti,
        type: 'refresh'
      },
      process.env.SECRET_JWT_KEY,
      { expiresIn: '7d' }
    );
  }

  /**
   * Generar par de tokens con rotación
   */
  async generateTokenPair(user, userAgent = null, ipAddress = null) {
    const jti = uuidv4();
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user, jti);

    // Almacenar refresh token en BD
    await RefreshToken.create({
      userId: user.id,
      tokenHash: refreshToken, // Se hashea automáticamente
      jti,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      userAgent,
      ipAddress
    });

    return { accessToken, refreshToken, jti };
  }
}
```

### **Verification Token Generation**
```javascript
/**
 * Crear token de verificación de email
 */
async createEmailVerificationToken(userId, newEmail = null) {
  const token = crypto.randomBytes(32).toString('hex');
  const hashedToken = await bcrypt.hash(token, 10);
  
  const metadata = newEmail ? { newEmail } : null;
  
  await UserToken.create({
    userId,
    tokenHash: hashedToken,
    type: 'email_verification',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
    metadata
  });
  
  return token;
}

/**
 * Crear token de reset de contraseña
 */
async createPasswordResetToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const hashedToken = await bcrypt.hash(token, 10);
  
  await UserToken.create({
    userId,
    tokenHash: hashedToken,
    type: 'password_reset',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1h
  });
  
  return token;
}
```

## 🔄 **Token Rotation**

### **Refresh Token Rotation**
```javascript
/**
 * Rotar refresh token (security best practice)
 */
async rotateRefreshToken(oldRefreshToken, userAgent = null, ipAddress = null) {
  try {
    // Verificar token viejo
    const decoded = jwt.verify(oldRefreshToken, process.env.SECRET_JWT_KEY);
    
    // Buscar en BD
    const storedToken = await RefreshToken.findOne({
      where: { 
        jti: decoded.jti, 
        isRevoked: false 
      },
      include: [{ model: User, as: 'user' }]
    });

    if (!storedToken) {
      throw new Error('Invalid refresh token');
    }

    // Validar hash
    const isValidToken = await storedToken.validateToken(oldRefreshToken);
    if (!isValidToken) {
      throw new Error('Invalid refresh token');
    }

    // Revocar token viejo
    await storedToken.update({ 
      isRevoked: true,
      revokedAt: new Date()
    });

    // Generar nuevo par
    const { accessToken, refreshToken } = await this.generateTokenPair(
      storedToken.user, 
      userAgent, 
      ipAddress
    );

    return { accessToken, refreshToken, user: storedToken.user };
  } catch (error) {
    throw new Error('Token rotation failed');
  }
}
```

## 🛡️ **Seguridad de Tokens**

### **Token Validation**
```javascript
/**
 * Validar access token
 */
validateAccessToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.SECRET_JWT_KEY);
    
    // Verificar que no sea refresh token
    if (decoded.type === 'refresh') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired');
    }
    throw new Error('Invalid token');
  }
}

/**
 * Validar verification token
 */
async validateVerificationToken(token) {
  const userTokens = await UserToken.findAll({
    where: {
      type: ['email_verification', 'password_reset'],
      usedAt: null,
      expiresAt: { [Op.gt]: new Date() }
    }
  });

  for (const userToken of userTokens) {
    const isValid = await bcrypt.compare(token, userToken.tokenHash);
    if (isValid) {
      return userToken;
    }
  }

  throw new Error('Invalid or expired token');
}
```

### **Token Cleanup**
```javascript
/**
 * Limpiar tokens expirados (job diario)
 */
async cleanupExpiredTokens() {
  const now = new Date();
  
  // Limpiar refresh tokens expirados
  const expiredRefreshTokens = await RefreshToken.destroy({
    where: {
      expiresAt: { [Op.lt]: now }
    }
  });

  // Limpiar verification tokens expirados
  const expiredVerificationTokens = await UserToken.destroy({
    where: {
      expiresAt: { [Op.lt]: now }
    }
  });

  console.log(`Cleaned up ${expiredRefreshTokens} refresh tokens and ${expiredVerificationTokens} verification tokens`);
}
```

## 📊 **Monitoreo de Tokens**

### **Métricas de Tokens**
```javascript
const tokenMetrics = {
  activeRefreshTokens: 0,
  expiredTokens: 0,
  revokedTokens: 0,
  tokenRotations: 0,
  failedValidations: 0,
  averageSessionDuration: 0
};

const updateTokenMetrics = async () => {
  tokenMetrics.activeRefreshTokens = await RefreshToken.count({
    where: { 
      isRevoked: false,
      expiresAt: { [Op.gt]: new Date() }
    }
  });

  tokenMetrics.expiredTokens = await RefreshToken.count({
    where: { 
      expiresAt: { [Op.lt]: new Date() }
    }
  });

  tokenMetrics.revokedTokens = await RefreshToken.count({
    where: { isRevoked: true }
  });
};
```

### **Alertas de Seguridad**
```javascript
/**
 * Detectar actividad sospechosa
 */
const detectSuspiciousActivity = async (userId) => {
  const recentTokens = await RefreshToken.findAll({
    where: {
      userId,
      createdAt: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }
  });

  // Múltiples dispositivos en poco tiempo
  if (recentTokens.length > 5) {
    await sendSecurityAlert(userId, 'Multiple login attempts detected');
  }

  // IPs diferentes
  const uniqueIPs = [...new Set(recentTokens.map(t => t.ipAddress))];
  if (uniqueIPs.length > 3) {
    await sendSecurityAlert(userId, 'Login from multiple IP addresses');
  }
};
```

## 🔧 **Configuración**

### **Variables de Entorno**
```env
# JWT Configuration
SECRET_JWT_KEY=your_super_secret_jwt_key_here
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d

# Token Security
TOKEN_ROTATION_ENABLED=true
TOKEN_CLEANUP_INTERVAL=24h
MAX_REFRESH_TOKENS_PER_USER=10

# Security
SUSPICIOUS_ACTIVITY_THRESHOLD=5
SECURITY_ALERT_EMAIL=security@hive.test
```

### **Cookie Configuration**
```javascript
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  domain: process.env.COOKIE_DOMAIN
};

// Access token cookie (15 minutos)
res.cookie('accessToken', accessToken, {
  ...cookieOptions,
  maxAge: 15 * 60 * 1000
});

// Refresh token cookie (7 días, path específico)
res.cookie('refreshToken', refreshToken, {
  ...cookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth/refresh'
});
```

## 🎯 **Casos de Uso**

### **Login Múltiple Dispositivos**
- Usuario puede tener múltiples sesiones activas
- Cada dispositivo tiene su propio refresh token
- Puede revocar sesiones individuales
- Monitoreo de actividad por dispositivo

### **Cambio de Email Seguro**
- Token de verificación enviado al nuevo email
- Token válido por 24 horas
- Uso único del token
- Rollback automático si no se confirma

### **Recuperación de Contraseña**
- Token de reset válido por 1 hora
- Uso único del token
- Invalidación automática tras uso
- Notificación de cambio exitoso

## 🎁 **Beneficios del Sistema**

### **Seguridad**
- ✅ Rotación automática de tokens
- ✅ Tokens de uso único para operaciones críticas
- ✅ Detección de actividad sospechosa
- ✅ Revocación granular de sesiones

### **Experiencia de Usuario**
- ✅ Sesiones persistentes (7 días)
- ✅ Login automático con refresh tokens
- ✅ Gestión de múltiples dispositivos
- ✅ Recuperación segura de acceso

### **Administración**
- ✅ Monitoreo completo de sesiones
- ✅ Métricas de uso de tokens
- ✅ Cleanup automático de tokens expirados
- ✅ Alertas de seguridad automáticas

Este sistema de tokens proporciona autenticación segura y flexible para toda la plataforma hive.