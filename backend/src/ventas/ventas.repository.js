const pool = require('../config/db');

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

async function usuarioActivo(usuarioId, conexion) {
  const [filas] = await conexion.execute(
    `SELECT id_usuario
     FROM usuario
     WHERE id_usuario = ? AND activo = 1`,
    [usuarioId],
  );

  return filas.length > 0;
}

async function clienteActivo(clienteId, conexion) {
  if (clienteId === null || clienteId === undefined) {
    return true;
  }

  const [filas] = await conexion.execute(
    `SELECT c.id_cliente
     FROM cliente c
     INNER JOIN usuario u ON u.id_usuario = c.id_usuario
     WHERE c.id_cliente = ? AND u.activo = 1`,
    [clienteId],
  );

  return filas.length > 0;
}

async function empleadoActivo(empleadoId, usuarioId, conexion) {
  if (empleadoId === null || empleadoId === undefined) {
    return false;
  }

  const [filas] = await conexion.execute(
    `SELECT e.id_empleado
     FROM empleado e
     INNER JOIN usuario u ON u.id_usuario = e.id_usuario
     WHERE e.id_empleado = ?
       AND e.id_usuario = ?
       AND e.activo = 1
       AND u.activo = 1`,
    [empleadoId, usuarioId],
  );

  return filas.length > 0;
}

async function crear({
  clienteId,
  usuarioId,
  rol,
  empleadoId,
  metodoPago,
  observaciones,
  productos,
}) {
  return enTransaccion(async (conexion) => {
    if (!(await usuarioActivo(usuarioId, conexion))) {
      const error = new Error(
        'El usuario que registra la venta no está disponible',
      );
      error.status = 401;
      throw error;
    }

    // Un empleado debe tener una ficha laboral activa
    // asociada a su propia cuenta.

    // Toda venta debe tener un empleado responsable.
    if (
      rol !== 'empleado' ||
      !(await empleadoActivo(empleadoId, usuarioId, conexion))
    ) {
      const error = new Error('Solo un empleado activo puede registrar ventas');
      error.status = 403;
      throw error;
    }

    // Si el administrador tiene ficha laboral, también
    // verificamos que esté activa y corresponda a su cuenta.
    if (rol === 'administrador' && empleadoId !== null) {
      if (!(await empleadoActivo(empleadoId, usuarioId, conexion))) {
        const error = new Error(
          'La ficha laboral del administrador no está activa',
        );
        error.status = 403;
        throw error;
      }
    }

    if (!(await clienteActivo(clienteId, conexion))) {
      const error = new Error('El cliente no existe o está inhabilitado');
      error.status = 400;
      throw error;
    }

    // Orden estable de bloqueo para reducir el riesgo de deadlocks.
    const itemsOrdenados = [...productos].sort(
      (a, b) => a.productoId - b.productoId,
    );

    const itemsCalculados = [];
    let totalCentavos = 0;

    for (const item of itemsOrdenados) {
      const [filas] = await conexion.execute(
        `SELECT id_producto, nombre, precio, stock
         FROM producto
         WHERE id_producto = ? AND activo = 1
         FOR UPDATE`,
        [item.productoId],
      );

      if (!filas.length) {
        const error = new Error(
          `El producto ${item.productoId} no existe o está inhabilitado`,
        );
        error.status = 404;
        throw error;
      }

      const producto = filas[0];
      const stockActual = Number(producto.stock);

      if (stockActual < item.cantidad) {
        const error = new Error(
          `Stock insuficiente para "${producto.nombre}". Disponible: ${stockActual}; solicitado: ${item.cantidad}`,
        );
        error.status = 409;
        throw error;
      }

      const precioCentavos = Math.round(Number(producto.precio) * 100);
      const subtotalCentavos = precioCentavos * item.cantidad;

      totalCentavos += subtotalCentavos;

      itemsCalculados.push({
        productoId: Number(producto.id_producto),
        nombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: (precioCentavos / 100).toFixed(2),
        subtotal: (subtotalCentavos / 100).toFixed(2),
      });
    }

    const total = (totalCentavos / 100).toFixed(2);

    const [venta] = await conexion.execute(
      `INSERT INTO venta
        (metodo_pago, total, id_cliente, id_empleado,
         id_usuario_registra, observaciones)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        metodoPago,
        total,
        clienteId ?? null,
        empleadoId ?? null,
        usuarioId,
        observaciones ?? null,
      ],
    );

    for (const item of itemsCalculados) {
      await conexion.execute(
        `INSERT INTO detalle_venta
          (id_venta, id_producto, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [
          venta.insertId,
          item.productoId,
          item.cantidad,
          item.precioUnitario,
          item.subtotal,
        ],
      );

      const [actualizacion] = await conexion.execute(
        `UPDATE producto
         SET stock = stock - ?
         WHERE id_producto = ?
           AND activo = 1
           AND stock >= ?`,
        [item.cantidad, item.productoId, item.cantidad],
      );

      if (actualizacion.affectedRows !== 1) {
        const error = new Error(
          'El inventario cambió durante la venta. Intenta nuevamente.',
        );
        error.status = 409;
        throw error;
      }
    }

    return {
      id: Number(venta.insertId),
      total: Number(total),
      metodoPago,
      clienteId: clienteId ?? null,
      empleadoId: empleadoId ?? null,
      usuarioRegistraId: Number(usuarioId),
      productos: itemsCalculados,
    };
  });
}

