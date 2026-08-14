# Deployment ZFB Plataforma

## 📍 Dos entornos

| Entorno | Descripción |
|---------|-------------|
| **Desarrollo Local** | Tu computadora (docker-compose.yml) |
| **Producción (VM)** | Servidor en Proxmox (docker-compose.prod.yml) |

---

## 🏠 Desarrollo Local

### Requisitos
- Docker instalado
- Git instalado
- ~30 min

### Pasos

```bash
# 1. Clonar
git clone https://github.com/enusa71/zfb-plataforma-v2.git
cd zfb-plataforma-v2

# 2. Variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Levantar
docker-compose -f docker-compose.yml up -d

# 4. Esperar BD
sleep 20

# 5. Migraciones
docker-compose exec backend npx prisma migrate deploy

# 6. Verificar
bash scripts/healthcheck.sh
```

### Acceso
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

---

## 🚀 Producción (VM Proxmox)

### Requisitos
- VM Ubuntu 24.04
- Docker + Docker Compose
- 8GB RAM mínimo
- 50GB disco mínimo
- IP fija: 10.2.101.62
- Acceso SSH

### Pre-requisitos en VM

```bash
# 1. SSH a VM
ssh soporte@10.2.101.62

# 2. Actualizar sistema
sudo apt update && sudo apt upgrade -y

# 3. Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 4. Agregar usuario a grupo docker
sudo usermod -aG docker $USER
newgrp docker

# 5. Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 6. Verificar instalación
docker --version
docker-compose --version
```

### Deploy a Producción

```bash
# 1. SSH a VM
ssh soporte@10.2.101.62

# 2. Ir a carpeta de proyecto (crear si no existe)
cd /home/soporte/zfb-plataforma-v2 || mkdir -p /home/soporte/zfb-plataforma-v2

# 3. Clonar/actualizar código
git clone https://github.com/enusa71/zfb-plataforma-v2.git .
# O si ya existe: git pull origin main

# 4. Configurar variables de entorno PRODUCCIÓN
cp backend/.env.example backend/.env
# ⚠️ EDITAR backend/.env con valores REALES:
nano backend/.env
# Cambiar:
# DB_PASSWORD=ChangeMe123! → contraseña fuerte real
# JWT_SECRET=your_jwt_secret_here → secret largo aleatorio
# AWS_ACCESS_KEY_ID → credencial real AWS
# AWS_SECRET_ACCESS_KEY → credencial real AWS

# 5. Igual para frontend
cp frontend/.env.example frontend/.env
nano frontend/.env

# 6. Usar docker-compose.prod.yml
docker-compose -f docker-compose.prod.yml build

# 7. Levantar
docker-compose -f docker-compose.prod.yml up -d

# 8. Esperar BD
sleep 30

# 9. Migraciones
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# 10. Verificar
bash scripts/healthcheck.sh

# 11. Ver logs
docker-compose logs -f
```

### Acceso en Producción
- **Frontend:** https://10.2.101.62
- **Backend:** https://10.2.101.62/api

---

## 📊 Diferencias dev vs prod

| Aspecto | Dev | Prod |
|---------|-----|------|
| docker-compose | docker-compose.yml | docker-compose.prod.yml |
| Logs | visible | archivo |
| Restart | manual | auto |
| SSL | NO | SÍ (Nginx) |
| Backups | manual | automático (GitHub Actions) |
| Secrets | valores ejemplo | valores REALES |

---

## 🔄 Actualizar Producción

Cuando hay cambios nuevos en GitHub:

```bash
# 1. SSH a VM
ssh soporte@10.2.101.62
cd /home/soporte/zfb-plataforma-v2

# 2. Traer cambios
git pull origin main

# 3. Reconstruir (si cambió backend/frontend)
docker-compose -f docker-compose.prod.yml build

# 4. Reiniciar
docker-compose -f docker-compose.prod.yml up -d

# 5. Migraciones (si cambió BD)
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# 6. Verificar
bash scripts/healthcheck.sh
```

---

## 🛑 Detener Producción

```bash
cd /home/soporte/zfb-plataforma-v2
docker-compose -f docker-compose.prod.yml down
```

---

## 💾 Backups en Producción

Automático (GitHub Actions ejecuta `bash scripts/backup.sh` cada día a las 2am).

Manual:
```bash
cd /home/soporte/zfb-plataforma-v2
bash scripts/backup.sh
```

---

**Versión:** 1.0  
**Última actualización:** 2026-08-14
