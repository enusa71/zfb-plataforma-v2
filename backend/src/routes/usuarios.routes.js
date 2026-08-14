const express = require('express');
const router = express.Router();
const { 
  getUsuarios, 
  getUsuarioById,
  createUsuario, 
  updateUsuario, 
  deleteUsuario 
} = require('../controllers/usuarios.controller');
const { verificarToken, verificarRol } = require('../middlewares/auth.middleware');

// GET: Admin y Supervisor pueden ver usuarios
router.get('/', verificarToken, verificarRol(['admin', 'supervisor']), getUsuarios);

// GET by ID: Admin y Supervisor pueden ver
router.get('/:id', verificarToken, verificarRol(['admin', 'supervisor']), getUsuarioById);

// POST: Admin y Supervisor pueden crear
router.post('/', verificarToken, verificarRol(['admin', 'supervisor']), createUsuario);

// PUT: Admin y Supervisor pueden actualizar
router.put('/:id', verificarToken, verificarRol(['admin', 'supervisor']), updateUsuario);

// DELETE: Admin y Supervisor pueden eliminar
router.delete('/:id', verificarToken, verificarRol(['admin', 'supervisor']), deleteUsuario);

module.exports = router;
