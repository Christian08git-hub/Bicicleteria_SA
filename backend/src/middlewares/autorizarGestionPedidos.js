const pool = require('../config/db');

// Solo administradores y empleados con cargo Auxiliar
// pueden gestionar pedidos de clientes.
async function autorizarGestionPedidos(req, res, next) {
  try {
    // El administrador puede gestionar todos los pedidos.
    if (req.rol === 'administrador') {
      return next();
    }

    if (req.rol !== 'empleado' || !req.empleadoId) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para gestionar pedidos.',
      });
    }

    const [filas] = await pool.execute(
      `SELECT g.nombre AS cargo
       FROM empleado e
       INNER JOIN cargo g ON g.id_cargo = e.id_cargo
       WHERE e.id_empleado = ?
         AND e.activo = 1
         AND LOWER(TRIM(g.nombre)) = 'auxiliar'`,
      [req.empleadoId],
    );

    if (!filas.length) {
      return res.status(403).json({
        mensaje:
          'Esta función está disponible para el personal de ventas y atención al cliente.',
      });
    }

    req.cargo = filas[0].cargo;
    return next();
  } catch (error) {
    console.error('Error al verificar el cargo para pedidos:', error.message);

    return res.status(500).json({
      mensaje: 'Error interno del servidor',
    });
  }
}

module.exports = autorizarGestionPedidos;
