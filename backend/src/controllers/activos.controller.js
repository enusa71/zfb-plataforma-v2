const pool = require('../models/db');

const getActivos = async (req, res) => {
  try {
    const area_id = req.user.area_id;
    const isAdmin = req.user.rol === 'admin';
    const { area } = req.query;
    
    let query = 'SELECT * FROM activos';
    const params = [];
    const condiciones = [];
    
    if (!isAdmin && area_id) {
      const areaNombre = area_id === 1 ? 'mantenimiento' : 'seguridad';
      condiciones.push(`area = $${params.length + 1}`);
      params.push(areaNombre);
    }
    
    if (area && isAdmin) {
      condiciones.push(`area = $${params.length + 1}`);
      params.push(area);
    }
    
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    
    query += ' ORDER BY id';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error getActivos:', error);
    res.status(500).json({ error: 'Error al obtener activos' });
  }
};

const getActivoById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM activos WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getActivoById:', error);
    res.status(500).json({ error: 'Error al obtener activo' });
  }
};

const createActivo = async (req, res) => {
  try {
    const { codigo, nombre, tipo, ubicacion, area } = req.body;

    if (!codigo || !nombre || !tipo) {
      return res.status(400).json({ error: 'Código, nombre y tipo son requeridos' });
    }

    const result = await pool.query(
      `INSERT INTO activos (codigo, nombre, tipo, ubicacion, area) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [codigo, nombre, tipo, ubicacion || null, area || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El código ya existe' });
    }
    console.error('Error createActivo:', error);
    res.status(500).json({ error: 'Error al crear activo' });
  }
};

const updateActivo = async (req, res) => {
  try {
    const { id } = req.params;
    const { codigo, nombre, tipo, ubicacion, area } = req.body;

    let query = 'UPDATE activos SET ';
    const updates = [];
    const values = [];
    let counter = 1;

    if (codigo) {
      updates.push(`codigo = $${counter}`);
      values.push(codigo);
      counter++;
    }
    if (nombre) {
      updates.push(`nombre = $${counter}`);
      values.push(nombre);
      counter++;
    }
    if (tipo) {
      updates.push(`tipo = $${counter}`);
      values.push(tipo);
      counter++;
    }
    if (ubicacion !== undefined) {
      updates.push(`ubicacion = $${counter}`);
      values.push(ubicacion);
      counter++;
    }
    if (area) {
      updates.push(`area = $${counter}`);
      values.push(area);
      counter++;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    query += updates.join(', ') + ` WHERE id = $${counter} RETURNING *`;

    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El código ya existe' });
    }
    console.error('Error updateActivo:', error);
    res.status(500).json({ error: 'Error al actualizar activo' });
  }
};

const deleteActivo = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Verificar si el activo tiene mantenimientos asociados
    const checkResult = await pool.query(
      'SELECT COUNT(*) as total FROM mantenimientos WHERE activo_id = $1',
      [id]
    );
    
    const totalMantenimientos = parseInt(checkResult.rows[0].total);
    
    if (totalMantenimientos > 0) {
      return res.status(400).json({ 
        error: `No se puede eliminar el activo porque tiene ${totalMantenimientos} mantenimiento(s) asociado(s)`,
        total_mantenimientos: totalMantenimientos
      });
    }
    
    // 2. Eliminar el activo (no tiene mantenimientos asociados)
    const result = await pool.query('DELETE FROM activos WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }
    
    res.json({ 
      success: true, 
      message: 'Activo eliminado correctamente',
      total_mantenimientos: 0
    });
  } catch (error) {
    console.error('Error deleteActivo:', error);
    res.status(500).json({ error: 'Error al eliminar activo' });
  }
};

module.exports = { 
  getActivos, 
  getActivoById,
  createActivo, 
  updateActivo, 
  deleteActivo 
};
