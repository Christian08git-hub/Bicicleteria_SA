const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const pool = require('./config/db');

// cambio
const authRoutes = require('./auth/auth.routes');
const empleadosRoutes = require('./empleados/empleados.routes');
const ordenesRoutes = require('./ordenes/ordenes.routes');
const inventarioRoutes = require('./inventario/inventario.routes');
const panelEmpleadoRoutes = require('./panel-empleado/panelEmpleado.routes');
const ventasRoutes = require('./ventas/ventas.routes');
const clientesRoutes = require('./clientes/clientes.routes');
const recuperacionRoutes = require('./recuperacion/recuperacion.routes');
const proveedoresRoutes = require('./proveedores/proveedores.routes');
const suministrosRoutes = require('./suministros/suministros.routes');
const catalogoRoutes = require('./catalogo/catalogo.routes');
const pedidosRoutes = require('./pedidos/pedidos.routes');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  }),
);

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/empleados', empleadosRoutes);
app.use('/api/ordenes', ordenesRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/panel-empleado', panelEmpleadoRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/recuperacion', recuperacionRoutes);
app.use('/api/proveedores', proveedoresRoutes);
app.use('/api/suministros', suministrosRoutes);
app.use('/api/catalogo', catalogoRoutes);
app.use('/api/pedidos', pedidosRoutes);

app.get('/api', (req, res) => {
  res.status(200).json({
    mensaje: 'Api bicicleteria funcionando',
  });
});

app.get('/api/test-db', async (req, res) => {
  try {
    const [filas] = await pool.query('SELECT DATABASE() AS baseDatos');

    res.status(200).json({
      mensaje: 'Conexion exitosa con MYSQL',
      baseDatos: filas[0].baseDatos,
    });
  } catch (error) {
    console.error('Error de conexion', error.message);

    res.status(500).json({
      mensaje: 'No se pudo conectar con MYSQL',
    });
  }
});

// Respaldo para errores no controlados (JSON mal formado, etc.).
app.use((error, req, res, next) => {
  console.error('Error API:', error.message);
  res.status(error.status || 500).json({
    mensaje:
      error.status && error.status < 500
        ? error.message
        : 'Error interno del servidor',
  });
});

module.exports = app;
