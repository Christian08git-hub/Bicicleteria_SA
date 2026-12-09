const pool = require('../config/db');

async function buscarPorCorreo(correo) {
  const [filas] = await pool.execute(
    `SELECT
       u.id_usuario AS id,
       u.nombre,
       u.apellido,
       u.correo,
       u.telefono,
       c.direccion,
       u.password_hash,
       u.activo,
       r.nombre AS rol
     FROM usuario u
     INNER JOIN rol r ON r.id_rol = u.id_rol
     LEFT JOIN cliente c ON c.id_usuario = u.id_usuario
     WHERE u.correo = ?`,
    [correo],
  );
  return filas[0] || null;
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(
    `SELECT
       u.id_usuario AS id,
       u.nombre,
       u.apellido,
       u.correo,
       u.telefono,
       c.direccion,
       u.activo,
       r.nombre AS rol,
       ca.nombre AS cargo
     FROM usuario u
     INNER JOIN rol r ON r.id_rol = u.id_rol
     LEFT JOIN cliente c ON c.id_usuario = u.id_usuario
     LEFT JOIN empleado e
       ON e.id_usuario = u.id_usuario
       AND e.activo = 1
     LEFT JOIN cargo ca
       ON ca.id_cargo = e.id_cargo
     WHERE u.id_usuario = ?`,
    [id],
  );

  return filas[0] || null;
}

async function obtenerRolCliente() {
  const [filas] = await pool.execute(
    'SELECT id_rol AS id FROM rol WHERE nombre = ?',
    ['cliente'],
  );
  return filas[0] || null;
}

async function crearUsuario(datos) {
  return enTransaccion(async (conexion) => {
    const [resultado] = await conexion.execute(
      `INSERT INTO usuario
        (nombre, apellido, telefono, correo, password_hash, id_rol, activo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        datos.nombre,
        datos.apellido,
        datos.telefono,
        datos.correo,
        datos.passwordHash,
        datos.rolId,
      ],
    );

    await conexion.execute(
      'INSERT INTO cliente (id_usuario, direccion) VALUES (?, ?)',
      [resultado.insertId, datos.direccion || null],
    );

    return resultado.insertId;
  });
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

module.exports = {
  buscarPorCorreo,
  buscarPorId,
  obtenerRolCliente,
  crearUsuario,
};
