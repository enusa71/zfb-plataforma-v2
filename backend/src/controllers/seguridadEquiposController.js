const pool = require("../models/db");

// =============================================
// CONTROLADOR DE EQUIPOS DE SEGURIDAD
// =============================================

// Obtener todos los equipos
exports.getEquipos = async (req, res) => {
    try {
        const { sucursal_id, categoria_id, estado } = req.query;
        let query = `
            SELECT e.*, 
                   c.nombre as categoria_nombre, 
                   g.nombre as grupo_nombre, 
                   s.nombre as sucursal_nombre
            FROM seg_equipos e
            LEFT JOIN seg_equipos_categorias c ON e.categoria_id = c.id
            LEFT JOIN seg_equipos_grupos g ON e.grupo_id = g.id
            LEFT JOIN seg_equipos_sucursales s ON e.sucursal_id = s.id
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 1;

        if (sucursal_id) {
            query += ` AND e.sucursal_id = $${paramCount}`;
            params.push(sucursal_id);
            paramCount++;
        }

        if (categoria_id) {
            query += ` AND e.categoria_id = $${paramCount}`;
            params.push(categoria_id);
            paramCount++;
        }

        if (estado) {
            query += ` AND e.estado = $${paramCount}`;
            params.push(estado);
            paramCount++;
        }

        query += ` ORDER BY e.codigo`;

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener equipos:', error);
        res.status(500).json({ error: 'Error al obtener equipos' });
    }
};

// Obtener un equipo por ID
exports.getEquipoById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT e.*, 
                   c.nombre as categoria_nombre, 
                   g.nombre as grupo_nombre, 
                   s.nombre as sucursal_nombre
            FROM seg_equipos e
            LEFT JOIN seg_equipos_categorias c ON e.categoria_id = c.id
            LEFT JOIN seg_equipos_grupos g ON e.grupo_id = g.id
            LEFT JOIN seg_equipos_sucursales s ON e.sucursal_id = s.id
            WHERE e.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Equipo no encontrado' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al obtener equipo:', error);
        res.status(500).json({ error: 'Error al obtener equipo' });
    }
};

// Crear un nuevo equipo
exports.createEquipo = async (req, res) => {
    try {
        const {
            codigo,
            nombre,
            categoria_id,
            grupo_id,
            sucursal_id,
            modelo,
            serial,
            fecha_instalacion,
            fecha_compra,
            vida_util_dias,
            estado,
            ubicacion,
            observaciones
        } = req.body;

        // Validar campos obligatorios
        if (!codigo || !nombre) {
            return res.status(400).json({ error: 'Código y nombre son obligatorios' });
        }

        const result = await pool.query(`
            INSERT INTO seg_equipos (
                codigo, nombre, categoria_id, grupo_id, sucursal_id,
                modelo, serial, fecha_instalacion, fecha_compra,
                vida_util_dias, estado, ubicacion, observaciones
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `, [
            codigo,
            nombre,
            categoria_id || null,
            grupo_id || null,
            sucursal_id || null,
            modelo || null,
            serial || null,
            fecha_instalacion || null,
            fecha_compra || null,
            vida_util_dias || 10950,
            estado || 'disponible',
            ubicacion || null,
            observaciones || null
        ]);

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear equipo:', error);
        if (error.code === '23505') {
            return res.status(400).json({ error: 'El código ya existe' });
        }
        res.status(500).json({ error: 'Error al crear equipo' });
    }
};

// Actualizar un equipo
exports.updateEquipo = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            codigo,
            nombre,
            categoria_id,
            grupo_id,
            sucursal_id,
            modelo,
            serial,
            fecha_instalacion,
            fecha_compra,
            vida_util_dias,
            estado,
            ubicacion,
            observaciones
        } = req.body;

        // Verificar que el equipo existe
        const existe = await pool.query('SELECT * FROM seg_equipos WHERE id = $1', [id]);
        if (existe.rows.length === 0) {
            return res.status(404).json({ error: 'Equipo no encontrado' });
        }

        // Guardar estado anterior para historial
        const estadoAnterior = existe.rows[0].estado;

        const result = await pool.query(`
            UPDATE seg_equipos SET
                codigo = $1,
                nombre = $2,
                categoria_id = $3,
                grupo_id = $4,
                sucursal_id = $5,
                modelo = $6,
                serial = $7,
                fecha_instalacion = $8,
                fecha_compra = $9,
                vida_util_dias = $10,
                estado = $11,
                ubicacion = $12,
                observaciones = $13,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $14
            RETURNING *
        `, [
            codigo,
            nombre,
            categoria_id || null,
            grupo_id || null,
            sucursal_id || null,
            modelo || null,
            serial || null,
            fecha_instalacion || null,
            fecha_compra || null,
            vida_util_dias || 10950,
            estado || 'disponible',
            ubicacion || null,
            observaciones || null,
            id
        ]);

        // Registrar cambio de estado en historial
        if (estadoAnterior !== estado) {
            await pool.query(`
                INSERT INTO seg_equipos_historial (
                    equipo_id, estado_anterior, estado_nuevo, usuario_id, motivo
                ) VALUES ($1, $2, $3, $4, $5)
            `, [id, estadoAnterior, estado, req.usuario?.id || null, 'Cambio de estado']);
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar equipo:', error);
        if (error.code === '23505') {
            return res.status(400).json({ error: 'El código ya existe' });
        }
        res.status(500).json({ error: 'Error al actualizar equipo' });
    }
};

// Eliminar un equipo
exports.deleteEquipo = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query('DELETE FROM seg_equipos WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Equipo no encontrado' });
        }

        res.json({ message: 'Equipo eliminado correctamente' });
    } catch (error) {
        console.error('Error al eliminar equipo:', error);
        res.status(500).json({ error: 'Error al eliminar equipo' });
    }
};

// Obtener estadísticas para el dashboard
exports.getDashboardStats = async (req, res) => {
    try {
        const { sucursal_id } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];
        let paramCount = 1;

        if (sucursal_id) {
            whereClause += ` AND e.sucursal_id = $${paramCount}`;
            params.push(sucursal_id);
            paramCount++;
        }

        // Total de equipos
        const totalQuery = await pool.query(`SELECT COUNT(*) as total FROM seg_equipos e ${whereClause}`, params);

        // Equipos por estado
        const estadoQuery = await pool.query(`
            SELECT estado, COUNT(*) as cantidad 
            FROM seg_equipos e ${whereClause}
            GROUP BY estado
        `, params);

        // Equipos por categoría
        const categoriaQuery = await pool.query(`
            SELECT c.nombre, COUNT(e.id) as cantidad 
            FROM seg_equipos e
            LEFT JOIN seg_equipos_categorias c ON e.categoria_id = c.id
            ${whereClause}
            GROUP BY c.nombre
            ORDER BY cantidad DESC
        `, params);

        // Fallas activas
        const fallasQuery = await pool.query(`
            SELECT COUNT(*) as activas 
            FROM seg_equipos_fallas 
            WHERE estado IN ('abierta', 'en_proceso')
        `);

        // Top 5 equipos con más tiempo fuera de servicio
        const topDowntime = await pool.query(`
            SELECT 
                e.codigo,
                e.nombre,
                s.nombre as sucursal,
                EXTRACT(DAY FROM (COALESCE(f.fecha_solucion, CURRENT_TIMESTAMP) - f.fecha_inicio)) as dias_caido
            FROM seg_equipos_fallas f
            JOIN seg_equipos e ON f.equipo_id = e.id
            LEFT JOIN seg_equipos_sucursales s ON e.sucursal_id = s.id
            WHERE f.estado IN ('abierta', 'en_proceso')
            ORDER BY dias_caido DESC
            LIMIT 5
        `);

        res.json({
            total_equipos: parseInt(totalQuery.rows[0].total),
            por_estado: estadoQuery.rows,
            por_categoria: categoriaQuery.rows,
            fallas_activas: parseInt(fallasQuery.rows[0].activas),
            top_downtime: topDowntime.rows
        });
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};

// =============================================
// SUCURSALES
// =============================================
exports.getSucursales = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, codigo, nombre, direccion, activo FROM seg_equipos_sucursales WHERE activo = true ORDER BY nombre'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener sucursales:', error);
        res.status(500).json({ error: 'Error al obtener sucursales' });
    }
};
