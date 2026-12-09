const pool = require("../config/db");

const SELECT_ORDEN = `
  SELECT o.id_orden_servicio AS id,
         CONCAT('ORD-', LPAD(o.id_orden_servicio, 3, '0')) AS codigo,
         o.id_cliente AS clienteId, uc.nombre AS cliente,
         o.id_empleado AS empleadoId, ue.nombre AS empleado,
         o.descripcion_bicicleta AS bicicleta,
         o.descripcion_problema AS problema,
         d.id_servicio AS servicioId, s.nombre AS servicio,
         o.costo_estimado AS costoEstimado,
         o.presupuesto_aceptado AS presupuestoAceptado,
         o.estado, o.observaciones,
         DATE_FORMAT(o.fecha_solicitud, '%Y-%m-%d %H:%i') AS fechaSolicitud,
         DATE_FORMAT(o.fecha_inicio, '%Y-%m-%d %H:%i') AS fechaInicio,
         DATE_FORMAT(o.fecha_finalizacion, '%Y-%m-%d %H:%i') AS fechaFinalizacion,
         DATE_FORMAT(o.fecha_entrega, '%Y-%m-%d %H:%i') AS fechaEntrega
  FROM orden_servicio o
  JOIN cliente c ON c.id_cliente = o.id_cliente
  JOIN usuario uc ON uc.id_usuario = c.id_usuario
  LEFT JOIN empleado e ON e.id_empleado = o.id_empleado
  LEFT JOIN usuario ue ON ue.id_usuario = e.id_usuario
  LEFT JOIN detalle_orden_servicio d ON d.id_orden_servicio = o.id_orden_servicio
  LEFT JOIN servicio s ON s.id_servicio = d.id_servicio`;

function normalizar(fila) {
  return {
    ...fila,
    costoEstimado: fila.costoEstimado === null ? null : Number(fila.costoEstimado),
    presupuestoAceptado: Boolean(fila.presupuestoAceptado)
  };
}

async function listar({ busqueda, estado }) {
  const condiciones = [];
  const parametros = [];

  if (estado) {
    condiciones.push("o.estado = ?");
    parametros.push(estado);
  }
  if (busqueda) {
    const patron = `%${busqueda.replace(/[\\%_]/g, "\\$&")}%`;
    condiciones.push(
      `(CONCAT('ORD-', LPAD(o.id_orden_servicio, 3, '0')) LIKE ? OR o.descripcion_bicicleta LIKE ?
        OR uc.nombre LIKE ? OR s.nombre LIKE ?)`
    );
    parametros.push(patron, patron, patron, patron);
  }

  const where = condiciones.length ? ` WHERE ${condiciones.join(" AND ")}` : "";
  const [filas] = await pool.execute(
    `${SELECT_ORDEN}${where} ORDER BY o.id_orden_servicio DESC`,
    parametros
  );
  return filas.map(normalizar);
}

async function buscarPorId(id, conexion = pool) {
  const [filas] = await conexion.execute(`${SELECT_ORDEN} WHERE o.id_orden_servicio = ?`, [id]);
  return filas[0] ? normalizar(filas[0]) : null;
}

async function listarServicios() {
  const [filas] = await pool.execute(
    `SELECT id_servicio AS id, nombre, descripcion, precio_base AS precioBase, tiempo_estimado AS tiempoEstimado
     FROM servicio WHERE activo = 1 ORDER BY nombre`
  );
  return filas.map((fila) => ({ ...fila, precioBase: Number(fila.precioBase) }));
}

async function listarClientes() {
  const [filas] = await pool.execute(
    `SELECT c.id_cliente AS id, u.nombre, u.correo
     FROM cliente c JOIN usuario u ON u.id_usuario = c.id_usuario
     WHERE u.activo = 1 ORDER BY u.nombre`
  );
  return filas;
}

async function listarMecanicos(soloEmpleadoId = null) {
  let sql = `SELECT e.id_empleado AS id, u.nombre, g.nombre AS cargo
             FROM empleado e
             JOIN usuario u ON u.id_usuario = e.id_usuario
             JOIN cargo g ON g.id_cargo = e.id_cargo
             WHERE e.activo = 1 AND u.activo = 1`;
  const parametros = [];
  if (soloEmpleadoId) {
    sql += " AND e.id_empleado = ?";
    parametros.push(soloEmpleadoId);
  }
  const [filas] = await pool.execute(`${sql} ORDER BY u.nombre`, parametros);
  return filas;
}

async function existeClienteActivo(id) {
  const [filas] = await pool.execute(
    `SELECT c.id_cliente FROM cliente c JOIN usuario u ON u.id_usuario = c.id_usuario
     WHERE c.id_cliente = ? AND u.activo = 1`,
    [id]
  );
  return filas.length > 0;
}

async function existeServicioActivo(id) {
  const [filas] = await pool.execute(
    "SELECT id_servicio FROM servicio WHERE id_servicio = ? AND activo = 1",
    [id]
  );
  return filas.length > 0;
}

async function existeEmpleadoActivo(id) {
  const [filas] = await pool.execute(
    `SELECT e.id_empleado FROM empleado e JOIN usuario u ON u.id_usuario = e.id_usuario
     WHERE e.id_empleado = ? AND e.activo = 1 AND u.activo = 1`,
    [id]
  );
  return filas.length > 0;
}

async function precioBaseServicio(id, conexion = pool) {
  const [filas] = await conexion.execute(
    "SELECT precio_base FROM servicio WHERE id_servicio = ?",
    [id]
  );
  return filas[0] ? Number(filas[0].precio_base) : 0;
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

// Bloquea la fila para serializar cambios de estado concurrentes.
async function bloquearOrden(conexion, id) {
  const [filas] = await conexion.execute(
    `SELECT id_orden_servicio, id_empleado, estado, costo_estimado, presupuesto_aceptado
     FROM orden_servicio WHERE id_orden_servicio = ? FOR UPDATE`,
    [id]
  );
  return filas[0] || null;
}

module.exports = {
  listar,
  buscarPorId,
  listarServicios,
  listarClientes,
  listarMecanicos,
  existeClienteActivo,
  existeServicioActivo,
  existeEmpleadoActivo,
  precioBaseServicio,
  enTransaccion,
  bloquearOrden
};
