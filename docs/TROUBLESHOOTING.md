# TROUBLESHOOTING: Preguntas Frecuentes

## ❓ Preguntas Generales

### P: ¿Cómo reseteao mi contraseña?
**R:** Accede como admin y ve a /admin/usuarios, luego haz click en el usuario y cambia su contraseña. Alternativamente, el usuario puede hacer click en "Olvídé mi contraseña" en login.

### P: ¿Cómo cambio mi rol de usuario?
**R:** Solo un admin puede cambiar roles. Pide al admin que vaya a /admin/usuarios y edite tu rol.

### P: ¿Cuánto tiempo dura mi sesión?
**R:** 24 horas. Después debe hacer login nuevamente.

### P: ¿Dónde se almacenan las fotos?
**R:** En AWS S3, no localmente. Esto permite que sean accesibles desde cualquier lugar.

---

## 🔐 Problemas de Autenticación

### P: "Token expirado" - ¿Qué hago?
**R:** Tu sesión expiró (máximo 24 horas). Haz login nuevamente.
**Solución:**
1. Click en "Logout" o cierra navegador
2. Vuelve a hacer login
3. El token se renueva automáticamente

### P: "Email o contraseña incorrectos" en login
**R:** Verificaste mal el email o contraseña.
**Solución:**
1. Verifica que escribes el email correcto
2. Verifica que escribes la contraseña correcta (mayúsculas/minúsculas importan)
3. Si olvidaste: click en "Olvídé mi contraseña"

### P: "No tienes permisos para esto"
**R:** Tu rol no tiene permiso para esta acción.
**Solución:**
1. Verifica que tu rol es el correcto
2. Pide al admin que te asigne el rol necesario
3. Haz logout y login de nuevo para que se actualice

### P: "Sin autorización" en API
**R:** No enviaste el token en el header.
**Solución:**
```bash
# ❌ Incorrecto (sin token)
curl http://localhost:3001/api/usuarios

# ✅ Correcto (con token)
curl -H "Authorization: Bearer tu_token_aqui" http://localhost:3001/api/usuarios
```

---

## 📱 Problemas de Frontend

### P: Página no carga, queda en blanco
**R:** Probablemente error en JavaScript o backend no responde.
**Solución:**
1. Abre Developer Tools (F12)
2. Ve a "Console" tab
3. Mira si hay error rojo
4. Si dice "Failed to fetch": backend no responde, reinicia docker

### P: "Cannot find module" error
**R:** npm dependencies no instaladas.
**Solución:**
```bash
cd frontend
npm install
npm run dev
```

### P: Cambio código pero no se refleja
**R:** Necesitas hacer "hard refresh" del navegador (limpiar caché).
**Solución:**
- Windows/Linux: Ctrl + Shift + R
- Mac: Cmd + Shift + R
- O abre DevTools (F12) → right-click reload button → "Empty cache and hard refresh"

### P: Tabla no muestra datos
**R:** Probablemente:
1. Datos no existen en BD
2. API endpoint falla
3. Token expirado

**Solución:**
```bash
# 1. Verifica datos en BD
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "SELECT * FROM usuarios LIMIT 5;"

# 2. Verifica API en Postman
# GET http://localhost:3001/api/usuarios
# Header: Authorization: Bearer TOKEN

# 3. Si falla: mira logs
docker-compose logs backend
```

---

## 🔌 Problemas de API/Backend

### P: "POST /api/usuarios/register" retorna 400
**R:** Datos inválidos o faltantes.
**Solución:**
Verifica que estás enviando:
```json
{
  "email": "debe ser email válido",
  "password": "debe tener mínimo 8 caracteres",
  "nombre": "debe tener texto"
}
```

### P: "Connection refused" al conectar a BD
**R:** BD no está corriendo o contraseña incorrecta.
**Solución:**
```bash
# Reinicia BD
docker-compose restart db
sleep 20

# Verifica conexión
docker-compose exec db pg_isready -U zfb_user

# Verifica credenciales en backend/.env
cat backend/.env | grep DB_
```

### P: "duplicate key value violates unique constraint"
**R:** Intentas crear un registro que ya existe (ej: mismo email).
**Solución:**
1. Verifica que el email no existe ya
2. Usa un email único
3. O si necesitas editar: usa PUT en lugar de POST

