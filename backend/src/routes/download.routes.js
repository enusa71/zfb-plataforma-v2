const express = require('express');
const router = express.Router();
const { downloadFoto, downloadMultipleFotos } = require('../controllers/download.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/foto/:id', verificarToken, downloadFoto);
router.post('/fotos', verificarToken, downloadMultipleFotos);

module.exports = router;
