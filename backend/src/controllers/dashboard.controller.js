const pool = require('../models/db');
const { getSignedUrl } = require('../services/s3.service');

const getDashboardData = async (req, res) => {
  try {
    const area_id = req.user.area_id;
    const isAdmin = req.user.rol === 'admin';
    
    let filtroArea = '';
    let params = [];
    let paramIndex = 1;
    
    if (!isAdmin && area_id) {
      filtroArea = ` WHERE m.area_id = $${paramIndex}`;
      params.push(area_id);
      paramIndex++;
    }
    
    const totalMant = await pool.query(
      `SELECT COUNT(*) as total FROM mantenimientos m${filtroArea}`,
      params
    );
    
    const totalFotos = await pool.query(
      `SELECT COUNT(*) as total FROM fotos f 
       JOIN mantenimientos m ON f.mantenimiento_id = m.id${filtroArea}`,
      params
    );
    
    const tecnicosActivos = await pool.query(`
      SELECT COUNT(DISTINCT u.id) as total 
      FROM usuarios u
      JOIN mantenimientos m ON m.usuario_id = u.id
      WHERE u.rol = 'tecnico'
      ${!isAdmin && area_id ? `AND m.area_id = $1` : ''}
    `, !isAdmin && area_id ? [area_id] : []);
    
    const activosAtendidos = await pool.query(
      `SELECT COUNT(DISTINCT activo_id) as total FROM mantenimientos m${filtroArea}`,
      params
    );
    
    const topTecnicos = await pool.query(`
      SELECT u.nombre, COUNT(m.id) as total
      FROM usuarios u
      JOIN mantenimientos m ON m.usuario_id = u.id
      WHERE m.fecha_registro >= NOW() - INTERVAL '30 days'
      ${!isAdmin && area_id ? `AND m.area_id = $1` : ''}
      GROUP BY u.id, u.nombre
      ORDER BY total DESC
      LIMIT 5
    `, !isAdmin && area_id ? [area_id] : []);
    
    const topActivos = await pool.query(`
      SELECT a.nombre, a.codigo, COUNT(m.id) as total
      FROM activos a
      JOIN mantenimientos m ON m.activo_id = a.id
      WHERE m.fecha_registro >= NOW() - INTERVAL '30 days'
      ${!isAdmin && area_id ? `AND m.area_id = $1` : ''}
      GROUP BY a.id, a.nombre, a.codigo
      ORDER BY total DESC
      LIMIT 5
    `, !isAdmin && area_id ? [area_id] : []);
    
    const ultimosMantenimientos = await pool.query(`
      SELECT 
        m.id, m.fecha_registro, m.tipo_mantenimiento, m.observaciones, m.estado,
        a.nombre as activo_nombre, a.codigo as activo_codigo,
        u.nombre as tecnico_nombre,
        (SELECT COUNT(*) FROM fotos WHERE mantenimiento_id = m.id) as total_fotos,
        ar.nombre as area_nombre
      FROM mantenimientos m
      JOIN activos a ON a.id = m.activo_id
      JOIN usuarios u ON u.id = m.usuario_id
      JOIN areas ar ON m.area_id = ar.id
      ${!isAdmin && area_id ? `WHERE m.area_id = $1` : ''}
      ORDER BY m.fecha_registro DESC
      LIMIT 10
    `, !isAdmin && area_id ? [area_id] : []);
    
    res.json({
      total_mantenimientos: parseInt(totalMant.rows[0].total || 0),
      total_fotos: parseInt(totalFotos.rows[0].total || 0),
      tecnicos_activos: parseInt(tecnicosActivos.rows[0].total || 0),
      activos_atendidos: parseInt(activosAtendidos.rows[0].total || 0),
      top_tecnicos: topTecnicos.rows,
      top_activos: topActivos.rows,
      ultimos_mantenimientos: ultimosMantenimientos.rows
    });
  } catch (error) {
    console.error('Error en dashboard:', error);
    res.status(500).json({ error: 'Error al obtener datos del dashboard' });
  }
};

