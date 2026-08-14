const express = require('express');
const router = express.Router();
const seguridadEquiposController = require('../controllers/seguridadEquiposController');
const seguridadFallasController = require('../controllers/seguridadFallasController');
const { authMiddleware } = require('../middleware/auth');

// =============================================
// RUTAS DE EQUIPOS
// =============================================
router.get('/equipos', authMiddleware, seguridadEquiposController.getEquipos);
router.get('/equipos/:id', authMiddleware, seguridadEquiposController.getEquipoById);
router.post('/equipos', authMiddleware, seguridadEquiposController.createEquipo);
router.put('/equipos/:id', authMiddleware, seguridadEquiposController.updateEquipo);
router.delete('/equipos/:id', authMiddleware, seguridadEquiposController.deleteEquipo);

// =============================================
// RUTAS DE FALLAS
// =============================================
router.get('/fallas', authMiddleware, seguridadFallasController.getFallas);
router.get('/fallas/:id', authMiddleware, seguridadFallasController.getFallaById);
router.post('/fallas', authMiddleware, seguridadFallasController.createFalla);
router.put('/fallas/:id', authMiddleware, seguridadFallasController.updateFalla);
router.delete('/fallas/:id', authMiddleware, seguridadFallasController.deleteFalla);

// =============================================
// RUTAS DE DASHBOARD
// =============================================
router.get('/dashboard', authMiddleware, seguridadEquiposController.getDashboardStats);

router.get('/sucursales', authMiddleware, seguridadEquiposController.getSucursales);

module.exports = router;
