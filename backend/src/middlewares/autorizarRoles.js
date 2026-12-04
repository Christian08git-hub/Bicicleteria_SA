const pool = require('../config/db');

// Se usa después de verificarToken. Consulta la base en cada petición para que
// una cuenta inhabilitada pierda el acceso aunque su token siga vigente.
function autorizarRoles(...rolesPermitidos) {
  return async (req, res, next) => {
    try {
      const [filas] = await pool.execute(
        `SELECT c.activo, r.nombre AS rol
         FROM cliente c
         JOIN rol r ON r.id = c.rol_id
         WHERE c.id = ?`,
        [req.usuarioId],
      );
      const usuario = filas[0];

      if (!usuario || !usuario.activo) {
        return res.status(401).json({ mensaje: 'Usuario no disponible' });
      }

      if (!rolesPermitidos.includes(usuario.rol)) {
        return res
          .status(403)
          .json({ mensaje: 'No tienes permisos para esta operación' });
      }

      req.rol = usuario.rol;
      next();
    } catch (error) {
      console.error('Error de autorización:', error.message);
      res.status(500).json({ mensaje: 'Error interno del servidor' });
    }
  };
}

module.exports = autorizarRoles;
