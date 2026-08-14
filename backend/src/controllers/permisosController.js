const pool = require('../models/db');

// =============================================
// CONTROLADOR DE PERMISOS - CON ORIGEN VISIBLE
// =============================================

// Obtener todas las aplicaciones
exports.getAplicaciones = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM aplicaciones WHERE activo = true ORDER BY nombre'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener aplicaciones:', error);
        res.status(500).json({ error: 'Error al obtener aplicaciones' });
    }
};

// Obtener permisos del usuario actual (CON ORIGEN)
exports.getMisPermisos = async (req, res) => {
    try {
        const userId = req.usuario.id;
        const userRol = req.usuario.rol;

        // 1. Obtener TODAS las aplicaciones
        const appsResult = await pool.query(
            'SELECT * FROM aplicaciones WHERE activo = true ORDER BY nombre'
        );
        const todasApps = appsResult.rows;

        // 2. Obtener permisos del ROL
        const permisosRol = await pool.query(
            `SELECT aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar
             FROM permisos_rol_app
             WHERE rol = $1`,
            [userRol]
        );

        // 3. Obtener permisos del USUARIO (sobrescriben al rol)
        const permisosUsuario = await pool.query(
            `SELECT aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar
             FROM permisos_usuario_app
             WHERE usuario_id = $1`,
            [userId]
        );

        // 4. Crear mapas
        const rolMap = {};
        permisosRol.rows.forEach(p => {
            rolMap[p.aplicacion_id] = {
                puede_ver: p.puede_ver,
                puede_crear: p.puede_crear,
                puede_editar: p.puede_editar,
                puede_eliminar: p.puede_eliminar,
                origen: 'rol'
            };
        });

        const usuarioMap = {};
        permisosUsuario.rows.forEach(p => {
            usuarioMap[p.aplicacion_id] = {
                puede_ver: p.puede_ver,
                puede_crear: p.puede_crear,
                puede_editar: p.puede_editar,
                puede_eliminar: p.puede_eliminar,
                origen: 'usuario'
            };
        });

        // 5. Combinar: usuario gana sobre rol
        const appsPermitidas = [];
        todasApps.forEach(app => {
            const rolPerm = rolMap[app.id] || { puede_ver: false, puede_crear: false, puede_editar: false, puede_eliminar: false, origen: 'rol' };
            const userPerm = usuarioMap[app.id] || {};

            // Usuario sobrescribe al rol
            const puede_ver = userPerm.puede_ver !== undefined ? userPerm.puede_ver : rolPerm.puede_ver;
            const puede_crear = userPerm.puede_crear !== undefined ? userPerm.puede_crear : rolPerm.puede_crear;
            const puede_editar = userPerm.puede_editar !== undefined ? userPerm.puede_editar : rolPerm.puede_editar;
            const puede_eliminar = userPerm.puede_eliminar !== undefined ? userPerm.puede_eliminar : rolPerm.puede_eliminar;

            // Determinar origen final
            const origen = userPerm.origen === 'usuario' ? 'usuario' : 'rol';

            if (puede_ver) {
                appsPermitidas.push({
                    id: app.id,
                    nombre: app.nombre,
                    descripcion: app.descripcion,
                    icono: app.icono,
                    ruta: app.ruta,
                    area: app.area,
                    puede_ver: puede_ver,
                    puede_crear: puede_crear,
                    puede_editar: puede_editar,
                    puede_eliminar: puede_eliminar,
                    origen: origen,
                    // Info para mostrar en la interfaz
                    info: {
                        rol: {
                            puede_ver: rolPerm.puede_ver,
                            puede_crear: rolPerm.puede_crear,
                            puede_editar: rolPerm.puede_editar,
                            puede_eliminar: rolPerm.puede_eliminar
                        },
                        usuario: {
                            puede_ver: userPerm.puede_ver !== undefined ? userPerm.puede_ver : null,
                            puede_crear: userPerm.puede_crear !== undefined ? userPerm.puede_crear : null,
                            puede_editar: userPerm.puede_editar !== undefined ? userPerm.puede_editar : null,
                            puede_eliminar: userPerm.puede_eliminar !== undefined ? userPerm.puede_eliminar : null
                        }
                    }
                });
            }
        });

        res.json({
            aplicaciones: appsPermitidas,
            total: appsPermitidas.length,
            rol: userRol
        });
    } catch (error) {
        console.error('Error al obtener permisos:', error);
        res.status(500).json({ error: 'Error al obtener permisos' });
    }
};

