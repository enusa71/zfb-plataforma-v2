# ENDPOINTS: API Reference

## 🔐 Autenticación

### POST /api/usuarios/login
**Descripción:** Autenticar usuario y obtener JWT token
**Body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "contraseña123"
}
```
**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": "uuid",
    "email": "usuario@ejemplo.com",
    "nombre": "Juan Pérez",
    "rol": "admin"
  }
}
```
**Error (401):**
```json
{"error": "Email o contraseña incorrectos"}
```

### POST /api/usuarios/register
**Descripción:** Registrar nuevo usuario
**Body:**
```json
{
  "email": "nuevo@ejemplo.com",
  "password": "contraseña123",
  "nombre": "Juan Pérez"
}
```
**Response (201):**
```json
{
  "id": "uuid",
  "email": "nuevo@ejemplo.com",
  "nombre": "Juan Pérez"
}
```

---

## 👥 Usuarios

### GET /api/usuarios
**Descripción:** Obtener todos los usuarios
**Headers:** Authorization: Bearer TOKEN
**Response (200):**
```json
[
  {
    "id": "uuid",
    "email": "usuario@ejemplo.com",
    "nombre": "Juan Pérez",
    "rol": "admin",
    "activo": true
  }
]
```

### GET /api/usuarios/:id
**Descripción:** Obtener usuario específico
**Headers:** Authorization: Bearer TOKEN
**Response (200):**
```json
{
  "id": "uuid",
  "email": "usuario@ejemplo.com",
  "nombre": "Juan Pérez",
  "rol": "admin",
  "activo": true
}
```

### PUT /api/usuarios/:id
**Descripción:** Actualizar usuario
**Headers:** Authorization: Bearer TOKEN
**Body:**
```json
{
  "nombre": "Juan Carlos Pérez",
  "rol": "operario"
}
```
**Response (200):**
```json
{
  "id": "uuid",
  "email": "usuario@ejemplo.com",
  "nombre": "Juan Carlos Pérez",
  "rol": "operario"
}
```

### DELETE /api/usuarios/:id
**Descripción:** Eliminar usuario
**Headers:** Authorization: Bearer TOKEN
**Response (204):** Sin contenido

---

## 🛠️ Mantenimiento

### GET /api/mantenimiento/ordenes
**Descripción:** Obtener todas las órdenes de mantenimiento
**Headers:** Authorization: Bearer TOKEN
**Query Params:** ?estado=pendiente&activo_id=uuid
**Response (200):**
```json
[
  {
    "id": "uuid",
    "numero_orden": "MT-2026-001",
    "activo_id": "uuid",
    "usuario_id": "uuid",
    "estado": "pendiente",
    "fecha_creacion": "2026-08-14T14:30:00Z"
  }
]
```

### POST /api/mantenimiento/ordenes
**Descripción:** Crear nueva orden de mantenimiento
**Headers:** Authorization: Bearer TOKEN
**Body:**
```json
{
  "numero_orden": "MT-2026-002",
  "activo_id": "uuid-del-activo",
  "descripcion": "Mantenimiento preventivo"
}
```
**Response (201):**
```json
{
  "id": "uuid",
  "numero_orden": "MT-2026-002",
  "activo_id": "uuid",
  "usuario_id": "uuid",
  "estado": "pendiente",
  "fecha_creacion": "2026-08-14T14:35:00Z"
}
```

### GET /api/mantenimiento/ordenes/:id
**Descripción:** Obtener orden específica
**Headers:** Authorization: Bearer TOKEN
**Response (200):**
```json
{
  "id": "uuid",
  "numero_orden": "MT-2026-001",
  "activo": {"id": "uuid", "nombre": "Compresor A"},
  "usuario": {"id": "uuid", "nombre": "Juan Pérez"},
  "estado": "completado",
  "fotos": [
    {"id": "uuid", "url_s3": "https://...", "tipo": "antes"},
    {"id": "uuid", "url_s3": "https://...", "tipo": "despues"}
  ]
}
```

### PUT /api/mantenimiento/ordenes/:id
**Descripción:** Actualizar orden
**Headers:** Authorization: Bearer TOKEN
**Body:**
```json
{
  "estado": "completado",
  "observaciones": "Mantenimiento completado exitosamente"
}
```
**Response (200):** Orden actualizada

### POST /api/mantenimiento/ordenes/:id/fotos
**Descripción:** Agregar foto a orden
**Headers:** Authorization: Bearer TOKEN, Content-Type: multipart/form-data
**Body:** file (imagen), tipo (antes/despues)
**Response (201):**
```json
{
  "id": "uuid",
  "mantenimiento_id": "uuid",
  "url_s3": "https://s3.amazonaws.com/...",
  "tipo": "antes"
}
```

---

## 🏗️ Activos

### GET /api/activos
**Descripción:** Obtener todos los activos
**Headers:** Authorization: Bearer TOKEN
**Response (200):**
```json
[
  {
    "id": "uuid",
    "codigo": "ACT-001",
    "nombre": "Compresor A",
    "descripcion": "Compresor de aire principal",
    "ubicacion": "Área de producción",
    "estado": "operativo"
  }
]
```

### POST /api/activos
**Descripción:** Crear nuevo activo
**Headers:** Authorization: Bearer TOKEN
**Body:**
```json
{
  "codigo": "ACT-002",
  "nombre": "Compresor B",
  "descripcion": "Compresor de aire secundario",
  "ubicacion": "Área de pruebas"
}
```
**Response (201):** Activo creado

### GET /api/activos/:id
**Descripción:** Obtener activo específico
**Headers:** Authorization: Bearer TOKEN
**Response (200):** Detalle del activo

### PUT /api/activos/:id
**Descripción:** Actualizar activo
**Headers:** Authorization: Bearer TOKEN
**Body:**
```json
{
  "nombre": "Compresor A (Reparado)",
  "estado": "operativo"
}
```
**Response (200):** Activo actualizado

---

## ⚠️ Códigos de Error Comunes

| Código | Significado |
|--------|-------------|
| 200 | OK - Exitoso |
| 201 | Created - Recurso creado |
| 400 | Bad Request - Datos inválidos |
| 401 | Unauthorized - Token inválido/expirado |
| 403 | Forbidden - Sin permisos |
| 404 | Not Found - Recurso no existe |
| 500 | Internal Server Error - Error del servidor |

---

## 📝 Notas

- Todos los endpoints requieren Authorization header con JWT token (excepto /login y /register)
- Formato: Authorization: Bearer TOKEN
- Tokens expiran después de 24 horas
- Las fotos se almacenan en AWS S3, no en BD

Versión: 1.0
Última actualización: 2026-08-14
