const { pool } = require('../models/db');

// =============================================
// CONTROLADOR DE FALLAS DE SEGURIDAD
// =============================================

// Obtener todas las fallas
exports.getFallas = async (req, res) => {
    try {
        const { equipo_id, estado, prioridad } = req.query;
        let query = `
            SELECT f.*, 
                   e.codigo as equipo_codigo, 
                   e.nombre as equipo_nombre,
                   u1.nombre as usuario_reporte,
                   u2.nombre as tecnico_asignado
            FROM seg_equipos_fallas f
            LEFT JOIN seg_equipos e ON f.equipo_id = e.id
            LEFT JOIN usuarios u1 ON f.usuario_reporte_id = u1.id
            LEFT JOIN usuarios u2 ON f.tecnico_asignado_id = u2.id
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 1;

        if (equipo_id) {
            query += ` AND f.equipo_id = $${paramCount}`;
            params.push(equipo_id);
            paramCount++;
        }

        if (estado) {
            query += ` AND f.estado = $${paramCount}`;
            params.push(estado);
            paramCount++;
        }

        if (prioridad) {
            query += ` AND f.prioridad = $${paramCount}`;
            params.push(prioridad);
            paramCount++;
        }

        query += ` ORDER BY f.fecha_inicio DESC`;

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener fallas:', error);
        res.status(500).json({ error: 'Error al obtener fallas' });
    }
};

// Obtener una falla por ID
exports.getFallaById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT f.*, 
                   e.codigo as equipo_codigo, 
                   e.nombre as equipo_nombre,
                   u1.nombre as usuario_reporte,
                   u2.nombre as tecnico_asignado
            FROM seg_equipos_fallas f
            LEFT JOIN seg_equipos e ON f.equipo_id = e.id
            LEFT JOIN usuarios u1 ON f.usuario_reporte_id = u1.id
            LEFT JOIN usuarios u2 ON f.tecnico_asignado_id = u2.id
            WHERE f.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Falla no encontrada' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al obtener falla:', error);
        res.status(500).json({ error: 'Error al obtener falla' });
    }
};

// Crear una nueva falla
exports.createFalla = async (req, res) => {
    try {
        const {
            equipo_id,
            fecha_inicio,
            motivo,
            descripcion,
            plan_accion,
            prioridad,
            usuario_reporte_id,
            tecnico_asignado_id
        } = req.body;

        if (!equipo_id || !fecha_inicio) {
            return res.status(400).json({ error: 'Equipo y fecha de inicio son obligatorios' });
        }

        // Verificar que el equipo existe
        const equipo = await pool.query('SELECT * FROM seg_equipos WHERE id = $1', [equipo_id]);
        if (equipo.rows.length === 0) {
            return res.status(404).json({ error: 'Equipo no encontrado' });
        }

        // Cambiar estado del equipo a 'falla'
        await pool.query('UPDATE seg_equipos SET estado = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', ['falla', equipo_id]);

        const result = await pool.query(`
            INSERT INTO seg_equipos_fallas (
                equipo_id, fecha_inicio, motivo, descripcion,
                plan_accion, prioridad, usuario_reporte_id, tecnico_asignado_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [
            equipo_id,
            fecha_inicio,
            motivo || null,
            descripcion || null,
            plan_accion || null,
            prioridad || 'media',
            usuario_reporte_id || null,
            tecnico_asignado_id || null
        ]);

        // Registrar en historial de equipo
        await pool.query(`
            INSERT INTO seg_equipos_historial (
                equipo_id, estado_anterior, estado_nuevo, usuario_id, motivo
            ) VALUES ($1, $2, $3, $4, $5)
        `, [equipo_id, equipo.rows[0].estado, 'falla', req.usuario?.id || null, 'Reporte de falla']);

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear falla:', error);
        res.status(500).json({ error: 'Error al crear falla' });
    }
};

// Actualizar una falla
exports.updateFalla = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            motivo,
            descripcion,
            plan_accion,
            prioridad,
            estado,
            tecnico_asignado_id,
            fecha_solucion
        } = req.body;

        const result = await pool.query(`
            UPDATE seg_equipos_fallas SET
                motivo = $1,
                descripcion = $2,
                plan_accion = $3,
                prioridad = $4,
                estado = $5,
                tecnico_asignado_id = $6,
                fecha_solucion = $7,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
        `, [
            motivo || null,
            descripcion || null,
            plan_accion || null,
            prioridad || 'media',
            estado || 'abierta',
            tecnico_asignado_id || null,
            fecha_solucion || null,
            id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Falla no encontrada' });
        }

        // Si la falla se resuelve, cambiar estado del equipo
        if (estado === 'resuelta' || estado === 'cerrada') {
            const falla = result.rows[0];
            await pool.query(`
                UPDATE seg_equipos SET estado = $1, updated_at = CURRENT_TIMESTAMP 
                WHERE id = $2
            `, ['disponible', falla.equipo_id]);
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar falla:', error);
        res.status(500).json({ error: 'Error al actualizar falla' });
    }
};

// Eliminar una falla
exports.deleteFalla = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM seg_equipos_fallas WHERE id = $1 RETURNING *', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Falla no encontrada' });
        }

        res.json({ message: 'Falla eliminada correctamente' });
    } catch (error) {
        console.error('Error al eliminar falla:', error);
        res.status(500).json({ error: 'Error al eliminar falla' });
    }
};
