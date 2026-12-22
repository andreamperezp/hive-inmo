# 🔧 GUÍA DE IMPLEMENTACIÓN - CORRECCIONES MICROSERVICIO ADS

**Fecha**: 28-01-2025  
**Tiempo Estimado**: 1-2 horas  
**Dificultad**: BAJA

---

## ✅ PASO 1: Verificar Cambios Realizados

### 1.1 Verificar Orden de Rutas
```bash
# Verificar que el archivo fue actualizado correctamente
cat src/app/routes/userAdRoutes.js
```

**Resultado esperado**:
```javascript
// ✅ RUTAS CON PARÁMETRO :id PRIMERO
router.get('/:id', userAdController.getAdById);
router.put('/:id', userAdController.updateAd);
router.delete('/:id', userAdController.deleteAd);
router.get('/:id/stats', userAdController.getAdStats);

// ✅ RUTAS ESPECÍFICAS DESPUÉS
router.get('/availability', userAdController.getDateAvailability);
router.get('/credits', userAdController.getCredits);
```

---

## 📝 PASO 2: Actualizar Documentación API

### 2.1 Reemplazar API-ENDPOINTS.md

```bash
# Opción 1: Reemplazar directamente
cp documentacion/API-ENDPOINTS-ACTUALIZADO.md documentacion/API-ENDPOINTS.md

# Opción 2: Hacer backup primero
cp documentacion/API-ENDPOINTS.md documentacion/API-ENDPOINTS.md.backup
cp documentacion/API-ENDPOINTS-ACTUALIZADO.md documentacion/API-ENDPOINTS.md
```

### 2.2 Verificar Cambios
```bash
# Contar endpoints en documentación
grep -c "^### " documentacion/API-ENDPOINTS.md
# Resultado esperado: 18 endpoints
```

---

## 📋 PASO 3: Actualizar CHANGELOG.md

### 3.1 Eliminar Endpoints No Implementados

**Buscar y eliminar estas líneas**:
```markdown
- PATCH /api/v1/user/ads/:id/toggle
- GET /api/v1/admin/ads/:id
- PATCH /api/v1/admin/ads/:id/payment
- GET /api/v1/admin/dashboard
- GET /api/v1/ads/minute-position/:position/minute/:minute
- POST /api/v1/admin/:adminId/slots/reset-daily
- GET /api/v1/ads/minute-schedule/:adId
- GET /health
```

### 3.2 Agregar Entrada de Corrección

**Agregar a sección `[Unreleased]`**:
```markdown
## [Unreleased]

### Fixed
- Corrección de orden de rutas en userAdRoutes.js: /availability y /credits ahora después de /:id [28-01-2025]
- Actualización de documentación API-ENDPOINTS.md: eliminados 8 endpoints no implementados [28-01-2025]
- Sincronización de parámetros de query/body en endpoints de usuario [28-01-2025]
- Agregado campo payment en respuesta 201 de POST /user/ads [28-01-2025]

### Changed
- Documentación: Total de endpoints actualizado de 24 a 18 [28-01-2025]
- Parámetros de filtro: date reemplazado por dateFrom/dateTo [28-01-2025]
```

---

## 🧪 PASO 4: Verificar Endpoints

### 4.1 Iniciar Servidor
```bash
cd hive-social-ads-microservice
npm install
npm run dev
```

### 4.2 Probar Endpoints Críticos

**Test 1: Crear Anuncio**
```bash
curl -X POST http://localhost:3003/api/v1/user/ads \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "550e8400-e29b-41d4-a716-446655440001",
    "title": "Test Ad",
    "assetFile": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ==",
    "clickUrl": "https://example.com",
    "position": 1,
    "dailyMinutes": 80,
    "contractDays": 30,
    "startDate": "2025-02-01"
  }'
```

**Test 2: Listar Anuncios**
```bash
curl -X GET "http://localhost:3003/api/v1/user/ads?clientId=550e8400-e29b-41d4-a716-446655440001"
```

**Test 3: Obtener Disponibilidad**
```bash
curl -X GET "http://localhost:3003/api/v1/user/ads/availability?position=1&dailyMinutes=80&startDate=2025-02-01&endDate=2025-02-28"
```

**Test 4: Obtener Créditos**
```bash
curl -X GET "http://localhost:3003/api/v1/user/ads/credits?clientId=550e8400-e29b-41d4-a716-446655440001"
```

---

## 📊 PASO 5: Actualizar Postman Collection

### 5.1 Abrir Postman Collection
```bash
# Archivo: 4. hive - Microservice - Anuncios.postman_collection.json
```

### 5.2 Cambios Necesarios

**Eliminar Requests**:
- [ ] PATCH /user/ads/:id/toggle
- [ ] GET /admin/ads/:id
- [ ] PATCH /admin/ads/:id/payment
- [ ] GET /admin/dashboard
- [ ] GET /ads/minute-position/:position/minute/:minute
- [ ] POST /admin/:adminId/slots/reset-daily
- [ ] GET /ads/minute-schedule/:adId
- [ ] GET /health

