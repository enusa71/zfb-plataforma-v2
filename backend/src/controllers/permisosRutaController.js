const { pool } = require('../models/db');

exports.getMisRutas = async (req, res) => {
    try {
        const userId = req.usuario.id;
        const result = await pool.query(
            'SELECT ruta, puede_acceder FROM permisos_ruta WHERE usuario_id = $1',
            [userId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener permisos de rutas:', error);
        res.status(500).json({ error: 'Error al obtener permisos de rutas' });
    }
};
