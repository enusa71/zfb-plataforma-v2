const express = require('express');
const router = express.Router();
const permisosRutaController = require('../controllers/permisosRutaController');
const { authMiddleware } = require('../middleware/auth');

router.get('/mis-rutas', authMiddleware, permisosRutaController.getMisRutas);

module.exports = router;
