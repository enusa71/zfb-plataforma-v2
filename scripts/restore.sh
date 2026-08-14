#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

if [ -z "$1" ]; then
  echo -e "${RED}❌ Uso: bash restore.sh <archivo_backup.sql>${NC}"
  echo -e "${YELLOW}Ejemplo: bash restore.sh backups/backup_20260814_143000.sql${NC}"
  exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
  echo -e "${RED}❌ Archivo no existe: $BACKUP_FILE${NC}"
  exit 1
fi

echo -e "${YELLOW}⚠️  ADVERTENCIA: Esto borrará la BD actual y restaurará desde backup${NC}"
echo -e "${YELLOW}Archivo: $BACKUP_FILE${NC}"
read -p "¿Continuar? (s/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Ss]$ ]]; then
  echo -e "${YELLOW}Cancelado.${NC}"
  exit 1
fi

echo -e "${YELLOW}🔄 Restaurando BD desde backup...${NC}"

# Eliminar BD existente y crear nueva
docker-compose exec -T db psql -U zfb_user -d zfb_plataforma -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Restaurar desde backup
docker-compose exec -T db psql -U zfb_user -d zfb_plataforma < "$BACKUP_FILE"

if [ $? -eq 0 ]; then
  echo -e "${GREEN}✅ Restauración exitosa!${NC}"
  echo -e "${GREEN}BD restaurada desde: $BACKUP_FILE${NC}"
else
  echo -e "${RED}❌ Error en restauración${NC}"
  exit 1
fi
