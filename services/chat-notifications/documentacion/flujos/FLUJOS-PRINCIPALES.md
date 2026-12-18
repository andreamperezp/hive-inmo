# APIA Social - Flujos Principales del Microservicio

## 💬 Flujo de Chat Privado

### **1. Crear Chat Privado**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F as Frontend
    participant M as Microservicio
    participant DB as Base de Datos
    participant U2 as Usuario 2

    U1->>F: Iniciar chat con Usuario 2
    F->>M: POST /api/v1/chats
    M->>DB: Verificar chat existente
    alt Chat no existe
        M->>DB: Crear nuevo chat
        DB-->>M: Chat creado
    else Chat existe
        M->>DB: Retornar chat existente
        DB-->>M: Chat existente
    end
    M-->>F: Respuesta con chat
    F-->>U1: Mostrar ventana de chat
```

### **2. Enviar Mensaje**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F1 as Frontend U1
    participant M as Microservicio
    participant DB as Base de Datos
    participant F2 as Frontend U2
    participant U2 as Usuario 2

    U1->>F1: Escribir mensaje
    F1->>M: WebSocket: send_message
    M->>DB: Guardar mensaje
    M->>DB: Actualizar último mensaje del chat
    M-->>F1: WebSocket: message_sent
    M-->>F2: WebSocket: new_message
    F1-->>U1: Confirmar envío
    F2-->>U2: Mostrar nuevo mensaje
```

### **3. Marcar como Leído**
```mermaid
sequenceDiagram
    participant U2 as Usuario 2
    participant F2 as Frontend U2
    participant M as Microservicio
    participant DB as Base de Datos
    participant F1 as Frontend U1
    participant U1 as Usuario 1

    U2->>F2: Ver mensajes
    F2->>M: WebSocket: mark_messages_read
    M->>DB: Actualizar readBy en mensajes
    M-->>F2: WebSocket: messages_read
    M-->>F1: WebSocket: messages_read
    F2-->>U2: Marcar como leídos
    F1-->>U1: Mostrar indicadores de lectura
```

## 🔔 Flujo de Notificaciones

### **1. Crear Notificación desde Backend**
```mermaid
sequenceDiagram
    participant B as Backend Principal
    participant M as Microservicio
    participant DB as Base de Datos
    participant E as Email Service
    participant F as Frontend
    participant U as Usuario

    B->>M: POST /internal/notifications
    M->>DB: Obtener preferencias usuario
    M->>DB: Crear notificación
    
    par Envío WebSocket
        M-->>F: WebSocket: new_notification
        F-->>U: Mostrar notificación
    and Envío Email (si habilitado)
        M->>E: Enviar email
        E-->>U: Email recibido
    and Push Notification (si habilitado)
        M->>Push: Enviar push
        Push-->>U: Notificación push
    end
```

### **2. Marcar Notificación como Leída**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant M as Microservicio
    participant DB as Base de Datos

    U->>F: Click en notificación
    F->>M: PATCH /notifications/:id/read
    M->>DB: Actualizar isRead = true
    M-->>F: Respuesta exitosa
    F-->>U: Marcar como leída visualmente
    F->>M: WebSocket: mark_notification_read
    M-->>F: WebSocket: notification_read
```

## 🔄 Flujo de Integración Backend-Microservicio

### **1. Nuevo Comentario en Post**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F as Frontend
    participant B as Backend
    participant M as Microservicio
    participant U2 as Usuario 2 (Autor del Post)

    U1->>F: Comentar en post
    F->>B: POST /posts/:id/comments
    B->>B: Crear comentario
    B->>M: POST /internal/notifications
    Note over B,M: Notificar al autor del post
    M->>M: Procesar notificación
    M-->>U2: WebSocket + Email + Push
    B-->>F: Comentario creado
    F-->>U1: Mostrar comentario
```

### **2. Nueva Solicitud de Contacto**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F as Frontend
    participant B as Backend
    participant M as Microservicio
    participant U2 as Usuario 2

    U1->>F: Enviar solicitud de contacto
    F->>B: POST /contacts/requests
    B->>B: Crear solicitud
    B->>M: POST /internal/notifications
    Note over B,M: Notificar al receptor
    M->>M: Procesar notificación
    M-->>U2: WebSocket + Email + Push
    B-->>F: Solicitud enviada
    F-->>U1: Confirmar envío
```

## 🏢 Flujo de Chat Grupal

### **1. Crear Chat Grupal**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1 (Creador)
    participant F as Frontend
    participant M as Microservicio
    participant DB as Base de Datos
    participant U2 as Usuario 2
    participant U3 as Usuario 3

    U1->>F: Crear grupo con U2 y U3
    F->>M: POST /api/v1/chats (type: group)
    M->>DB: Crear chat grupal
    M-->>F: Chat creado
    F-->>U1: Mostrar chat grupal
    
    par Notificar participantes
        M-->>U2: Notificación de nuevo grupo
        M-->>U3: Notificación de nuevo grupo
    end
```

