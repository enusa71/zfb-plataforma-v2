const { pool } = require('../models/db');

exports.getAuditoriaPermisos = async (req, res) => {
    try {
        if (req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'Acceso denegado' });
        }

        const result = await pool.query(
            'SELECT * FROM v_auditoria_permisos LIMIT 100'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener auditoría:', error);
        res.status(500).json({ error: 'Error al obtener auditoría' });
    }
};