### P: "Cannot find migration file"
**R:** Migraciones no ejecutadas.
**Solución:**
```bash
docker-compose exec backend npx prisma migrate deploy
```

---

## 💾 Problemas de BD

### P: "relation 'usuarios' does not exist"
**R:** Tablas no creadas (migraciones no ejecutadas).
**Solución:**
```bash
docker-compose exec backend npx prisma migrate deploy
```

### P: ¿Cómo miro los datos en BD?
**R:** Conecta a PostgreSQL:
```bash
# Listar tablas
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "\dt"

# Ver datos de usuarios
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "SELECT * FROM usuarios;"

# Contar registros
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "SELECT COUNT(*) FROM usuarios;"
```

### P: ¿Cómo limpio la BD?
**R:** ⚠️ CUIDADO - esto borra TODO:
```bash
# Opción 1: Resetear con Prisma (recomendado)
docker-compose exec backend npx prisma migrate reset

# Opción 2: Manual (más lento)
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
docker-compose exec backend npx prisma migrate deploy
```

---

## 🐳 Problemas de Docker

### P: "Port 3000 is already allocated"
**R:** Otro proceso ya usa ese puerto.
**Solución:**
```bash
# Ver qué usa el puerto
sudo lsof -i :3000

# Matar el proceso (cambia PID por el número que ves)
sudo kill -9 PID

# O cambiar puerto en docker-compose.yml
# "3000:3000" → "3001:3000"
```

### P: Container keeps crashing
**R:** Hay error en la aplicación.
**Solución:**
```bash
# Ver logs
docker-compose logs backend
docker-compose logs frontend
docker-compose logs db

# Busca línea roja de error
# Googlea el error
# O pide ayuda mostrando el log completo
```

### P: "docker: not found" o "docker-compose: not found"
**R:** Docker no instalado o no en PATH.
**Solución:**
```bash
# Verifica instalación
docker --version
docker-compose --version

# Si no existe: instala Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

---

## 📂 Problemas de Archivos/Backups

### P: ¿Cómo hago un backup manual?
**R:**
```bash
bash scripts/backup.sh
# Archivo se crea en backups/ con timestamp
ls -lh backups/
```

### P: ¿Cómo restauro un backup?
**R:**
```bash
bash scripts/restore.sh backups/backup_20260814_143000.sql
# Responde "s" cuando pregunte
```

### P: "Backup file not found"
**R:** Ruta incorrecto o archivo no existe.
**Solución:**
```bash
# Listar backups disponibles
ls -la backups/

# Usar nombre correcto
bash scripts/restore.sh backups/backup_NOMBRE_CORRECTO.sql
```

---

## 🆘 Problemas Críticos

### P: "Servidor completamente caído" - ¿Qué hago?
**R:** Lee DISASTER_RECOVERY.md
1. Apaga todo: docker-compose down
2. Limpia: docker system prune -a --volumes
3. Reconstruye: docker-compose up -d
4. Restaura BD: bash scripts/restore.sh backups/...
5. Verifica: bash scripts/healthcheck.sh

### P: "Accidentalmente borré datos" - ¿Puedo recuperar?
**R:** Sí, si existe un backup.
```bash
# Ver backups disponibles
ls -lh backups/

# Restaurar desde backup anterior al accidente
bash scripts/restore.sh backups/backup_fecha_antes_accidente.sql
```
⚠️ **Lección:** Hacer backups regularmente. Ver GitHub Actions backup automático.

### P: "¿Quién puede verlo?" - Privacidad de datos
**R:** Solo usuarios autenticados (con token válido) pueden acceder a datos. Cada usuario solo ve datos según su rol y permisos.

---

## 📞 Si nada funciona

**Paso 1:** Lee este documento completo (probablemente tu problema está aquí)

**Paso 2:** Lee RUNBOOK.md (20+ problemas técnicos)

**Paso 3:** Mira los logs:
```bash
docker-compose logs -f
```

**Paso 4:** Intenta reset nuclear:
```bash
bash scripts/backup.sh
docker-compose down -v
docker system prune -a --volumes
sudo systemctl restart docker
docker-compose up -d
sleep 30
bash scripts/healthcheck.sh
```

**Paso 5:** Si sigue fallando, documenta el error completo y pide ayuda.

Versión: 1.0
Última actualización: 2026-08-14
