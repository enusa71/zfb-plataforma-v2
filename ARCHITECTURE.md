# Arquitectura ZFB Plataforma

## 🏗️ Visión General

## 🔄 Ciclo de Desarrollo

Para agregar una nueva funcionalidad:

1. **Frontend:** Crear vista/componente
2. **Backend:** Crear ruta + controlador + servicio
3. **BD:** Actualizar schema.prisma
4. **Tests:** Probar todo
5. **Commit:** git commit con descripción
6. **Push:** Enviar a GitHub

## 🗄️ Base de Datos

Tablas principales:
- usuarios
- activos
- mantenimientos
- fotos
- permisos

## 🔐 Autenticación

JWT Token:
1. Usuario login → Backend genera token
2. Frontend guarda en localStorage
3. Cada request incluye: Authorization: Bearer TOKEN
4. Backend verifica token

## 🚀 Cómo cambiar algo

### Cambiar endpoint de API
- Ubicar: backend/src/routes/ (definir ruta)
- Ubicar: backend/src/controllers/ (lógica)
- Ubicar: backend/src/services/ (negocio)
- Test: curl http://localhost:3001/api/...
- Commit: git commit -m "feat: descripción"

### Agregar campo nuevo a BD
1. Editar: backend/prisma/schema.prisma
2. Ejecutar: npx prisma migrate dev --name descripcion
3. Commit: git commit -m "feat: agregar campo"

---

**Última actualización:** 2026-08-14
**Versión:** 1.0
