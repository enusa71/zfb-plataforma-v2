const pool = require('../models/db');

const getAreas = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, descripcion FROM areas WHERE activo = true ORDER BY nombre'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error getAreas:', error);
    res.status(500).json({ error: 'Error al obtener áreas' });
  }
};

module.exports = { getAreas };
