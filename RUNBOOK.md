# RUNBOOK: Solución de Problemas ZFB Plataforma

## 🎯 Formato

Cada problema tiene:
- **Síntoma:** Qué ves que está mal
- **Causa probable:** Por qué pasó
- **Solución:** Pasos para arreglarlo
- **Verificación:** Cómo confirmar que funciona

---

## 🐳 PROBLEMAS DOCKER

### Problema 1: "Cannot connect to Docker daemon"

**Síntoma:** Error: Cannot connect to Docker daemon at unix:///var/run/docker.sock

**Causa probable:** Docker no está corriendo, Usuario sin permisos

**Solución:**
```bash
sudo systemctl start docker
sudo usermod -aG docker $USER
newgrp docker
docker ps
```

---

### Problema 2: "no space left on device"

**Síntoma:** Error: no space left on device

**Causa probable:** Disco lleno

**Solución:**
```bash
df -h
docker system prune -a --volumes
df -h
```

---

### Problema 3: "container failed to start"

**Síntoma:** Container exited with code 1

**Causa probable:** Errores en configuración, Puerto ya en uso

**Solución:**
```bash
docker-compose logs backend
netstat -tulpn | grep LISTEN
sudo lsof -ti:3001 | xargs kill -9
docker-compose up -d
```

---

## 🗄️ PROBLEMAS BASE DE DATOS

### Problema 4: "could not connect to server"

**Síntoma:** Error: could not connect to server

**Causa probable:** BD no está corriendo

**Solución:**
```bash
docker-compose ps db
docker-compose up -d db
sleep 20
docker-compose exec db pg_isready -U zfb_user
```

---

### Problema 5: "password authentication failed"

**Síntoma:** FATAL: password authentication failed for user "zfb_user"

**Causa probable:** Contraseña incorrecta en .env

**Solución:**
```bash
cat backend/.env | grep DB_PASSWORD
nano backend/.env
docker-compose restart db
sleep 20
```

---

### Problema 6: "relation does not exist"

**Síntoma:** error: relation "usuarios" does not exist

**Causa probable:** Migraciones no se ejecutaron

**Solución:**
```bash
docker-compose exec backend npx prisma migrate deploy
docker-compose exec db psql -U zfb_user -d zfb_plataforma -c "\dt"
```

---

## 🌐 PROBLEMAS FRONTEND (Vue)

### Problema 7: "Cannot find module '@/components/...'"

**Síntoma:** Module not found: Can't resolve '@/components/Header'

**Causa probable:** node_modules no instalado

**Solución:**
```bash
docker-compose exec frontend rm -rf node_modules
docker-compose exec frontend npm install
docker-compose restart frontend
```

---

### Problema 8: "Port 3000 is already allocated"

**Síntoma:** Error: Port 3000 is already allocated

**Causa probable:** Otro proceso usa puerto 3000

**Solución:**
```bash
sudo lsof -i :3000
sudo kill -9 PID
docker-compose up -d
```

---

### Problema 9: "CORS error"

**Síntoma:** Access to XMLHttpRequest has been blocked by CORS policy

**Causa probable:** Backend no permite requests desde frontend

**Solución:**
```bash
docker-compose logs backend | grep -i cors
docker-compose build backend
docker-compose up -d
```

---

## 🔌 PROBLEMAS BACKEND (Express)

### Problema 10: "Cannot find module 'express'"

**Síntoma:** Error: Cannot find module 'express'

**Causa probable:** node_modules no instalado

**Solución:**
```bash
docker-compose build backend
docker-compose exec backend npm install
docker-compose restart backend
```

---

### Problema 11: "listen EADDRINUSE: address already in use :::3001"

**Síntoma:** Error: listen EADDRINUSE: address already in use :::3001

**Causa probable:** Otro proceso usa puerto 3001

**Solución:**
```bash
docker-compose down
sleep 5
docker-compose up -d
docker-compose ps
```

---

### Problema 12: "JWT token expired"

**Síntoma:** {"error": "JWT token expired"}

**Causa probable:** Token expiró

**Solución:**
```bash
# Hacer login nuevamente
# Frontend limpia localStorage y redirige a login
docker-compose logs backend | grep JWT
```

---

## 🔒 PROBLEMAS SEGURIDAD

### Problema 13: "SSL certificate not found"

**Síntoma:** Error: ENOENT: no such file or directory, open '/etc/nginx/ssl/cert.pem'

**Causa probable:** Certificado SSL no generado

**Solución:**
```bash
mkdir -p certs
openssl req -x509 -newkey rsa:4096 -nodes -out certs/cert.pem -keyout certs/key.pem -days 365
docker-compose up -d
```

---

### Problema 14: "401 Unauthorized"

**Síntoma:** {"error": "Unauthorized"} Status: 401

**Causa probable:** Token no enviado, Token inválido

**Solución:**
```bash
# En browser console:
localStorage.getItem('token')
# Si no existe: hacer login
docker-compose logs backend | grep -i auth
```

---

## 📊 PROBLEMAS MIGRACIONES

### Problema 15: "Cannot find migration file"

**Síntoma:** Error: Cannot find migration file

**Causa probable:** Migration file fue eliminado

**Solución:**
```bash
docker-compose exec backend npx prisma migrate status
docker-compose exec backend npx prisma migrate deploy
```

---

### Problema 16: "Prisma schema validation error"

**Síntoma:** Prisma schema validation error

**Causa probable:** Error sintaxis en schema.prisma

**Solución:**
```bash
docker-compose exec backend npx prisma validate
nano backend/prisma/schema.prisma
docker-compose exec backend npx prisma validate
```

---

## 🔄 PROBLEMAS BACKUP/RESTORE

### Problema 17: "Backup file not found"

**Síntoma:** bash scripts/restore.sh - Archivo no existe

**Causa probable:** Ruta incorrecto del backup

**Solución:**
```bash
ls -la backups/
ls -lh backups/backup_*.sql | tail -5
bash scripts/restore.sh backups/backup_20260814_143000.sql
```

---

### Problema 18: "Permission denied" en backup

**Síntoma:** bash scripts/backup.sh - Permission denied

**Causa probable:** Script no es ejecutable

**Solución:**
```bash
chmod +x scripts/backup.sh
bash scripts/backup.sh
```

---

## ⚕️ VERIFICACIONES DE SALUD

### Problema 19: "healthcheck.sh falla"

**Síntoma:** bash scripts/healthcheck.sh - Algunos checks fallando

**Causa probable:** Algún servicio no está corriendo

**Solución:**
```bash
bash scripts/healthcheck.sh
docker-compose logs frontend
docker-compose logs backend
docker-compose logs db
docker-compose restart frontend
```

---

### Problema 20: "Todos los checks fallan"

**Síntoma:** bash scripts/healthcheck.sh - 0/4 checks

**Causa probable:** Docker no está corriendo

**Solución:**
```bash
docker ps
sudo systemctl start docker
docker-compose config
docker-compose down -v
docker-compose up -d
sleep 30
bash scripts/healthcheck.sh
```

---

## 🚨 EMERGENCIA: "TODO está roto"

**Última opción (NUCLEAR):**

```bash
bash scripts/backup.sh
docker-compose down -v
docker system prune -a --volumes
sudo systemctl restart docker
docker-compose up -d
sleep 30
bash scripts/healthcheck.sh
```

---

**Versión:** 1.0  
**Última actualización:** 2026-08-14
