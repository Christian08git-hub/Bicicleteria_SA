const pool = require('../config/db');
const { errorConEstado } = require('../utils/errores');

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

async function obtenerClienteId(usuarioId, conexion) {
  const [filas] = await conexion.execute(
    `SELECT c.id_cliente
     FROM cliente c
     INNER JOIN usuario u ON u.id_usuario = c.id_usuario
     WHERE c.id_usuario = ?
       AND u.activo = 1`,
    [usuarioId],
  );

  if (!filas.length) {
    throw errorConEstado('No se encontró un perfil de cliente activo', 403);
  }

  return Number(filas[0].id_cliente);
}

async function crear(usuarioId, datos) {
  return enTransaccion(async (conexion) => {
    const clienteId = await obtenerClienteId(usuarioId, conexion);

    // Bloqueamos los productos en orden para evitar reservas simultáneas.
    const items = [...datos.productos].sort(
      (a, b) => a.productoId - b.productoId,
    );

    const calculados = [];
    let totalCentavos = 0;

    for (const item of items) {
      const [filas] = await conexion.execute(
        `SELECT id_producto, nombre, precio, stock
         FROM producto
         WHERE id_producto = ?
           AND activo = 1
         FOR UPDATE`,
        [item.productoId],
      );

      if (!filas.length) {
        throw errorConEstado(
          `El producto ${item.productoId} no existe o está inhabilitado`,
          404,
        );
      }

      const producto = filas[0];

      // Consultamos las unidades que ya están reservadas.
      const [reservas] = await conexion.execute(
        `SELECT dp.cantidad
         FROM detalle_pedido dp
         INNER JOIN pedido pe
           ON pe.id_pedido = dp.id_pedido
         WHERE dp.id_producto = ?
           AND pe.estado IN ('Pendiente', 'Preparado')
         FOR UPDATE`,
        [item.productoId],
      );

      const stock = Number(producto.stock);

      const reservado = reservas.reduce(
        (suma, fila) => suma + Number(fila.cantidad),
        0,
      );

      const disponible = stock - reservado;

      if (item.cantidad > disponible) {
        throw errorConEstado(
          `Stock insuficiente para "${producto.nombre}". Disponible: ${Math.max(disponible, 0)}`,
          409,
        );
      }

      // El precio siempre se obtiene de la base de datos.
      const precioCentavos = Math.round(Number(producto.precio) * 100);

      const subtotalCentavos = precioCentavos * item.cantidad;

      totalCentavos += subtotalCentavos;

      calculados.push({
        productoId: Number(producto.id_producto),
        nombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: (precioCentavos / 100).toFixed(2),
        subtotal: (subtotalCentavos / 100).toFixed(2),
      });
    }

    const total = (totalCentavos / 100).toFixed(2);

    // Registramos el pedido sin generar todavía una venta.
    const [resultado] = await conexion.execute(
      `INSERT INTO pedido
        (id_cliente, total, estado, observaciones)
       VALUES (?, ?, 'Pendiente', ?)`,
      [clienteId, total, datos.observaciones ?? null],
    );

    const pedidoId = resultado.insertId;

    // Registramos los productos del pedido.
    for (const item of calculados) {
      await conexion.execute(
        `INSERT INTO detalle_pedido
          (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [
          pedidoId,
          item.productoId,
          item.cantidad,
          item.precioUnitario,
          item.subtotal,
        ],
      );
    }

    return {
      id: Number(pedidoId),
      clienteId,
      estado: 'Pendiente',
      total: Number(total),
      observaciones: datos.observaciones ?? null,
      productos: calculados,
    };
  });
}

async function listarPorUsuario(usuarioId) {
  const [pedidos] = await pool.execute(
    `SELECT
       pe.id_pedido AS id,
       pe.fecha,
       pe.fecha_recogida AS fechaRecogida,
       pe.estado,
       pe.total,
       pe.observaciones,
       pe.id_venta AS ventaId
     FROM pedido pe
     INNER JOIN cliente c
       ON c.id_cliente = pe.id_cliente
     WHERE c.id_usuario = ?
     ORDER BY pe.fecha DESC, pe.id_pedido DESC`,
    [usuarioId],
  );

  if (!pedidos.length) {
    return [];
  }

  const ids = pedidos.map((p) => p.id);
  const marcas = ids.map(() => '?').join(',');

  const [detalles] = await pool.execute(
    `SELECT
       dp.id_pedido AS pedidoId,
       dp.id_producto AS productoId,
       p.nombre AS producto,
       p.imagen,
       dp.cantidad,
       dp.precio_unitario AS precioUnitario,
       dp.subtotal
     FROM detalle_pedido dp
     INNER JOIN producto p
       ON p.id_producto = dp.id_producto
     WHERE dp.id_pedido IN (${marcas})
     ORDER BY dp.id_detalle_pedido`,
    ids,
  );

  const porPedido = new Map();

  for (const detalle of detalles) {
    if (!porPedido.has(detalle.pedidoId)) {
      porPedido.set(detalle.pedidoId, []);
    }

    porPedido.get(detalle.pedidoId).push({
      productoId: Number(detalle.productoId),
      producto: detalle.producto,
      imagen: detalle.imagen,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
    });
  }

  return pedidos.map((pedido) => ({
    ...pedido,
    total: Number(pedido.total),
    productos: porPedido.get(pedido.id) || [],
  }));
}

async function buscarPorId(id, usuarioId) {
  const pedidos = await listarPorUsuario(usuarioId);

  return pedidos.find((pedido) => Number(pedido.id) === Number(id)) || null;
}

async function cancelar(id, usuarioId) {
  // Consultamos los productos del pedido para bloquearlos en orden.
  const [detalles] = await pool.execute(
    `SELECT dp.id_producto
     FROM detalle_pedido dp
     INNER JOIN pedido pe
       ON pe.id_pedido = dp.id_pedido
     INNER JOIN cliente c
       ON c.id_cliente = pe.id_cliente
     WHERE pe.id_pedido = ?
       AND c.id_usuario = ?
     ORDER BY dp.id_producto`,
    [id, usuarioId],
  );

  if (!detalles.length) {
    throw errorConEstado('Pedido no encontrado', 404);
  }

  return enTransaccion(async (conexion) => {
    // Bloqueamos los productos en el mismo orden utilizado al crear.
    for (const detalle of detalles) {
      await conexion.execute(
        `SELECT id_producto
         FROM producto
         WHERE id_producto = ?
         FOR UPDATE`,
        [detalle.id_producto],
      );
    }

    const [pedidos] = await conexion.execute(
      `SELECT pe.estado
       FROM pedido pe
       INNER JOIN cliente c
         ON c.id_cliente = pe.id_cliente
       WHERE pe.id_pedido = ?
         AND c.id_usuario = ?
       FOR UPDATE`,
      [id, usuarioId],
    );

    if (!pedidos.length) {
      throw errorConEstado('Pedido no encontrado', 404);
    }

    if (pedidos[0].estado !== 'Pendiente') {
      throw errorConEstado(
        'Solo puedes cancelar pedidos que estén pendientes',
        409,
      );
    }

    await conexion.execute(
      `UPDATE pedido
       SET estado = 'Cancelado'
       WHERE id_pedido = ?`,
      [id],
    );

    return true;
  });
}

async function listarTodos() {
  const [pedidos] = await pool.execute(
    `SELECT
       pe.id_pedido AS id,
       pe.fecha,
       pe.estado,
       pe.total,
       pe.observaciones,
       pe.id_venta AS ventaId,
       c.id_cliente AS clienteId,
       u.nombre AS nombreCliente,
       u.apellido AS apellidoCliente,
       u.telefono,
       u.correo
     FROM pedido pe
     INNER JOIN cliente c ON c.id_cliente = pe.id_cliente
     INNER JOIN usuario u ON u.id_usuario = c.id_usuario
     ORDER BY pe.fecha DESC, pe.id_pedido DESC`,
  );

  if (!pedidos.length) return [];

  const ids = pedidos.map((p) => p.id);
  const marcas = ids.map(() => '?').join(',');

  const [detalles] = await pool.execute(
    `SELECT
       dp.id_pedido AS pedidoId,
       dp.id_producto AS productoId,
       p.nombre AS producto,
       dp.cantidad,
       dp.precio_unitario AS precioUnitario,
       dp.subtotal
     FROM detalle_pedido dp
     INNER JOIN producto p ON p.id_producto = dp.id_producto
     WHERE dp.id_pedido IN (${marcas})
     ORDER BY dp.id_detalle_pedido`,
    ids,
  );

  const agrupados = new Map();

  for (const detalle of detalles) {
    if (!agrupados.has(detalle.pedidoId)) {
      agrupados.set(detalle.pedidoId, []);
    }

    agrupados.get(detalle.pedidoId).push({
      productoId: Number(detalle.productoId),
      producto: detalle.producto,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
    });
  }

  return pedidos.map((pedido) => ({
    ...pedido,
    total: Number(pedido.total),
    cliente: `${pedido.nombreCliente} ${pedido.apellidoCliente || ''}`.trim(),
    productos: agrupados.get(pedido.id) || [],
  }));
}

async function actualizarEstadoGestion(id, estado, rol) {
  return enTransaccion(async (conexion) => {
    const [pedidos] = await conexion.execute(
      `SELECT estado
       FROM pedido
       WHERE id_pedido = ?
       FOR UPDATE`,
      [id],
    );

    if (!pedidos.length) {
      throw errorConEstado('Pedido no encontrado', 404);
    }

    const estadoActual = pedidos[0].estado;

    if (estado === 'Preparado' && estadoActual !== 'Pendiente') {
      throw errorConEstado('Solo se pueden preparar pedidos pendientes', 409);
    }

    if (estado === 'Cancelado') {
      if (rol !== 'administrador') {
        throw errorConEstado(
          'Solo el administrador puede cancelar pedidos desde este panel',
          403,
        );
      }

      if (!['Pendiente', 'Preparado'].includes(estadoActual)) {
        throw errorConEstado('Este pedido ya no se puede cancelar', 409);
      }
    }

    await conexion.execute(
      `UPDATE pedido
       SET estado = ?
       WHERE id_pedido = ?`,
      [estado, id],
    );

    return true;
  });
}

module.exports = {
  crear,
  listarPorUsuario,
  buscarPorId,
  cancelar,
  listarTodos,
  actualizarEstadoGestion,
};
