const jwt = require('jsonwebtoken');
const pool = require('../models/db');

const verificarToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1] || req.query.token;
  
  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'wpa_super_secret_key_2026_industrial');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Token inválido o expirado' });
  }
};

const verificarRol = (rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    
    if (!rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    }
    
    next();
  };
};

const verificarPermiso = (permisoNombre) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }
      
      // Si es admin, tiene todos los permisos
      if (req.user.rol === 'admin') {
        return next();
      }
      
      // Verificar si el usuario tiene el permiso
      const result = await pool.query(
        `SELECT COUNT(*) as total
         FROM usuarios u
         JOIN roles r ON u.rol_id = r.id
         JOIN roles_permisos rp ON rp.rol_id = r.id
         JOIN permisos p ON p.id = rp.permiso_id
         WHERE u.id = $1 AND p.nombre = $2`,
        [req.user.id, permisoNombre]
      );
      
      if (parseInt(result.rows[0].total) === 0) {
        return res.status(403).json({ error: `No tienes permiso para ${permisoNombre}` });
      }
      
      next();
    } catch (error) {
      console.error('Error verificarPermiso:', error);
      res.status(500).json({ error: 'Error al verificar permisos' });
    }
  };
};

module.exports = { verificarToken, verificarRol, verificarPermiso };
