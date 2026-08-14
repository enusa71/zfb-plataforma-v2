#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🚀 Iniciando setup de ZFB Plataforma...${NC}"

# Go to project root
cd "$(dirname "$0")/.."

echo -e "${YELLOW}📦 Paso 1: Construir imágenes Docker...${NC}"
docker-compose build
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Error al construir imágenes${NC}"
  exit 1
fi

echo -e "${YELLOW}🐳 Paso 2: Levantar contenedores...${NC}"
docker-compose up -d
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Error al levantar contenedores${NC}"
  exit 1
fi

echo -e "${YELLOW}⏳ Paso 3: Esperar a que BD esté lista (20 segundos)...${NC}"
sleep 20

echo -e "${YELLOW}🗄️ Paso 4: Ejecutar migraciones de BD...${NC}"
docker-compose exec -T backend npx prisma migrate deploy
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Error en migraciones${NC}"
  exit 1
fi

echo -e "${YELLOW}✅ Paso 5: Verificar estado...${NC}"
docker-compose ps

echo -e "${GREEN}✅ Setup completado exitosamente!${NC}"
echo -e "${GREEN}Frontend: http://localhost:3000${NC}"
echo -e "${GREEN}Backend: http://localhost:3001${NC}"
echo -e "${GREEN}BD: localhost:5434${NC}"
