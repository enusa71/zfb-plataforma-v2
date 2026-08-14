# CONTEXTO COMPLETO - WPA INDUSTRIAL

## 🏗️ PROYECTO

WPA Industrial - Sistema de gestión de mantenimiento y seguridad para Zona Franca

**Arquitectura:** Frontend Vue.js + Backend Node.js + PostgreSQL + AWS S3  
**Infraestructura:** VM Ubuntu 24.04 en Proxmox (10.2.101.60) con Nginx como proxy inverso  
**URL Frontend:** https://10.2.101.60  
**URL API:** https://10.2.101.60/api  
**URL Health:** https://10.2.101.60/api/health  

## 📁 ESTRUCTURA DE CARPETAS
~/wpa/
├── frontend/
│ ├── src/
│ │ ├── views/
│ │ ├── components/
│ │ ├── stores/
│ │ ├── services/
│ │ └── router/
│ └── dist/
├── backend/
│ ├── src/
│ │ ├── controllers/
│ │ ├── routes/
│ │ ├── models/
│ │ ├── middleware/
│ │ └── services/
│ ├── server.js
│ └── .env
└── migrations/


## 🗄️ BASE DE DATOS

**Nombre:** wpa_industrial  
**Usuario:** wpa_user  
**Contraseña:** Seguro2026!  
**Puerto:** 5433  

### Tablas principales:
- areas (id, nombre) - 1=Mantenimiento, 2=Seguridad
- usuarios (id, nombre, email, password_hash, rol, area_id)
- activos (id, codigo, nombre, tipo, ubicacion, area_id)
- mantenimientos (id, activo_id, tipo, observaciones, area_id, fecha)
- fotos (id, mantenimiento_id, url_s3, subida_s3)

## 🔐 AUTENTICACIÓN Y PERMISOS

**JWT:** localStorage, Header: `Authorization: Bearer [token]`

### Roles:
| Rol | Permisos |
|-----|----------|
| Admin | CRUD completo, todas las áreas |
| Supervisor | CRUD (sin eliminar), solo su área |
| Técnico | Solo lectura, solo su área |

## 📡 ENDPOINTS PRINCIPALES

### Autenticación
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/verify

### Usuarios
- GET /api/usuarios
- GET /api/usuarios/me
- GET /api/usuarios/areas (solo admin)
- POST /api/usuarios
- PUT /api/usuarios/:id
- DELETE /api/usuarios/:id

### Activos
- GET /api/activos
- POST /api/activos
- PUT /api/activos/:id
- DELETE /api/activos/:id

### Mantenimientos
- GET /api/mantenimientos
- POST /api/mantenimientos
- PUT /api/mantenimientos/:id
- DELETE /api/mantenimientos/:id

### Fotos (AWS S3)
- POST /api/upload
- GET /api/fotos/:id
- DELETE /api/fotos/:id

## 🔑 USUARIOS DE PRUEBA

| Usuario | Contraseña | Rol | Área |
|---------|------------|-----|------|
| admin3 | admin123 | Admin | Mantenimiento |
| mantenimiento1 | admin123 | Técnico | Mantenimiento |
| seguridad1 | admin123 | Técnico | Seguridad |
| lbotero | admin123 | Admin | Seguridad |

## 🛠️ CONFIGURACIÓN Y DEPLOY

