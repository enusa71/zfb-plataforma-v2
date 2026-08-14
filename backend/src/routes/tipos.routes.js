const express = require('express');
const router = express.Router();
const { getTiposByArea } = require('../controllers/tipos.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, getTiposByArea);

module.exports = router;