const getMantenimientosFiltrados = async (req, res) => {
  try {
    const { search, tecnico, tipo, fecha_desde, fecha_hasta, limit = 20, offset = 0 } = req.query;
    const area_id = req.user.area_id;
    const isAdmin = req.user.rol === 'admin';
    
    let query = `
      SELECT 
        m.id, m.fecha_registro, m.tipo_mantenimiento, m.observaciones, m.estado,
        a.nombre as activo_nombre, a.codigo as activo_codigo,
        u.nombre as tecnico_nombre,
        (SELECT COUNT(*) FROM fotos WHERE mantenimiento_id = m.id) as total_fotos,
        ar.nombre as area_nombre
      FROM mantenimientos m
      JOIN activos a ON a.id = m.activo_id
      JOIN usuarios u ON u.id = m.usuario_id
      JOIN areas ar ON m.area_id = ar.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;
    
    if (!isAdmin && area_id) {
      query += ` AND m.area_id = $${paramIndex}`;
      params.push(area_id);
      paramIndex++;
    }
    
    if (search) {
      query += ` AND (a.nombre ILIKE $${paramIndex} OR a.codigo ILIKE $${paramIndex} OR u.nombre ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }
    if (tecnico) {
      query += ` AND u.nombre ILIKE $${paramIndex}`;
      params.push(`%${tecnico}%`);
      paramIndex++;
    }
    if (tipo) {
      query += ` AND m.tipo_mantenimiento = $${paramIndex}`;
      params.push(tipo);
      paramIndex++;
    }
    if (fecha_desde) {
      query += ` AND m.fecha_registro >= $${paramIndex}::date`;
      params.push(fecha_desde);
      paramIndex++;
    }
    if (fecha_hasta) {
      query += ` AND m.fecha_registro < ($${paramIndex}::date + INTERVAL '1 day')`;
      params.push(fecha_hasta);
      paramIndex++;
    }
    
    query += ` ORDER BY m.fecha_registro DESC LIMIT $${paramIndex} OFFSET $${paramIndex+1}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const result = await pool.query(query, params);
    
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM mantenimientos m
      JOIN activos a ON a.id = m.activo_id
      JOIN usuarios u ON u.id = m.usuario_id
      WHERE 1=1
    `;
    const countParams = [];
    let countIndex = 1;
    
    if (!isAdmin && area_id) {
      countQuery += ` AND m.area_id = $${countIndex}`;
      countParams.push(area_id);
      countIndex++;
    }
    if (search) {
      countQuery += ` AND (a.nombre ILIKE $${countIndex} OR a.codigo ILIKE $${countIndex} OR u.nombre ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }
    if (tecnico) {
      countQuery += ` AND u.nombre ILIKE $${countIndex}`;
      countParams.push(`%${tecnico}%`);
      countIndex++;
    }
    if (tipo) {
      countQuery += ` AND m.tipo_mantenimiento = $${countIndex}`;
      countParams.push(tipo);
      countIndex++;
    }
    if (fecha_desde) {
      countQuery += ` AND m.fecha_registro >= $${countIndex}::date`;
      countParams.push(fecha_desde);
      countIndex++;
    }
    if (fecha_hasta) {
      countQuery += ` AND m.fecha_registro < ($${countIndex}::date + INTERVAL '1 day')`;
      countParams.push(fecha_hasta);
      countIndex++;
    }
    
    const totalResult = await pool.query(countQuery, countParams);
    
    res.json({
      data: result.rows,
      total: parseInt(totalResult.rows[0].total)
    });
  } catch (error) {
    console.error('Error en mantenimientos filtrados:', error);
    res.status(500).json({ error: 'Error al obtener mantenimientos' });
  }
};

const getFotosByMantenimiento = async (req, res) => {
  try {
    const { id } = req.params;
    const area_id = req.user.area_id;
    const isAdmin = req.user.rol === 'admin';
    
    let query = `
      SELECT f.id, f.url_s3, f.nombre_archivo, f.created_at, f.subida_s3 
      FROM fotos f
      JOIN mantenimientos m ON f.mantenimiento_id = m.id
      WHERE f.mantenimiento_id = $1
    `;
    const params = [id];
    
    if (!isAdmin && area_id) {
      query += ` AND m.area_id = $2`;
      params.push(area_id);
    }
    
    const result = await pool.query(query, params);
    
    const fotos = result.rows.map(foto => {
      if (foto.url_s3 && !foto.url_s3.includes('X-Amz-Algorithm')) {
        const key = foto.url_s3.replace('https://kopias.s3.amazonaws.com/', '');
        const signedUrl = getSignedUrl(key, 3600);
        return { ...foto, url_s3: signedUrl };
      }
      return foto;
    });
    
    res.json(fotos);
  } catch (error) {
    console.error('❌ Error al obtener fotos:', error);
    res.status(500).json({ error: 'Error al obtener fotos' });
  }
};

module.exports = { getDashboardData, getMantenimientosFiltrados, getFotosByMantenimiento };
