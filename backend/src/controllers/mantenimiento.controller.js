const pool = require('../models/db');
const { uploadBufferToS3 } = require('../services/s3.service');

const registrarMantenimiento = async (req, res) => {
  try {
    const { 
      activo_id, 
      tipo_mantenimiento, 
      observaciones, 
      fotos_base64,
      latitud,
      longitud 
    } = req.body;
    
    const usuario_id = req.user.id;
    const area_id = req.user.area_id || 1;

    if (!activo_id) {
      return res.status(400).json({ error: 'El activo es requerido' });
    }
    if (!tipo_mantenimiento) {
      return res.status(400).json({ error: 'El tipo de mantenimiento es requerido' });
    }

    const activoResult = await pool.query(
      'SELECT codigo FROM activos WHERE id = $1',
      [activo_id]
    );
    
    if (activoResult.rows.length === 0) {
      return res.status(400).json({ error: 'Activo no encontrado' });
    }
    
    const activo_codigo = activoResult.rows[0].codigo;

    const result = await pool.query(
      `INSERT INTO mantenimientos 
       (activo_id, usuario_id, tipo_mantenimiento, observaciones, latitud, longitud, estado, area_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [activo_id, usuario_id, tipo_mantenimiento, observaciones || null, latitud || null, longitud || null, 'pendiente', area_id]
    );

    const mantenimientoId = result.rows[0].id;

    const fotosSubidas = [];
    
    if (fotos_base64 && fotos_base64.length > 0) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const fechaBase = `${year}${month}${day}_${hours}${minutes}${seconds}`;
      
      for (let i = 0; i < fotos_base64.length; i++) {
        try {
          let base64 = fotos_base64[i];
          if (base64.includes(',')) {
            base64 = base64.split(',')[1];
          }
          const buffer = Buffer.from(base64, 'base64');
          
          const numeroFoto = i + 1;
          const fileName = `${activo_codigo}_${fechaBase}_${numeroFoto}.jpg`;
          const folderPath = `${activo_codigo}/${tipo_mantenimiento}`;
          
          const urlS3 = await uploadBufferToS3(buffer, folderPath, fileName);
          
          const fotoResult = await pool.query(
            `INSERT INTO fotos (mantenimiento_id, nombre_archivo, url_s3, orden, subida_s3) 
             VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [mantenimientoId, fileName, urlS3, i, true]
          );
          
          fotosSubidas.push({
            id: fotoResult.rows[0].id,
            nombre: fileName,
            url: urlS3,
            carpeta: folderPath
          });
          
        } catch (error) {
          console.error(`❌ Error subiendo foto ${i}:`, error.message);
        }
      }
    }

    res.status(201).json({
      success: true,
      mantenimiento_id: mantenimientoId,
      fotos: fotosSubidas,
      mensaje: `Mantenimiento registrado con ${fotosSubidas.length} fotos`
    });

  } catch (error) {
    console.error('Error registrarMantenimiento:', error);
    res.status(500).json({ error: 'Error al registrar el mantenimiento' });
  }
};

const getMantenimientosByActivo = async (req, res) => {
  try {
    const { activo_id } = req.params;
    const area_id = req.user?.area_id;
    const isAdmin = req.user?.rol === 'admin';
    
    let query = `
      SELECT m.id, m.fecha_registro, m.tipo_mantenimiento, m.observaciones, m.estado,
             u.nombre as tecnico_nombre,
             a.nombre as activo_nombre,
             a.codigo as activo_codigo,
             (SELECT COUNT(*) FROM fotos WHERE mantenimiento_id = m.id) as total_fotos,
             ar.nombre as area_nombre
      FROM mantenimientos m
      JOIN usuarios u ON m.usuario_id = u.id
      JOIN activos a ON m.activo_id = a.id
      JOIN areas ar ON m.area_id = ar.id
      WHERE m.activo_id = $1
    `;
    const params = [activo_id];
    
    // Si no es admin, solo ver sus registros del área
    if (!isAdmin && area_id) {
      query += ` AND m.area_id = $2`;
      params.push(area_id);
    }
    
    query += ` ORDER BY m.fecha_registro DESC`;
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error getMantenimientosByActivo:', error);
    res.status(500).json({ error: 'Error al obtener mantenimientos' });
  }
};

const getMantenimientoById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT 
        m.id, m.fecha_registro, m.tipo_mantenimiento, m.observaciones, m.estado,
        m.latitud, m.longitud,
        a.id as activo_id, a.nombre as activo_nombre, a.codigo as activo_codigo, a.ubicacion,
        u.id as tecnico_id, u.nombre as tecnico_nombre, u.username as tecnico_username,
        ar.id as area_id, ar.nombre as area_nombre
       FROM mantenimientos m
       JOIN activos a ON a.id = m.activo_id
       JOIN usuarios u ON u.id = m.usuario_id
       JOIN areas ar ON m.area_id = ar.id
       WHERE m.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Mantenimiento no encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getMantenimientoById:', error);
    res.status(500).json({ error: 'Error al obtener mantenimiento' });
  }
};

module.exports = { 
  registrarMantenimiento, 
  getMantenimientosByActivo,
  getMantenimientoById
};
