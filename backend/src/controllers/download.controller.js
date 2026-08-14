const axios = require('axios');
const pool = require('../models/db');

const downloadFoto = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener la URL de la foto desde la base de datos
    const result = await pool.query(
      'SELECT url_s3 FROM fotos WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Foto no encontrada' });
    }
    
    const url = result.rows[0].url_s3;
    
    // Descargar la imagen desde S3
    const response = await axios({
      method: 'get',
      url: url,
      responseType: 'stream'
    });
    
    // Configurar headers para la descarga
    res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
    res.setHeader('Content-Disposition', `attachment; filename="foto_${id}.jpg"`);
    
    // Pipe de la imagen al cliente
    response.data.pipe(res);
    
  } catch (error) {
    console.error('Error descargando foto:', error);
    res.status(500).json({ error: 'Error al descargar la foto' });
  }
};

const downloadMultipleFotos = async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || ids.length === 0) {
      return res.status(400).json({ error: 'No se especificaron fotos para descargar' });
    }
    
    // Si es una sola foto, descargar directamente
    if (ids.length === 1) {
      return downloadFoto(req, res);
    }
    
    // Para múltiples fotos, descargar una por una (se maneja desde el frontend)
    res.json({ 
      success: true, 
      message: 'Para múltiples fotos, descarga individual',
      ids: ids 
    });
    
  } catch (error) {
    console.error('Error descargando múltiples fotos:', error);
    res.status(500).json({ error: 'Error al descargar las fotos' });
  }
};

module.exports = { downloadFoto, downloadMultipleFotos };
