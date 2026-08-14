const express = require('express');
const router = express.Router();
const { getDashboardData, getMantenimientosFiltrados, getFotosByMantenimiento } = require('../controllers/dashboard.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, getDashboardData);
router.get('/mantenimientos', verificarToken, getMantenimientosFiltrados);
router.get('/fotos/:id', verificarToken, getFotosByMantenimiento);

module.exports = router;