### **2. Mensaje en Grupo**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F1 as Frontend U1
    participant M as Microservicio
    participant F2 as Frontend U2
    participant F3 as Frontend U3
    participant U2 as Usuario 2
    participant U3 as Usuario 3

    U1->>F1: Enviar mensaje al grupo
    F1->>M: WebSocket: send_message
    M->>M: Guardar mensaje
    M-->>F1: WebSocket: message_sent
    
    par Enviar a todos los participantes
        M-->>F2: WebSocket: new_message
        M-->>F3: WebSocket: new_message
    end
    
    F2-->>U2: Mostrar mensaje
    F3-->>U3: Mostrar mensaje
```

## 🔐 Flujo de Autenticación WebSocket

### **1. Conexión WebSocket**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant M as Microservicio
    participant DB as Base de Datos

    U->>F: Iniciar sesión
    F->>F: Obtener JWT token
    F->>M: WebSocket connect con token
    M->>M: Validar JWT token
    alt Token válido
        M->>M: Extraer userId del token
        M->>M: Unir a sala personal
        M-->>F: Conexión establecida
        F-->>U: Estado: Conectado
    else Token inválido
        M-->>F: Error de autenticación
        F-->>U: Error: Reconectar
    end
```

### **2. Reconexión Automática**
```mermaid
sequenceDiagram
    participant F as Frontend
    participant M as Microservicio

    F->>M: WebSocket connection
    Note over F,M: Conexión activa
    M-->>F: disconnect (red/servidor)
    F->>F: Detectar desconexión
    F->>F: Intentar reconexión (backoff)
    
    loop Reintentos
        F->>M: WebSocket reconnect
        alt Reconexión exitosa
            M-->>F: Conectado
            F->>F: Restaurar estado
        else Fallo de reconexión
            F->>F: Esperar y reintentar
        end
    end
```

## 📧 Flujo de Notificaciones por Email

### **1. Procesamiento de Email**
```mermaid
sequenceDiagram
    participant M as Microservicio
    participant DB as Base de Datos
    participant B as Backend Principal
    participant E as Email Service
    participant U as Usuario

    M->>DB: Obtener preferencias usuario
    alt Email habilitado
        M->>B: GET /internal/users/:id
        B-->>M: Datos del usuario
        M->>M: Construir template email
        M->>E: Enviar email
        E-->>U: Email recibido
        M->>DB: Actualizar sent_channels
    else Email deshabilitado
        M->>M: Saltar envío de email
    end
```

### **2. Configuración de Quiet Hours**
```mermaid
sequenceDiagram
    participant M as Microservicio
    participant DB as Base de Datos
    participant S as Scheduler

    M->>DB: Crear notificación
    M->>DB: Verificar quiet hours
    alt En quiet hours
        M->>DB: Programar para después
        M->>S: Agendar envío
        S-->>M: Notificación programada
    else Fuera de quiet hours
        M->>M: Enviar inmediatamente
    end
    
    Note over S: Cuando termine quiet hours
    S->>M: Procesar notificaciones programadas
    M->>M: Enviar notificaciones pendientes
```

## 📱 Flujo de Estados de Conexión

### **1. Usuario Se Conecta**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F1 as Frontend U1
    participant M as Microservicio
    participant F2 as Frontend U2
    participant U2 as Usuario 2

    U1->>F1: Abrir aplicación
    F1->>M: WebSocket connect
    M->>M: Autenticar usuario
    M->>M: Unir a salas
    M-->>F2: user_status_changed (online)
    F2-->>U2: Mostrar U1 como online
    M-->>F1: Conexión establecida
    F1-->>U1: Estado: Conectado
```

### **2. Usuario Se Desconecta**
```mermaid
sequenceDiagram
    participant U1 as Usuario 1
    participant F1 as Frontend U1
    participant M as Microservicio
    participant F2 as Frontend U2
    participant U2 as Usuario 2

    U1->>F1: Cerrar aplicación
    F1->>M: WebSocket disconnect
    M->>M: Detectar desconexión
    M-->>F2: user_status_changed (offline)
    F2-->>U2: Mostrar U1 como offline
```

## 🔄 Flujo de Sincronización de Datos

### **1. Actualización de Información de Usuario**
```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend Principal
    participant M as Microservicio
    participant C as Cache

    U->>F: Actualizar perfil
    F->>B: PUT /profile/me
    B->>B: Actualizar usuario
    B->>M: POST /internal/sync-user
    M->>C: Actualizar cache
    M-->>F: WebSocket: user_info_updated
    F-->>U: Perfil actualizado
```

### **2. Limpieza de Datos Antiguos**
```mermaid
sequenceDiagram
    participant S as Scheduler
    participant M as Microservicio
    participant DB as Base de Datos

    Note over S: Tarea programada diaria
    S->>M: Ejecutar limpieza
    M->>DB: Eliminar notificaciones expiradas
    M->>DB: Eliminar mensajes eliminados > 30 días
    M->>DB: Limpiar notificaciones leídas > 90 días
    M-->>S: Limpieza completada
```

Estos flujos representan los procesos principales del microservicio de Chat y Notificaciones, mostrando la interacción entre todos los componentes del sistema APIA Social.