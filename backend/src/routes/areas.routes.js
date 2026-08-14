const express = require('express');
const router = express.Router();
const { getAreas } = require('../controllers/areas.controller');
const { verificarToken, verificarRol } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, verificarRol(['admin']), getAreas);

module.exports = router;
