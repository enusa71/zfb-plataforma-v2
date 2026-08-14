const express = require('express');
const router = express.Router();
const { 
  getActivos, 
  getActivoById,
  createActivo, 
  updateActivo, 
  deleteActivo 
} = require('../controllers/activos.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, getActivos);
router.get('/:id', verificarToken, getActivoById);
router.post('/', verificarToken, createActivo);
router.put('/:id', verificarToken, updateActivo);
router.delete('/:id', verificarToken, deleteActivo);

module.exports = router;
