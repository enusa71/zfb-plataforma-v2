const jwt = require('jsonwebtoken');
const pool = require('../models/db');

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No autorizado - Token no proporcionado' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'wpa_super_secret_key_2026_industrial');

        const result = await pool.query(
            `SELECT u.*, a.nombre as area_nombre 
             FROM usuarios u 
             LEFT JOIN areas a ON u.area_id = a.id 
             WHERE u.id = $1`,
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Usuario no encontrado' });
        }

        req.usuario = result.rows[0];
        next();
    } catch (error) {
        console.error('❌ Error en autenticación:', error.message);
        return res.status(401).json({ error: 'Token inválido o expirado' });
    }
};

module.exports = { authMiddleware };
