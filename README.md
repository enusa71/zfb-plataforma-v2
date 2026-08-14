# ZFB Plataforma v2

Sistema de gestión digital para **Zona Franca Barranquilla** - Transformación de procesos a CERO PAPEL.

## 🎯 ¿Qué es esto?

ZFB Plataforma es una aplicación web que digitaliza procesos operacionales en la Zona Franca Barranquilla:

- **Mantenimiento:** Órdenes digitales, activos, repuestos
- **RH:** Certificados de altura, capacitaciones
- **Seguridad:** Control de herramientas y EPP
- **Operaciones:** Dashboard de KPIs y reportes

## 🏗️ Stack Tecnológico

| Componente | Tecnología |
|-----------|-----------|
| Frontend | Vue.js 3 + Vite |
| Backend | Node.js + Express |
| BD | PostgreSQL |
| Infra | Docker + Nginx |
| Cloud | AWS S3 (fotos) |
| Automatización | N8N |

## 🚀 Quick Start (Desarrollo Local)

### Requisitos Previos
- Docker instalado
- Git instalado
- ~30 minutos de tiempo

### Pasos

```bash
# 1. Clonar repositorio
git clone https://github.com/enusa71/zfb-plataforma-v2.git
cd zfb-plataforma-v2

# 2. Copiar variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Levantar servicios
docker-compose -f docker-compose.yml up -d

# 4. Esperar a que esté listo (~20 segundos)
sleep 20

# 5. Verificar que funciona
docker-compose ps
```

### Acceso

- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:3001/api/health

## 📚 Documentación Completa

- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Cómo funciona internamente
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Cómo desplegar a producción
- **[RUNBOOK.md](RUNBOOK.md)** - Soluciones a problemas comunes
- **[DISASTER_RECOVERY.md](DISASTER_RECOVERY.md)** - Plan de recuperación ante desastres

## 🔐 Seguridad

⚠️ **IMPORTANTE:** 
- NUNCA commits `.env` archivos con credenciales
- Todas las credenciales van en variables de entorno

## 📊 Estado del Proyecto

### FASE 0: Blindaje ✅ EN PROGRESO
- Documentación
- Automatización
- CI/CD
- Disaster Recovery

### FASE 1: Mantenimiento "0 Papel" ⏳ PLANEADO
### FASE 2: RH - Certificados ⏳ PLANEADO
### FASE 3: Seguridad ⏳ PLANEADO
### FASE 4: Operaciones ⏳ PLANEADO

---

**Última actualización:** 2026-08-14
**Versión:** 2.0.0
