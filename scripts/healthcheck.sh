#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🏥 Verificando salud de ZFB Plataforma...${NC}"
echo ""

CHECKS_PASSED=0
CHECKS_TOTAL=4

# Check 1: Docker containers
echo -e "${YELLOW}Check 1/4: Contenedores Docker...${NC}"
RUNNING=$(docker-compose ps --services --filter "status=running" | wc -l)
TOTAL=$(docker-compose ps --services | wc -l)

if [ "$RUNNING" -eq "$TOTAL" ] && [ "$RUNNING" -gt 0 ]; then
  echo -e "${GREEN}✅ Todos los contenedores están corriendo ($RUNNING/$TOTAL)${NC}"
  ((CHECKS_PASSED++))
else
  echo -e "${RED}❌ Algunos contenedores no están corriendo ($RUNNING/$TOTAL)${NC}"
fi
echo ""

# Check 2: Frontend
echo -e "${YELLOW}Check 2/4: Frontend (Vue)...${NC}"
if curl -s http://localhost:3000 > /dev/null 2>&1; then
  echo -e "${GREEN}✅ Frontend respondiendo en http://localhost:3000${NC}"
  ((CHECKS_PASSED++))
else
  echo -e "${RED}❌ Frontend NO responde${NC}"
fi
echo ""

# Check 3: Backend
echo -e "${YELLOW}Check 3/4: Backend (Express)...${NC}"
if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
  echo -e "${GREEN}✅ Backend respondiendo en http://localhost:3001${NC}"
  ((CHECKS_PASSED++))
else
  echo -e "${RED}❌ Backend NO responde${NC}"
fi
echo ""

# Check 4: Database
echo -e "${YELLOW}Check 4/4: Base de datos (PostgreSQL)...${NC}"
if docker-compose exec -T db pg_isready -U zfb_user > /dev/null 2>&1; then
  echo -e "${GREEN}✅ BD conectada en localhost:5434${NC}"
  ((CHECKS_PASSED++))
else
  echo -e "${RED}❌ BD NO responde${NC}"
fi
echo ""

echo -e "${YELLOW}════════════════════════════════════${NC}"
echo -e "${YELLOW}Resultado: $CHECKS_PASSED/$CHECKS_TOTAL checks pasados${NC}"
echo -e "${YELLOW}════════════════════════════════════${NC}"

if [ "$CHECKS_PASSED" -eq "$CHECKS_TOTAL" ]; then
  echo -e "${GREEN}🟢 SISTEMA OK - Todo funciona correctamente${NC}"
  exit 0
else
  echo -e "${RED}🔴 SISTEMA CON PROBLEMAS - Ver arriba${NC}"
  exit 1
fi
