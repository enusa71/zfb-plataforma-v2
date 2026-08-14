#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}💾 Iniciando backup de BD...${NC}"

# Ir a directorio del script
SCRIPT_DIR="$(dirname "$0")"
BACKUP_DIR="$SCRIPT_DIR/../backups"

# Crear carpeta backups si no existe
mkdir -p "$BACKUP_DIR"

# Nombre del archivo con timestamp
BACKUP_FILE="$BACKUP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql"

echo -e "${YELLOW}📁 Carpeta backup: $BACKUP_DIR${NC}"
echo -e "${YELLOW}📄 Archivo: $BACKUP_FILE${NC}"

# Ejecutar pg_dump desde el contenedor de BD
docker-compose exec -T db pg_dump -U zfb_user -d zfb_plataforma > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo -e "${GREEN}✅ Backup exitoso!${NC}"
  echo -e "${GREEN}Tamaño: $SIZE${NC}"
  echo -e "${GREEN}Ruta: $BACKUP_FILE${NC}"
else
  echo -e "${RED}❌ Error en backup${NC}"
  exit 1
fi