async function listar({ empleadoId = null, rol }) {
  const condiciones = [];
  const parametros = [];

  if (rol === 'empleado') {
    condiciones.push('v.id_empleado = ?');
    parametros.push(empleadoId);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';

  const [ventas] = await pool.execute(
    `SELECT
        v.id_venta AS id,
        v.fecha,
        v.metodo_pago AS metodoPago,
        v.total,
        v.id_cliente AS clienteId,
        uc.nombre AS cliente,
        v.id_empleado AS empleadoId,
        ue.nombre AS empleado,
        v.id_usuario_registra AS usuarioRegistraId,
        ur.nombre AS usuarioRegistra,
        v.observaciones
     FROM venta v
     LEFT JOIN cliente c
        ON c.id_cliente = v.id_cliente
     LEFT JOIN usuario uc
        ON uc.id_usuario = c.id_usuario
     LEFT JOIN empleado e
        ON e.id_empleado = v.id_empleado
     LEFT JOIN usuario ue
        ON ue.id_usuario = e.id_usuario
     LEFT JOIN usuario ur
        ON ur.id_usuario = v.id_usuario_registra
     ${where}
     ORDER BY v.fecha DESC, v.id_venta DESC
     LIMIT 300`,
    parametros,
  );

  if (!ventas.length) {
    return [];
  }

  const ids = ventas.map((v) => v.id);
  const marcas = ids.map(() => '?').join(',');

  const [detalles] = await pool.execute(
    `SELECT
        d.id_venta AS ventaId,
        d.id_producto AS productoId,
        p.nombre AS producto,
        d.cantidad,
        d.precio_unitario AS precioUnitario,
        d.subtotal
     FROM detalle_venta d
     INNER JOIN producto p
        ON p.id_producto = d.id_producto
     WHERE d.id_venta IN (${marcas})
     ORDER BY d.id_det_venta`,
    ids,
  );

  const porVenta = new Map();

  for (const detalle of detalles) {
    if (!porVenta.has(detalle.ventaId)) {
      porVenta.set(detalle.ventaId, []);
    }

    porVenta.get(detalle.ventaId).push({
      productoId: Number(detalle.productoId),
      producto: detalle.producto,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
    });
  }

  return ventas.map((v) => ({
    ...v,
    total: Number(v.total),
    productos: porVenta.get(v.id) || [],
  }));
}

async function buscarPorId(id, contexto) {
  const ventas = await listar(contexto);

  return ventas.find((v) => Number(v.id) === Number(id)) || null;
}

async function listarClientesVenta() {
  const [filas] = await pool.execute(
    `SELECT
        c.id_cliente AS id,
        u.nombre,
        u.apellido,
        CONCAT_WS(' ', u.nombre, u.apellido) AS nombreCompleto
     FROM cliente c
     INNER JOIN usuario u
        ON u.id_usuario = c.id_usuario
     INNER JOIN rol r
        ON r.id_rol = u.id_rol
     WHERE u.activo = 1
       AND r.nombre = 'cliente'
     ORDER BY u.nombre, u.apellido`,
  );

  return filas;
}

async function obtenerContexto({ usuarioId, rol, empleadoId }) {
  if (rol !== 'empleado' || !empleadoId) {
    const error = new Error('No hay un empleado responsable en la sesión');
    error.status = 403;
    throw error;
  }

  const [filas] = await pool.execute(
    `SELECT
        e.id_empleado AS empleadoId,
        u.id_usuario AS usuarioId,
        CONCAT_WS(' ', u.nombre, u.apellido) AS nombre
     FROM empleado e
     INNER JOIN usuario u
        ON u.id_usuario = e.id_usuario
     WHERE e.id_empleado = ?
       AND e.id_usuario = ?
       AND e.activo = 1
       AND u.activo = 1`,
    [empleadoId, usuarioId],
  );

  if (!filas.length) {
    const error = new Error('No se encontró la ficha laboral activa');
    error.status = 403;
    throw error;
  }

  return filas[0];
}

module.exports = {
  crear,
  listar,
  buscarPorId,
  listarClientesVenta,
  obtenerContexto,
};
