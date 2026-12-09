const pool = require('../config/db');

// Debe ejecutarse después de verificarToken.
function autorizarRoles(...rolesPermitidos) {
  return async (req, res, next) => {
    try {
      const [filas] = await pool.execute(
        `SELECT u.activo, r.nombre AS rol
         FROM usuario u
         INNER JOIN rol r ON r.id_rol = u.id_rol
         WHERE u.id_usuario = ?`,
        [req.usuarioId],
      );

      const usuario = filas[0];

      if (!usuario || usuario.activo !== 1) {
        return res.status(401).json({
          mensaje: 'Usuario no disponible',
        });
      }

      if (!rolesPermitidos.includes(usuario.rol)) {
        return res.status(403).json({
          mensaje: 'No tienes permisos para esta operación',
        });
      }

      req.rol = usuario.rol;
      return next();
    } catch (error) {
      console.error('Error de autorización:', error);
      return res.status(500).json({
        mensaje: 'Error interno del servidor',
      });
    }
  };
}

module.exports = autorizarRoles;
