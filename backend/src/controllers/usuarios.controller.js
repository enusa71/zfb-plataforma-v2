const pool = require('../models/db');
const bcrypt = require('bcrypt');

const getUsuarios = async (req, res) => {
  try {
    const area_id = req.user.area_id;
    const isAdmin = req.user.rol === 'admin';
    const isSupervisor = req.user.rol === 'supervisor';
    
    let query = `
      SELECT u.id, u.username, u.nombre, u.rol, u.activo, u.created_at,
             a.id as area_id, a.nombre as area_nombre,
             (SELECT COUNT(*) FROM mantenimientos WHERE usuario_id = u.id) as total_mantenimientos
      FROM usuarios u
      LEFT JOIN areas a ON u.area_id = a.id
    `;
    const params = [];
    const condiciones = [];
    
    if (isAdmin) {
      // No filtro - admin ve todo
    } 
    else if (isSupervisor && area_id) {
      condiciones.push(`u.area_id = $${params.length + 1}`);
      params.push(area_id);
    }
    else if (area_id) {
      condiciones.push(`u.area_id = $${params.length + 1}`);
      params.push(area_id);
    }
    
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    
    query += ` ORDER BY u.id`;
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error getUsuarios:', error);
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
};

const getUsuarioById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT u.id, u.username, u.nombre, u.rol, u.activo, u.created_at,
             a.id as area_id, a.nombre as area_nombre,
             (SELECT COUNT(*) FROM mantenimientos WHERE usuario_id = u.id) as total_mantenimientos
      FROM usuarios u
      LEFT JOIN areas a ON u.area_id = a.id
      WHERE u.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getUsuarioById:', error);
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
};

const createUsuario = async (req, res) => {
  try {
    const { username, password, nombre, rol, activo, area_id } = req.body;

    if (!username || !password || !nombre || !rol) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }

    if (!['admin', 'supervisor', 'tecnico'].includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    let areaAsignada = area_id;
    if (!areaAsignada && req.user.area_id) {
      areaAsignada = req.user.area_id;
    }

    const result = await pool.query(
      `INSERT INTO usuarios (username, password_hash, nombre, rol, activo, area_id) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, nombre, rol, activo`,
      [username, passwordHash, nombre, rol, activo !== undefined ? activo : true, areaAsignada]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El nombre de usuario ya existe' });
    }
    console.error('Error createUsuario:', error);
    res.status(500).json({ error: 'Error al crear usuario' });
  }
};

const updateUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, nombre, rol, activo, password, area_id } = req.body;

    let query = 'UPDATE usuarios SET ';
    const updates = [];
    const values = [];
    let counter = 1;

    if (username) {
      updates.push(`username = $${counter}`);
      values.push(username);
      counter++;
    }
    if (nombre) {
      updates.push(`nombre = $${counter}`);
      values.push(nombre);
      counter++;
    }
    if (rol) {
      if (!['admin', 'supervisor', 'tecnico'].includes(rol)) {
        return res.status(400).json({ error: 'Rol inválido' });
      }
      updates.push(`rol = $${counter}`);
      values.push(rol);
      counter++;
    }
    if (activo !== undefined) {
      updates.push(`activo = $${counter}`);
      values.push(activo);
      counter++;
    }
    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      updates.push(`password_hash = $${counter}`);
      values.push(passwordHash);
      counter++;
    }
    
    if (area_id !== undefined) {
      if (req.user.rol !== 'admin') {
        // Si no es admin, ignorar el cambio de área
      } else {
        updates.push(`area_id = $${counter}`);
        values.push(area_id);
        counter++;
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    query += updates.join(', ') + ` WHERE id = $${counter} RETURNING id, username, nombre, rol, activo`;

    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El nombre de usuario ya existe' });
    }
    console.error('Error updateUsuario:', error);
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
};

const deleteUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Verificar si el usuario es el mismo que está eliminando
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
    }

    // 2. Verificar si el usuario tiene mantenimientos asociados
    const checkResult = await pool.query(
      'SELECT COUNT(*) as total FROM mantenimientos WHERE usuario_id = $1',
      [id]
    );
    
    const totalMantenimientos = parseInt(checkResult.rows[0].total);
    
    if (totalMantenimientos > 0) {
      return res.status(400).json({ 
        error: `No se puede eliminar el usuario porque tiene ${totalMantenimientos} mantenimiento(s) asociado(s)`,
        total_mantenimientos: totalMantenimientos
      });
    }

    // 3. Eliminar el usuario (no tiene mantenimientos asociados)
    const result = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json({ 
      success: true, 
      message: 'Usuario eliminado correctamente',
      total_mantenimientos: 0
    });
  } catch (error) {
    console.error('Error deleteUsuario:', error);
    res.status(500).json({ error: 'Error al eliminar usuario' });
  }
};

module.exports = { 
  getUsuarios, 
  getUsuarioById,
  createUsuario, 
  updateUsuario, 
  deleteUsuario 
};
