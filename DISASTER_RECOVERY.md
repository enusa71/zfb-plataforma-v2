# DISASTER RECOVERY: Plan de Recuperación

## 🎯 Objetivo

Recuperar ZFB Plataforma completamente funcional desde cero en menos de 1 hora.

---

## 🚨 Plan Completo: Reconstruir desde Cero (45 min)

### FASE 1: PREPARACIÓN (5 min)

```bash
ssh soporte@10.2.101.62
cd /home/soporte
rm -rf zfb-plataforma-v2
mkdir -p zfb-plataforma-v2
cd zfb-plataforma-v2
```

### FASE 2: CLONAR CÓDIGO (3 min)

```bash
git clone https://github.com/enusa71/zfb-plataforma-v2.git .
ls -la
```

### FASE 3: CONFIGURAR ENTORNO (5 min)

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
nano backend/.env
nano frontend/.env
```

### FASE 4: LEVANTAR SERVICIOS (10 min)

```bash
docker-compose build
docker-compose -f docker-compose.prod.yml up -d
sleep 30
docker-compose exec backend npx prisma migrate deploy
docker-compose ps
```

### FASE 5: RESTAURAR DATOS (15 min)

```bash
ls -lh backups/backup_*.sql | tail -1
bash scripts/restore.sh backups/backup_FECHA_HORA.sql
```

### FASE 6: VERIFICACIÓN FINAL (5 min)

```bash
bash scripts/healthcheck.sh
docker-compose logs backend | tail -20
```

---

## ⏱️ TIMELINE TOTAL

FASE 1: 5 min
FASE 2: 3 min
FASE 3: 5 min
FASE 4: 10 min
FASE 5: 15 min
FASE 6: 5 min
TOTAL: 43 minutos

---

## 🆘 SI ALGO FALLA

### "Cannot connect to Docker daemon"
```bash
sudo systemctl start docker
```

### "git clone falla"
```bash
git clone https://github.com/enusa71/zfb-plataforma-v2.git .
```

### "Restauración de BD falla"
```bash
docker-compose logs db
docker-compose exec db psql -U zfb_user -d zfb_plataforma < backups/backup.sql
```

---

Versión: 1.0
Última actualización: 2026-08-14
