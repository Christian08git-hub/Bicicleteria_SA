const pool = require("../config/db");

// El id que expone la API es el del usuario (cliente.id).
const SELECT_EMPLEADO = `
  SELECT c.id, c.nombre, c.apellido, c.telefono, c.correo, c.direccion, c.activo,
         e.cargo_id AS cargoId, g.nombre AS cargo,
         DATE_FORMAT(e.fecha_ingreso, '%Y-%m-%d') AS fechaIngreso,
         DATE_FORMAT(e.fecha_inhabilitacion, '%Y-%m-%d') AS fechaInhabilitacion
  FROM cliente c
  JOIN rol r ON r.id = c.rol_id AND r.nombre = 'empleado'
  LEFT JOIN empleado e ON e.usuario_id = c.id
  LEFT JOIN cargo g ON g.id = e.cargo_id`;

async function listar(busqueda) {
  let sql = SELECT_EMPLEADO;
  const parametros = [];

  if (busqueda) {
    const patron = `%${busqueda.replace(/[\\%_]/g, "\\$&")}%`;
    sql += " WHERE CONCAT(c.nombre, ' ', c.apellido) LIKE ? OR c.correo LIKE ?";
    parametros.push(patron, patron);
  }

  const [filas] = await pool.execute(`${sql} ORDER BY c.nombre, c.apellido`, parametros);
  return filas;
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(`${SELECT_EMPLEADO} WHERE c.id = ?`, [id]);
  return filas[0] || null;
}

async function listarCargos() {
  const [filas] = await pool.execute(
    "SELECT id, nombre FROM cargo WHERE activo = 1 ORDER BY nombre"
  );
  return filas;
}

async function existeCargoActivo(id) {
  const [filas] = await pool.execute("SELECT id FROM cargo WHERE id = ? AND activo = 1", [id]);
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

function guardarPerfil(conexion, usuarioId, datos) {
  return conexion.execute(
    `INSERT INTO empleado (usuario_id, cargo_id, fecha_ingreso) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE cargo_id = VALUES(cargo_id), fecha_ingreso = VALUES(fecha_ingreso)`,
    [usuarioId, datos.cargoId, datos.fechaIngreso]
  );
}

function crear(datos, passwordHash) {
  return enTransaccion(async (conexion) => {
    const [resultado] = await conexion.execute(
      `INSERT INTO cliente (nombre, apellido, telefono, correo, direccion, password_hash, rol_id)
       SELECT ?, ?, ?, ?, ?, ?, id FROM rol WHERE nombre = 'empleado'`,
      [datos.nombre, datos.apellido, datos.telefono, datos.correo, datos.direccion, passwordHash]
    );

    if (resultado.affectedRows !== 1) {
      throw new Error("No está configurado el rol empleado");
    }

    await guardarPerfil(conexion, resultado.insertId, datos);
    return resultado.insertId;
  });
}

function actualizar(id, datos, passwordHash) {
  return enTransaccion(async (conexion) => {
    await conexion.execute(
      `UPDATE cliente
       SET nombre = ?, apellido = ?, telefono = ?, correo = ?, direccion = ?,
           password_hash = COALESCE(?, password_hash)
       WHERE id = ?`,
      [datos.nombre, datos.apellido, datos.telefono, datos.correo, datos.direccion, passwordHash, id]
    );
    await guardarPerfil(conexion, id, datos);
  });
}

function cambiarEstado(id, activo) {
  return enTransaccion(async (conexion) => {
    await conexion.execute("UPDATE cliente SET activo = ? WHERE id = ?", [activo ? 1 : 0, id]);
    await conexion.execute(
      `INSERT INTO empleado (usuario_id, fecha_inhabilitacion)
       VALUES (?, IF(?, NULL, CURDATE()))
       ON DUPLICATE KEY UPDATE fecha_inhabilitacion = VALUES(fecha_inhabilitacion)`,
      [id, activo ? 1 : 0]
    );
  });
}

module.exports = {
  listar,
  buscarPorId,
  listarCargos,
  existeCargoActivo,
  crear,
  actualizar,
  cambiarEstado
};
