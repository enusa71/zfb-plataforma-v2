const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');


// Configurar zona horaria de Colombia (UTC-5)
process.env.TZ = 'America/Bogota';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const corsOptions = {
  origin: [
    'http://vpn.zonafrancabarranquilla.com:8889',    // ← AGREGAR HTTP
    'https://vpn.zonafrancabarranquilla.com:8889',   // ← AGREGAR HTTPS
    'http://vpn.zonafrancabarranquilla.com',         // ← AGREGAR HTTP
    'https://vpn.zonafrancabarranquilla.com',
    'http://10.2.101.61',
    'http://localhost'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  validate: {
    xForwardedForHeader: false
  }
});
app.use('/api/', limiter);

// ===== RUTAS =====
const authRoutes = require('./src/routes/auth.routes');
app.use('/api/auth', authRoutes);

const usuariosRoutes = require('./src/routes/usuarios.routes');
app.use('/api/usuarios', usuariosRoutes);

const activosRoutes = require('./src/routes/activos.routes');
app.use('/api/activos', activosRoutes);

const mantenimientoRoutes = require('./src/routes/mantenimiento.routes');
app.use('/api/mantenimiento', mantenimientoRoutes);

const dashboardRoutes = require('./src/routes/dashboard.routes');
app.use('/api/dashboard', dashboardRoutes);

const tiposRoutes = require('./src/routes/tipos.routes');
app.use('/api/tipos-mantenimiento', tiposRoutes);

const downloadRoutes = require('./src/routes/download.routes');
app.use('/api/download', downloadRoutes);

const permisosRoutes = require('./src/routes/permisosRoutes');
const auditoriaRoutes = require("./src/routes/auditoriaRoutes");
const permisosRutaRoutes = require("./src/routes/permisosRutaRoutes");
app.use('/api/permisos', permisosRoutes);
app.use("/api/auditoria", auditoriaRoutes);
app.use("/api/permisos", permisosRutaRoutes);

const areasRoutes = require('./src/routes/areas.routes');
app.use('/api/areas', areasRoutes);

// Importar rutas de seguridad
const seguridadRoutes = require('./src/routes/seguridadRoutes');

// Usar rutas de seguridad
app.use('/api/seguridad', seguridadRoutes);

// ===== HEALTH =====
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ===== ERRORES =====
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ===== INICIO =====
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ API WPA Industrial corriendo en http://10.2.101.61:${PORT}`);
  console.log(`📊 Health check: http://10.2.101.61:${PORT}/api/health`);
});
