const pool = require('../models/db');

const getPermisos = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, descripcion, modulo FROM permisos ORDER BY modulo, nombre'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error getPermisos:', error);
    res.status(500).json({ error: 'Error al obtener permisos' });
  }
};

const getRoles = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, descripcion FROM roles ORDER BY id'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error getRoles:', error);
    res.status(500).json({ error: 'Error al obtener roles' });
  }
};

const getPermisosByRol = async (req, res) => {
  try {
    const { rolId } = req.params;
    
    const result = await pool.query(
      `SELECT p.id, p.nombre, p.descripcion, p.modulo,
       CASE WHEN rp.permiso_id IS NOT NULL THEN true ELSE false END as tiene_permiso
       FROM permisos p
       LEFT JOIN roles_permisos rp ON rp.permiso_id = p.id AND rp.rol_id = $1
       ORDER BY p.modulo, p.nombre`,
      [rolId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error getPermisosByRol:', error);
    res.status(500).json({ error: 'Error al obtener permisos por rol' });
  }
};

const updatePermisosByRol = async (req, res) => {
  try {
    const { rolId } = req.params;
    const { permisos } = req.body;
    
    await pool.query('DELETE FROM roles_permisos WHERE rol_id = $1', [rolId]);
    
    if (permisos && permisos.length > 0) {
      const query = `
        INSERT INTO roles_permisos (rol_id, permiso_id)
        SELECT $1, unnest($2::int[])
      `;
      await pool.query(query, [rolId, permisos]);
    }
    
    res.json({ success: true, message: 'Permisos actualizados correctamente' });
  } catch (error) {
    console.error('Error updatePermisosByRol:', error);
    res.status(500).json({ error: 'Error al actualizar permisos' });
  }
};

const getUserPermissions = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT p.nombre
       FROM usuarios u
       JOIN roles r ON u.rol_id = r.id
       JOIN roles_permisos rp ON rp.rol_id = r.id
       JOIN permisos p ON p.id = rp.permiso_id
       WHERE u.id = $1`,
      [userId]
    );
    
    const permisos = result.rows.map(row => row.nombre);
    res.json({ permisos });
  } catch (error) {
    console.error('Error getUserPermissions:', error);
    res.status(500).json({ error: 'Error al obtener permisos del usuario' });
  }
};

module.exports = { 
  getPermisos, 
  getRoles, 
  getPermisosByRol, 
  updatePermisosByRol,
  getUserPermissions
};
