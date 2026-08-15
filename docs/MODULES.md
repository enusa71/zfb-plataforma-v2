cat > ~/zfb-plataforma-v2/docs/MODULES.md << 'EOFILE'
# MODULES: Estructura de Módulos

## 🏗️ Módulos Principales

### 1. Módulo: Usuarios
**Ubicación:** Backend: backend/src/routes/usuarios.routes.js, backend/src/controllers/usuarios.controller.js, backend/src/services/usuarios.service.js, Frontend: frontend/src/views/Usuarios.vue
**Responsabilidad:** Gestionar usuarios del sistema (crear, leer, actualizar, eliminar, autenticación)
**BD Tablas:** usuarios (id, email, password_hash, nombre, rol, activo), roles (id, nombre, permisos)
**Endpoints:** POST /api/usuarios/login, POST /api/usuarios/register, GET /api/usuarios/:id, PUT /api/usuarios/:id, DELETE /api/usuarios/:id

### 2. Módulo: Mantenimiento
**Ubicación:** Backend: backend/src/routes/mantenimiento.routes.js, backend/src/controllers/mantenimiento.controller.js, backend/src/services/mantenimiento.service.js, Frontend: frontend/src/views/Mantenimiento.vue
**Responsabilidad:** Gestionar órdenes de trabajo de mantenimiento
**BD Tablas:** mantenimientos (id, numero_orden, activo_id, usuario_id, estado, fecha_creacion), fotos_mantenimiento (id, mantenimiento_id, url_s3, tipo)
**Endpoints:** POST /api/mantenimiento/ordenes, GET /api/mantenimiento/ordenes, GET /api/mantenimiento/ordenes/:id, PUT /api/mantenimiento/ordenes/:id

### 3. Módulo: Activos
**Ubicación:** Backend: backend/src/routes/activos.routes.js, backend/src/controllers/activos.controller.js, backend/src/services/activos.service.js, Frontend: frontend/src/views/Activos.vue
**Responsabilidad:** Gestionar equipos/máquinas a mantener
**BD Tablas:** activos (id, codigo, nombre, descripcion, ubicacion, estado)
**Endpoints:** GET /api/activos, POST /api/activos, GET /api/activos/:id, PUT /api/activos/:id

## 📁 Estructura Backend
backend/ contiene: src/routes/ (usuarios.routes.js, mantenimiento.routes.js, activos.routes.js, index.js), src/controllers/ (usuarios.controller.js, mantenimiento.controller.js, activos.controller.js), src/services/ (usuarios.service.js, mantenimiento.service.js, activos.service.js), src/middlewares/ (auth.middleware.js, validator.middleware.js), src/utils/ (errors.js), prisma/ (schema.prisma), server.js

## 📁 Estructura Frontend
frontend/ contiene: src/views/ (Usuarios.vue, Mantenimiento.vue, Activos.vue, Login.vue), src/components/ (Header.vue, Footer.vue, UserForm.vue, Table.vue), src/stores/ (auth.store.js, usuarios.store.js, ui.store.js), src/services/ (api.js, usuarios.api.js, mantenimiento.api.js, activos.api.js), src/router/ (index.js), App.vue, main.js

## 🔄 Flujo de Agregar Nueva Funcionalidad
1. Modelo (BD): backend/prisma/schema.prisma
2. Migration: npx prisma migrate dev --name feature_name
3. Backend API: Ruta en backend/src/routes/, Controlador en backend/src/controllers/, Servicio en backend/src/services/
4. Frontend: Vista en frontend/src/views/, API Client en frontend/src/services/, Store en frontend/src/stores/, Router en frontend/src/router/index.js
5. Test: Postman (backend) + Dev tools (frontend)
6. Commit: git commit -m "feat: Agregar nueva funcionalidad"

Versión: 1.0
Última actualización: 2026-08-14
EOFILE
