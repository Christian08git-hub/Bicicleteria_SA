const pool = require('../config/db');

// Va después de autorizarRoles('empleado', 'administrador').
// Deja en req.empleadoId el id de la tabla `empleado` del usuario autenticado
// (null si es un administrador sin ficha de empleado). Un empleado inhabilitado
// no puede operar aunque su cuenta de usuario siga activa.
async function cargarEmpleado(req, res, next) {
  try {
    const [filas] = await pool.execute(
      'SELECT id_empleado, activo FROM empleado WHERE id_usuario = ?',
      [req.usuarioId],
    );
    const ficha = filas[0] || null;

    if (req.rol === 'empleado' && (!ficha || !ficha.activo)) {
      return res.status(403).json({ mensaje: 'Empleado no habilitado' });
    }

    req.empleadoId = ficha && ficha.activo ? ficha.id_empleado : null;
    next();
  } catch (error) {
    console.error('Error al cargar empleado:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
}

module.exports = cargarEmpleado;
