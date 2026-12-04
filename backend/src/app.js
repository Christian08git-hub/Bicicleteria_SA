const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const pool = require('./config/db');

// cambio
const authRoutes = require('./auth/auth.routes');
const empleadosRoutes = require('./empleados/empleados.routes');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  }),
);

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/empleados', empleadosRoutes);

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

module.exports = app;