// Obtener permisos de un usuario específico (solo admin)
exports.getPermisosUsuario = async (req, res) => {
    try {
        if (req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'Acceso denegado' });
        }

        const { id } = req.params;
        const result = await pool.query(
            `SELECT p.*, a.nombre as app_nombre, a.area
             FROM permisos_usuario_app p
             JOIN aplicaciones a ON p.aplicacion_id = a.id
             WHERE p.usuario_id = $1`,
            [id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener permisos del usuario:', error);
        res.status(500).json({ error: 'Error al obtener permisos del usuario' });
    }
};

// Actualizar permisos de un usuario (solo admin)
exports.updatePermisosUsuario = async (req, res) => {
    try {
        if (req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'Acceso denegado' });
        }

        const { id } = req.params;
        const { aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar } = req.body;

        const existente = await pool.query(
            'SELECT * FROM permisos_usuario_app WHERE usuario_id = $1 AND aplicacion_id = $2',
            [id, aplicacion_id]
        );

        let result;
        if (existente.rows.length > 0) {
            result = await pool.query(
                `UPDATE permisos_usuario_app 
                 SET puede_ver = $1, puede_crear = $2, puede_editar = $3, puede_eliminar = $4
                 WHERE usuario_id = $5 AND aplicacion_id = $6
                 RETURNING *`,
                [puede_ver, puede_crear, puede_editar, puede_eliminar, id, aplicacion_id]
            );
        } else {
            result = await pool.query(
                `INSERT INTO permisos_usuario_app (usuario_id, aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING *`,
                [id, aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar]
            );
        }

        // Registrar en auditoría
        await pool.query(
            `INSERT INTO auditoria_permisos (usuario_afectado_id, usuario_editor_id, aplicacion_id, campo, valor_nuevo, motivo)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, req.usuario.id, aplicacion_id, 'permisos', JSON.stringify(req.body), 'Actualización de permisos']
        );

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar permisos:', error);
        res.status(500).json({ error: 'Error al actualizar permisos' });
    }
};

// Obtener permisos por rol
exports.getPermisosRol = async (req, res) => {
    try {
        if (req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'Acceso denegado' });
        }

        const { rol } = req.params;
        const result = await pool.query(
            `SELECT p.*, a.nombre as app_nombre, a.area
             FROM permisos_rol_app p
             JOIN aplicaciones a ON p.aplicacion_id = a.id
             WHERE p.rol = $1`,
            [rol]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener permisos del rol:', error);
        res.status(500).json({ error: 'Error al obtener permisos del rol' });
    }
};

// Actualizar permisos por rol
exports.updatePermisosRol = async (req, res) => {
    try {
        if (req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'Acceso denegado' });
        }

        const { rol } = req.params;
        const { aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar } = req.body;

        const existente = await pool.query(
            'SELECT * FROM permisos_rol_app WHERE rol = $1 AND aplicacion_id = $2',
            [rol, aplicacion_id]
        );

        let result;
        if (existente.rows.length > 0) {
            result = await pool.query(
                `UPDATE permisos_rol_app 
                 SET puede_ver = $1, puede_crear = $2, puede_editar = $3, puede_eliminar = $4
                 WHERE rol = $5 AND aplicacion_id = $6
                 RETURNING *`,
                [puede_ver, puede_crear, puede_editar, puede_eliminar, rol, aplicacion_id]
            );
        } else {
            result = await pool.query(
                `INSERT INTO permisos_rol_app (rol, aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING *`,
                [rol, aplicacion_id, puede_ver, puede_crear, puede_editar, puede_eliminar]
            );
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar permisos del rol:', error);
        res.status(500).json({ error: 'Error al actualizar permisos del rol' });
    }
};
