const express = require('express');
const router = express.Router();
const auditoriaController = require('../controllers/auditoriaController');
const { authMiddleware } = require('../middleware/auth');

router.get('/permisos', authMiddleware, auditoriaController.getAuditoriaPermisos);

module.exports = router;
