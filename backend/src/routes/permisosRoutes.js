const express = require('express');
const router = express.Router();
const permisosController = require('../controllers/permisosController');
const { authMiddleware } = require('../middleware/auth');

// Aplicaciones
router.get('/aplicaciones', authMiddleware, permisosController.getAplicaciones);

// Permisos del usuario actual
router.get('/mis-permisos', authMiddleware, permisosController.getMisPermisos);

// Permisos de un usuario específico
router.get('/usuario/:id', authMiddleware, permisosController.getPermisosUsuario);
router.put('/usuario/:id', authMiddleware, permisosController.updatePermisosUsuario);

// Permisos de un rol
router.get('/rol/:rol', authMiddleware, permisosController.getPermisosRol);
router.put('/rol/:rol', authMiddleware, permisosController.updatePermisosRol);

module.exports = router;
