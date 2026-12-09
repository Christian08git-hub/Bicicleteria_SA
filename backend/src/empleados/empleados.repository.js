const pool = require('../config/db');

// La API identifica al empleado mediante id_usuario.
// Los datos personales pertenecen a usuario y el perfil laboral a empleado.
const SELECT_EMPLEADO = `
  SELECT
    u.id_usuario AS id,
    u.nombre,
    u.apellido,
    u.telefono,
    u.correo,
    c.direccion,
    IF(u.activo = 1 AND e.activo = 1, 1, 0) AS activo,
    e.id_cargo AS cargoId,
    ca.nombre AS cargo,
    DATE_FORMAT(e.fecha_ingreso, '%Y-%m-%d') AS fechaIngreso,
    DATE_FORMAT(e.fecha_inhabilitacion, '%Y-%m-%d') AS fechaInhabilitacion
  FROM empleado e
  INNER JOIN usuario u ON u.id_usuario = e.id_usuario
  INNER JOIN rol r ON r.id_rol = u.id_rol AND r.nombre = 'empleado'
  LEFT JOIN cliente c ON c.id_usuario = u.id_usuario
  LEFT JOIN cargo ca ON ca.id_cargo = e.id_cargo
`;

async function listar(busqueda) {
  let sql = SELECT_EMPLEADO;
  const parametros = [];

  if (busqueda) {
    sql += ` WHERE CONCAT(u.nombre, ' ', u.apellido) LIKE ? OR u.correo LIKE ?`;
    const patron = `%${busqueda.replace(/[\\%_]/g, '\\$&')}%`;
    parametros.push(patron, patron);
  }

  const [filas] = await pool.execute(
    `${sql} ORDER BY u.nombre, u.apellido`,
    parametros,
  );
  return filas;
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(
    `${SELECT_EMPLEADO} WHERE u.id_usuario = ?`,
    [id],
  );
  return filas[0] || null;
}

async function listarCargos() {
  const [filas] = await pool.execute(
    `SELECT id_cargo AS id, nombre
     FROM cargo
     WHERE activo = 1
     ORDER BY nombre`,
  );
  return filas;
}

async function existeCargoActivo(id) {
  const [filas] = await pool.execute(
    'SELECT id_cargo FROM cargo WHERE id_cargo = ? AND activo = 1',
    [id],
  );
  return filas.length > 0;
}

async function enTransaccion(operacion) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await operacion(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function crear(datos, passwordHash) {
  return enTransaccion(async (conexion) => {
    const [roles] = await conexion.execute(
      "SELECT id_rol FROM rol WHERE nombre = 'empleado' LIMIT 1",
    );
    if (!roles.length) {
      const error = new Error('No está configurado el rol empleado');
      error.status = 500;
      throw error;
    }

    const [usuario] = await conexion.execute(
      `INSERT INTO usuario
        (nombre, apellido, telefono, correo, password_hash, id_rol, activo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        datos.nombre,
        datos.apellido,
        datos.telefono,
        datos.correo,
        passwordHash,
        roles[0].id_rol,
      ],
    );

    await conexion.execute(
      `INSERT INTO empleado
        (id_usuario, id_cargo, fecha_ingreso, activo, fecha_inhabilitacion)
       VALUES (?, ?, ?, 1, NULL)`,
      [usuario.insertId, datos.cargoId, datos.fechaIngreso],
    );

    return usuario.insertId;
  });
}

async function actualizar(id, datos, passwordHash) {
  return enTransaccion(async (conexion) => {
    const [resultado] = await conexion.execute(
      `UPDATE usuario u
       INNER JOIN empleado e ON e.id_usuario = u.id_usuario
       SET u.nombre = ?,
           u.apellido = ?,
           u.telefono = ?,
           u.correo = ?,
           u.password_hash = COALESCE(?, u.password_hash),
           e.id_cargo = ?,
           e.fecha_ingreso = ?
       WHERE u.id_usuario = ?`,
      [
        datos.nombre,
        datos.apellido,
        datos.telefono,
        datos.correo,
        passwordHash,
        datos.cargoId,
        datos.fechaIngreso,
        id,
      ],
    );

    if (!resultado.affectedRows) {
      const error = new Error('Empleado no encontrado');
      error.status = 404;
      throw error;
    }
  });
}

async function cambiarEstado(id, activo) {
  return enTransaccion(async (conexion) => {
    const [resultado] = await conexion.execute(
      `UPDATE usuario u
       INNER JOIN empleado e ON e.id_usuario = u.id_usuario
       SET u.activo = ?,
           e.activo = ?,
           e.fecha_inhabilitacion = IF(?, NULL, CURDATE())
       WHERE u.id_usuario = ?`,
      [activo ? 1 : 0, activo ? 1 : 0, activo ? 1 : 0, id],
    );

    if (!resultado.affectedRows) {
      const error = new Error('Empleado no encontrado');
      error.status = 404;
      throw error;
    }
  });
}

module.exports = {
  listar,
  buscarPorId,
  listarCargos,
  existeCargoActivo,
  crear,
  actualizar,
  cambiarEstado,
};