**Actualizar Requests**:
- [ ] GET /user/ads/:id - Cambiar clientId de query a body
- [ ] DELETE /user/ads/:id - Cambiar clientId de body a query
- [ ] GET /user/ads - Cambiar parámetro date por dateFrom/dateTo

### 5.3 Exportar Collection
```bash
# Guardar cambios en Postman
# Exportar como JSON
# Reemplazar archivo: 4. hive - Microservice - Anuncios.postman_collection.json
```

---

## 🔍 PASO 6: Validación Final

### 6.1 Checklist de Verificación

- [ ] Rutas en userAdRoutes.js están en orden correcto
- [ ] API-ENDPOINTS.md tiene 18 endpoints
- [ ] CHANGELOG.md actualizado con cambios
- [ ] Postman Collection sincronizada
- [ ] Todos los endpoints responden correctamente
- [ ] No hay errores 404 en endpoints válidos
- [ ] Parámetros de query/body son consistentes

### 6.2 Pruebas de Integración

```bash
# Ejecutar tests si existen
npm test

# O verificar manualmente cada endpoint
# Ver sección "PASO 4: Verificar Endpoints"
```

---

## 📈 PASO 7: Documentación Final

### 7.1 Crear Entrada en CHANGELOG

```markdown
## [1.0.3] - 28-01-2025

### Fixed
- Corrección de orden de rutas en userAdRoutes.js
- Sincronización de documentación API-ENDPOINTS.md
- Actualización de parámetros de query/body
- Agregado campo payment en respuesta 201

### Changed
- Total de endpoints documentados: 24 → 18
- Parámetros de filtro: date → dateFrom/dateTo

### Removed
- 8 endpoints no implementados de documentación
```

### 7.2 Actualizar README.md

```markdown
## 📊 Endpoints

**Total**: 18 endpoints  
**Última actualización**: 28-01-2025

### Categorías
- User Ads: 8 endpoints
- Admin Ads: 4 endpoints
- System Playback: 4 endpoints
- Pricing: 4 endpoints

Ver documentación completa en: `documentacion/API-ENDPOINTS.md`
```

---

## 🚀 PASO 8: Commit y Push

### 8.1 Preparar Cambios

```bash
# Verificar cambios
git status

# Agregar archivos
git add src/app/routes/userAdRoutes.js
git add documentacion/API-ENDPOINTS.md
git add CHANGELOG.md
git add documentacion/REVISION-COMPLETA-MICROSERVICIO.md
git add documentacion/RESUMEN-EJECUTIVO-REVISION.md
```

### 8.2 Crear Commit

```bash
git commit -m "fix: corrección de rutas y sincronización de documentación

- Corregido orden de rutas en userAdRoutes.js
- Actualizado API-ENDPOINTS.md con 18 endpoints reales
- Eliminados 8 endpoints no implementados de documentación
- Sincronizados parámetros de query/body
- Agregado campo payment en respuesta 201
- Actualizado CHANGELOG.md

Refs: #REVISION-28-01-2025"
```

### 8.3 Push a Repositorio

```bash
git push origin main
# o
git push origin develop
```

---

## ✅ VERIFICACIÓN FINAL

### Checklist Completo

- [x] Rutas corregidas en userAdRoutes.js
- [ ] API-ENDPOINTS.md reemplazado
- [ ] CHANGELOG.md actualizado
- [ ] Postman Collection sincronizada
- [ ] Endpoints probados manualmente
- [ ] Tests ejecutados (si existen)
- [ ] Cambios documentados
- [ ] Commit realizado
- [ ] Push completado

---

## 📞 SOPORTE

### Si hay problemas:

**Problema**: Endpoints retornan 404
- **Solución**: Verificar que userAdRoutes.js está en orden correcto
- **Verificar**: `cat src/app/routes/userAdRoutes.js`

**Problema**: Parámetros no funcionan
- **Solución**: Verificar que API-ENDPOINTS.md está actualizado
- **Verificar**: Comparar con `API-ENDPOINTS-ACTUALIZADO.md`

**Problema**: Postman Collection no sincroniza
- **Solución**: Reimportar collection desde archivo actualizado
- **Verificar**: Contar requests en Postman (debe ser 18)

---

## 📚 Documentos de Referencia

1. **REVISION-COMPLETA-MICROSERVICIO.md** - Análisis detallado
2. **RESUMEN-EJECUTIVO-REVISION.md** - Resumen ejecutivo
3. **API-ENDPOINTS-ACTUALIZADO.md** - Documentación corregida
4. **Esta guía** - Instrucciones paso a paso

---

**Tiempo Total Estimado**: 1-2 horas  
**Dificultad**: BAJA  
**Riesgo**: BAJO

✅ **LISTO PARA IMPLEMENTAR**
