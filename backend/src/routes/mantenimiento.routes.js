const express = require('express');
const router = express.Router();
const { 
  registrarMantenimiento, 
  getMantenimientosByActivo,
  getMantenimientoById 
} = require('../controllers/mantenimiento.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/', verificarToken, registrarMantenimiento);
router.get('/activo/:activo_id', verificarToken, getMantenimientosByActivo);
router.get('/:id', verificarToken, getMantenimientoById);

module.exports = router;