### Nginx
```nginx
server {
    listen 80;
    listen 443 ssl;
    server_name 10.2.101.60;
    
    ssl_certificate /etc/ssl/certs/nginx-selfsigned.crt;
    ssl_certificate_key /etc/ssl/private/nginx-selfsigned.key;
    
    location / {
        root /var/www/wpa-frontend;
        try_files $uri $uri/ /index.html;
    }
    
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# /etc/systemd/system/wpa-api.service
[Unit]
Description=WPA Industrial API
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/wpa/backend
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target

PORT=3000
DB_HOST=localhost
DB_PORT=5433
DB_NAME=wpa_industrial
DB_USER=wpa_user
DB_PASSWORD=Seguro2026!
JWT_SECRET=tu_jwt_secret_aqui
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_BUCKET=kopias

{
  "express": "^4.18.2",
  "jsonwebtoken": "^9.0.0",
  "bcrypt": "^5.1.0",
  "pg": "^8.10.0",
  "aws-sdk": "^2.1400.0",
  "cors": "^2.8.5",
  "dotenv": "^16.0.3"
}

{
  "vue": "^3.3.4",
  "vue-router": "^4.2.4",
  "pinia": "^2.1.6",
  "axios": "^1.4.0",
  "vite": "^4.4.5"
}

# Reiniciar API
sudo systemctl restart wpa-api

# Ver logs API
sudo journalctl -u wpa-api -n 50 --no-pager

# Ver logs en tiempo real
sudo journalctl -u wpa-api -f

# Reconstruir frontend
cd ~/wpa/frontend
npm run build
sudo cp -r dist/* /var/www/wpa-frontend/
sudo systemctl reload nginx

# Conectar a PostgreSQL
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial

# Ver contenedores
docker ps

# Ver estado de servicios
sudo systemctl status wpa-api
sudo systemctl status nginx


PROBLEMAS CONOCIDOS
Problema	Solución
502 Bad Gateway	sudo systemctl restart wpa-api
"Sin área" en formulario	UPDATE usuarios SET area_id = 1 WHERE id = X
Fotos no se ven	Verificar credenciales AWS
Cámara no funciona	Usar HTTPS: https://10.2.101.60

URLS DE ACCESO
Servicio	URL
Frontend WPA	https://10.2.101.60
API Health	https://10.2.101.60/api/health
n8n	http://10.2.101.60:5678
Portainer	https://10.2.101.60:9443

FUNCIONALIDADES IMPLEMENTADAS

    VM Ubuntu 24.04 configurada

    PostgreSQL en Docker

    Nginx como proxy inverso

    Certificado SSL autofirmado

    API REST con JWT

    CRUD completo de usuarios

    CRUD completo de activos

    Registro de mantenimientos

    Dashboard con estadísticas

    Multi-área (Mantenimiento/Seguridad)

    RBAC (Admin/Supervisor/Técnico)

    AWS S3 para fotos

    Pre-signed URLs

    Filtros en tiempo real

NOTAS IMPORTANTES

    Las fotos se guardan en S3 con URL firmada (Pre-signed URLs)

    El bucket kopias NO es público (se usa Pre-signed URLs)

    La WPA funciona en HTTPS con certificado autofirmado

    Los permisos se gestionan por rol: Admin, Supervisor, Técnico

    Cada usuario solo ve los datos de su área (excepto Admin)

Última actualización: 2026-07-07
Estado del proyecto: En desarrollo activo


## 📡 ENDPOINTS DE LA API

### Autenticación
- POST /api/auth/login - Iniciar sesión
- POST /api/auth/logout - Cerrar sesión
- GET /api/auth/verify - Verificar token

### Usuarios
- GET /api/usuarios - Listar usuarios
- GET /api/usuarios/me - Usuario actual
- GET /api/usuarios/areas - Todas las áreas (solo admin)
- POST /api/usuarios - Crear usuario
- PUT /api/usuarios/:id - Actualizar usuario
- DELETE /api/usuarios/:id - Eliminar usuario

### Activos
- GET /api/activos - Listar activos
- POST /api/activos - Crear activo
- PUT /api/activos/:id - Actualizar activo
- DELETE /api/activos/:id - Eliminar activo

### Mantenimientos
- GET /api/mantenimientos - Listar mantenimientos
- POST /api/mantenimientos - Crear mantenimiento
- PUT /api/mantenimientos/:id - Actualizar mantenimiento
- DELETE /api/mantenimientos/:id - Eliminar mantenimiento

### Fotos (AWS S3)
- POST /api/upload - Subir foto
- GET /api/fotos/:id - Obtener URL
- DELETE /api/fotos/:id - Eliminar foto

## 🎨 FRONTEND - COMPONENTES PRINCIPALES

### Dashboard.vue
- Estadísticas generales
- Top 5 activos
- Filtros en tiempo real

### Login.vue
- Formulario de autenticación
- Validación en tiempo real

### CrearUsuario.vue
- Selector de área (Admin: dropdown, No-admin: readonly)
- Validación de email

### ListaUsuarios.vue
- Tabla con filtros
- Acciones según rol

### ListaActivos.vue
- CRUD con permisos
- Búsqueda en tiempo real

### RegistrarMantenimiento.vue
- Autocomplete de activos
- Fotos con cámara
- Pre-signed URLs

## 📦 DEPENDENCIAS PRINCIPALES

### Backend
```json
{
  "express": "^4.18.2",
  "jsonwebtoken": "^9.0.0",
  "bcrypt": "^5.1.0",
  "pg": "^8.10.0",
  "aws-sdk": "^2.1400.0",
  "cors": "^2.8.5",
  "dotenv": "^16.0.3"
}
{
  "vue": "^3.3.4",
  "vue-router": "^4.2.4",
  "pinia": "^2.1.6",
  "axios": "^1.4.0",
  "vite": "^4.4.5"
}
# Reiniciar API
sudo systemctl restart wpa-api

# Ver logs API
sudo journalctl -u wpa-api -n 50 --no-pager

# Ver logs en tiempo real
sudo journalctl -u wpa-api -f

# Reconstruir frontend
cd ~/wpa/frontend && npm run build && sudo cp -r dist/* /var/www/wpa-frontend/ && sudo systemctl reload nginx

# Conectar a PostgreSQL
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial

# Ver contenedores
docker ps

# Ver estado de servicios
sudo systemctl status wpa-api
sudo systemctl status nginx
Problema	Síntoma	Solución
502 Bad Gateway	API no responde	sudo systemctl restart wpa-api
"Sin área" en formulario	area_id = NULL	UPDATE usuarios SET area_id = 1 WHERE id = X
Fotos no se ven	Pre-signed URL expirada	Verificar credenciales AWS
Cámara no funciona	Sin HTTPS	Usar https://10.2.101.60

FUNCIONALIDADES IMPLEMENTADAS

    VM Ubuntu 24.04 configurada

    PostgreSQL en Docker

    Nginx como proxy inverso

    Certificado SSL autofirmado

    API REST con JWT

    CRUD completo de usuarios

    CRUD completo de activos

    Registro de mantenimientos

    Dashboard con estadísticas

    Multi-área (Mantenimiento/Seguridad)

    RBAC (Admin/Supervisor/Técnico)

    AWS S3 para fotos

    Pre-signed URLs

    Filtros en tiempo real

---

## 🔧 PASO 3: VERIFICAR LA BASE DE DATOS

Ahora que el contexto está completo, veamos tu base de datos real:

```bash
# Ver la estructura de la tabla usuarios
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial -c "\d usuarios"

# Ver todas las tablas
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial -c "\dt"

# Ver los datos de usuarios
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial -c "SELECT * FROM usuarios;"

# Ver las áreas
docker exec -it wpa_postgres psql -U wpa_user -d wpa_industrial -c "SELECT * FROM areas;"

