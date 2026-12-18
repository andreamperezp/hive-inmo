# 🤝 APIA Social - Flujos de Usuario: Red de Contactos

## 📋 Índice de Flujos

1. [Descubrimiento de Usuarios](#1-descubrimiento-de-usuarios)
2. [Envío de Solicitud de Contacto](#2-envío-de-solicitud-de-contacto)
3. [Gestión de Solicitudes Recibidas](#3-gestión-de-solicitudes-recibidas)
4. [Gestión de Solicitudes Enviadas](#4-gestión-de-solicitudes-enviadas)
5. [Administración de Contactos Confirmados](#5-administración-de-contactos-confirmados)
6. [Verificación de Estado de Conexión](#6-verificación-de-estado-de-conexión)

---

## 1. 🔍 Descubrimiento de Usuarios

### **Flujo Principal: Encontrar Nuevos Contactos**

#### **Escenario A: Sugerencias Personalizadas**
```
Usuario → GET /api/v1/contacts/suggestions
```

**Pasos del flujo:**
1. **Usuario accede** a la sección "Personas que podrías conocer"
2. **Sistema filtra** usuarios excluyendo:
   - Contactos ya conectados
   - Solicitudes pendientes (enviadas/recibidas)
   - El propio usuario
3. **Sistema aplica algoritmo** de sugerencias basado en:
   - Ubicación geográfica (provincia/ciudad)
   - Tipo de rol (persona/empresa)
   - Actividad reciente en la plataforma
4. **Sistema retorna** lista paginada con datos básicos del perfil
5. **Usuario puede** navegar por páginas adicionales

**Datos mostrados por usuario:**
- Nombre completo
- Avatar
- Bio/descripción
- Ubicación
- Tipo de rol

#### **Escenario B: Exploración General**
```
Usuario → GET /api/v1/contacts/available
```

**Pasos del flujo:**
1. **Usuario accede** a "Explorar usuarios"
2. **Sistema retorna** todos los usuarios activos (sin filtros de sugerencias)
3. **Usuario puede** paginar para ver más resultados
4. **Usuario identifica** perfiles de interés manualmente

---

## 2. 📨 Envío de Solicitud de Contacto

### **Flujo Principal: Conectar con Nuevo Usuario**

```
Usuario → POST /api/v1/contacts/requests
```

**Pasos del flujo:**
1. **Usuario selecciona** "Conectar" en perfil de otro usuario
2. **Sistema verifica** estado actual de conexión:
   ```
   GET /api/v1/contacts/status/:userId
   ```
3. **Si no hay relación existente:**
   - Usuario puede escribir mensaje personalizado (opcional)
   - Usuario confirma envío de solicitud
4. **Sistema valida:**
   - Usuario no se envía solicitud a sí mismo
   - No existe solicitud previa pendiente
   - Ambos usuarios están activos
5. **Sistema crea** registro en `contact_requests`
6. **Sistema retorna** confirmación con datos de la solicitud
7. **UI actualiza** botón a "Solicitud enviada"

**Validaciones aplicadas:**
- `receiverId` debe ser UUID válido
- `message` máximo 500 caracteres
- Usuario receptor debe existir y estar activo
- No duplicar solicitudes existentes

**Estados posibles después del envío:**
- ✅ **201 Created**: Solicitud enviada exitosamente
- ❌ **400 Bad Request**: Intento de autoenvío
- ❌ **409 Conflict**: Solicitud ya existe

---

## 3. 📥 Gestión de Solicitudes Recibidas

### **Flujo Principal: Revisar y Responder Solicitudes**

#### **Escenario A: Listar Solicitudes Pendientes**
```
Usuario → GET /api/v1/contacts/requests/received?status=pending
```

**Pasos del flujo:**
1. **Usuario accede** a "Solicitudes de contacto"
2. **Sistema retorna** solicitudes recibidas pendientes
3. **Usuario ve** por cada solicitud:
   - Datos del emisor (nombre, avatar, rol)
   - Mensaje personalizado (si existe)
   - Fecha de envío
   - Opciones: Aceptar/Rechazar

#### **Escenario B: Aceptar Solicitud**
```
Usuario → PATCH /api/v1/contacts/requests/:id
Body: { "status": "accepted" }
```

**Pasos del flujo:**
1. **Usuario selecciona** "Aceptar" en solicitud específica
2. **Sistema valida:**
   - Usuario es el receptor de la solicitud
   - Solicitud está en estado "pending"
3. **Sistema actualiza** solicitud a "accepted"
4. **Sistema crea automáticamente** 2 registros en tabla `contacts`:
   - Registro A: user_id → contact_id
   - Registro B: contact_id → user_id (relación bidireccional)
5. **Sistema retorna** confirmación
6. **Ambos usuarios** aparecen ahora en listas de contactos mutuas

#### **Escenario C: Rechazar Solicitud**
```
Usuario → PATCH /api/v1/contacts/requests/:id
Body: { "status": "rejected" }
```

**Pasos del flujo:**
1. **Usuario selecciona** "Rechazar" en solicitud específica
2. **Sistema actualiza** solicitud a "rejected"
3. **Sistema retorna** confirmación
4. **Solicitud desaparece** de lista de pendientes
5. **No se crean** registros de contacto

**Estados finales:**
- ✅ **200 OK**: Solicitud procesada correctamente
- ❌ **403 Forbidden**: Usuario no autorizado
- ❌ **404 Not Found**: Solicitud no encontrada

---

## 4. 📤 Gestión de Solicitudes Enviadas

### **Flujo Principal: Monitorear Solicitudes Propias**

#### **Escenario A: Ver Solicitudes Enviadas**
```
Usuario → GET /api/v1/contacts/requests/sent
```

**Pasos del flujo:**
1. **Usuario accede** a "Solicitudes enviadas"
2. **Sistema retorna** solicitudes enviadas por el usuario
3. **Usuario ve** estado de cada solicitud:
   - **pending**: Esperando respuesta
   - **accepted**: Aceptada (ahora son contactos)
   - **rejected**: Rechazada

#### **Escenario B: Cancelar Solicitud Pendiente**
```
Usuario → DELETE /api/v1/contacts/requests/:id
```

**Pasos del flujo:**
1. **Usuario selecciona** "Cancelar" en solicitud pendiente
2. **Sistema valida:**
   - Usuario es el emisor de la solicitud
   - Solicitud está en estado "pending"
3. **Sistema marca** solicitud como eliminada (soft delete)
4. **Sistema retorna** confirmación
5. **Solicitud desaparece** de ambas listas (enviadas/recibidas)

**Restricciones:**
- Solo se pueden cancelar solicitudes "pending"
- Solo el emisor puede cancelar
- Solicitudes aceptadas/rechazadas no se pueden cancelar

---

## 5. 👥 Administración de Contactos Confirmados

### **Flujo Principal: Gestionar Red de Contactos**

#### **Escenario A: Ver Lista de Contactos**
```
Usuario → GET /api/v1/contacts
```

**Pasos del flujo:**
1. **Usuario accede** a "Mis contactos"
2. **Sistema retorna** todos los contactos confirmados
3. **Usuario ve** por cada contacto:
   - Información del perfil
   - Fecha de conexión
   - Opción para eliminar contacto

#### **Escenario B: Eliminar Contacto**
```
Usuario → DELETE /api/v1/contacts/:id
```

**Pasos del flujo:**
1. **Usuario selecciona** "Eliminar contacto"
2. **Sistema solicita** confirmación de la acción
3. **Usuario confirma** eliminación
4. **Sistema valida:**
   - Relación de contacto existe
   - Usuario tiene permisos para eliminar
5. **Sistema elimina** ambos registros bidireccionales (soft delete)
6. **Ambos usuarios** dejan de aparecer en listas mutuas de contactos
7. **Sistema retorna** confirmación

**Efectos de la eliminación:**
- Relación bidireccional completamente removida
- Posibilidad de enviar nueva solicitud en el futuro
- Historial de interacciones previas se mantiene

---

## 6. 🔍 Verificación de Estado de Conexión

### **Flujo Principal: Determinar Relación Entre Usuarios**

```
Usuario → GET /api/v1/contacts/status/:userId
```

**Pasos del flujo:**
1. **Usuario visita** perfil de otro usuario
2. **Sistema consulta** estado de relación actual
3. **Sistema evalúa** en orden de prioridad:
   - ¿Ya son contactos confirmados?
   - ¿Existe solicitud pendiente enviada?
   - ¿Existe solicitud pendiente recibida?
   - ¿No hay relación alguna?
4. **Sistema retorna** estado específico
5. **UI renderiza** botón apropiado según estado

**Estados posibles y acciones UI:**

| Estado | Tipo | Botón UI | Acción Disponible |
|--------|------|----------|-------------------|
| `connected` | - | "Conectado ✓" | Eliminar contacto |
| `pending` | `sent` | "Solicitud enviada" | Cancelar solicitud |
| `pending` | `received` | "Aceptar / Rechazar" | Responder solicitud |
| `none` | - | "Conectar" | Enviar solicitud |

---

## 🔄 Flujos de Estados del Sistema

### **Diagrama de Estados de Solicitud**

```
[Sin relación] 
    ↓ (Enviar solicitud)
[Solicitud pendiente]
    ↓ (Aceptar)          ↓ (Rechazar)         ↓ (Cancelar)
[Contactos confirmados]  [Solicitud rechazada] [Sin relación]
    ↓ (Eliminar contacto)
[Sin relación]
```

### **Transiciones Válidas**

1. **Sin relación → Solicitud pendiente**
   - Acción: Enviar solicitud
   - Endpoint: `POST /api/v1/contacts/requests`

2. **Solicitud pendiente → Contactos confirmados**
   - Acción: Aceptar solicitud
   - Endpoint: `PATCH /api/v1/contacts/requests/:id`

3. **Solicitud pendiente → Solicitud rechazada**
   - Acción: Rechazar solicitud
   - Endpoint: `PATCH /api/v1/contacts/requests/:id`

4. **Solicitud pendiente → Sin relación**
   - Acción: Cancelar solicitud
   - Endpoint: `DELETE /api/v1/contacts/requests/:id`

5. **Contactos confirmados → Sin relación**
   - Acción: Eliminar contacto
   - Endpoint: `DELETE /api/v1/contacts/:id`

---

## 🎯 Casos de Uso por Tipo de Usuario

### **👤 Usuario Persona**
- Buscar empresas para oportunidades laborales
- Conectar con otros profesionales del sector
- Expandir red profesional
- Seguir empresas de interés

### **🏢 Usuario Empresa**
- Encontrar talento potencial
- Conectar con proveedores/partners
- Expandir red de contactos comerciales
- Identificar colaboradores

### **🔄 Flujos Bidireccionales**
- Todas las conexiones son simétricas
- Ambos usuarios ven la relación en sus listas
- Cualquiera puede eliminar la conexión
- Estados se sincronizan automáticamente

---

## 📊 Métricas y Analíticas

### **KPIs del Sistema de Contactos**
- Tasa de aceptación de solicitudes
- Tiempo promedio de respuesta
- Número de contactos por usuario
- Solicitudes canceladas vs enviadas
- Contactos eliminados vs creados

### **Datos para Optimización**
- Efectividad del algoritmo de sugerencias
- Patrones de conexión por tipo de usuario
- Horarios de mayor actividad
- Mensajes personalizados vs genéricos

---

## 🛡️ Consideraciones de Seguridad

### **Validaciones Implementadas**
- Autenticación requerida en todos los endpoints
- Validación de permisos por acción
- Prevención de spam de solicitudes
- Soft delete para mantener integridad

### **Límites y Restricciones**
- Máximo de solicitudes pendientes por usuario
- Cooldown entre solicitudes al mismo usuario
- Validación de usuarios activos únicamente
- Protección contra ataques de enumeración

---

## 🔧 Integración con Frontend

### **Estados de UI Requeridos**
- Loading states para todas las operaciones
- Confirmaciones para acciones destructivas
- Feedback visual para cambios de estado
- Paginación en todas las listas

### **Sincronización de Datos**
- Actualización automática de contadores
- Refresh de listas después de acciones
- Manejo de estados optimistas
- Rollback en caso de errores

Este documento proporciona una guía completa de todos los flujos de usuario para el sistema de red de contactos del backend de APIA Social.