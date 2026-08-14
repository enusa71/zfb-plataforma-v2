const pool = require('../models/db');

const getTiposByArea = async (req, res) => {
  try {
    const area_id = req.user.area_id || 1;
    
    const result = await pool.query(
      `SELECT id, nombre, descripcion 
       FROM tipos_mantenimiento_por_area 
       WHERE area_id = $1 AND activo = true
       ORDER BY nombre`,
      [area_id]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error getTiposByArea:', error);
    res.status(500).json({ error: 'Error al obtener tipos' });
  }
};

module.exports = { getTiposByArea };
