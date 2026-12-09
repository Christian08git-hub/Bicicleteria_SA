const pool = require('../config/db');

async function listar() {
  const [suministros] = await pool.execute(`
    SELECT
      s.id_suministro AS id,
      s.fecha,
      s.observaciones,
      s.id_proveedor AS proveedorId,
      p.nombre AS proveedor,
      COUNT(d.id_det_sumin) AS totalProductos,
      COALESCE(SUM(d.cantidad), 0) AS totalUnidades,
      COALESCE(SUM(d.cantidad * d.costo_unitario), 0) AS costoTotal
    FROM suministro s
    INNER JOIN proveedor p
      ON p.id_proveedor = s.id_proveedor
    LEFT JOIN detalle_suministro d
      ON d.id_suministro = s.id_suministro
    GROUP BY
      s.id_suministro,
      s.fecha,
      s.observaciones,
      s.id_proveedor,
      p.nombre
    ORDER BY s.fecha DESC, s.id_suministro DESC
  `);

  return suministros.map((fila) => ({
    ...fila,
    id: Number(fila.id),
    proveedorId: Number(fila.proveedorId),
    totalProductos: Number(fila.totalProductos),
    totalUnidades: Number(fila.totalUnidades),
    costoTotal: Number(fila.costoTotal),
  }));
}

async function buscarPorId(id) {
  const [cabeceras] = await pool.execute(
    `
    SELECT
      s.id_suministro AS id,
      s.fecha,
      s.observaciones,
      s.id_proveedor AS proveedorId,
      p.nombre AS proveedor
    FROM suministro s
    INNER JOIN proveedor p
      ON p.id_proveedor = s.id_proveedor
    WHERE s.id_suministro = ?
  `,
    [id],
  );

  if (!cabeceras.length) return null;

  const [productos] = await pool.execute(
    `
    SELECT
      d.id_det_sumin AS id,
      d.id_producto AS productoId,
      pr.nombre AS producto,
      d.cantidad,
      d.costo_unitario AS costoUnitario,
      (d.cantidad * d.costo_unitario) AS subtotal
    FROM detalle_suministro d
    INNER JOIN producto pr
      ON pr.id_producto = d.id_producto
    WHERE d.id_suministro = ?
    ORDER BY d.id_det_sumin
  `,
    [id],
  );

  return {
    ...cabeceras[0],
    id: Number(cabeceras[0].id),
    proveedorId: Number(cabeceras[0].proveedorId),
    productos: productos.map((fila) => ({
      ...fila,
      id: Number(fila.id),
      productoId: Number(fila.productoId),
      cantidad: Number(fila.cantidad),
      costoUnitario: Number(fila.costoUnitario),
      subtotal: Number(fila.subtotal),
    })),
  };
}

async function crear(datos) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // Comprobar que el proveedor exista y esté activo.
    const [proveedores] = await conexion.execute(
      `SELECT id_proveedor
       FROM proveedor
       WHERE id_proveedor = ? AND activo = 1
       FOR UPDATE`,
      [datos.proveedorId],
    );

    if (!proveedores.length) {
      const error = new Error('El proveedor no existe o está inhabilitado.');
      error.status = 400;
      throw error;
    }

    // Comprobar que todos los productos existan y estén activos.
    for (const item of datos.productos) {
      const [productos] = await conexion.execute(
        `SELECT id_producto
         FROM producto
         WHERE id_producto = ? AND activo = 1
         FOR UPDATE`,
        [item.productoId],
      );

      if (!productos.length) {
        const error = new Error(
          `El producto con ID ${item.productoId} no existe o está inhabilitado.`,
        );
        error.status = 400;
        throw error;
      }
    }

    // Crear la cabecera. El empleado queda NULL porque el registro
    // se realiza desde el panel administrativo.
    const [resultado] = await conexion.execute(
      `INSERT INTO suministro
        (id_proveedor, id_empleado, observaciones)
       VALUES (?, NULL, ?)`,
      [datos.proveedorId, datos.observaciones || null],
    );

    const suministroId = resultado.insertId;

    // Registrar cada producto y aumentar su existencia.
    for (const item of datos.productos) {
      await conexion.execute(
        `INSERT INTO detalle_suministro
          (id_suministro, id_producto, cantidad, costo_unitario)
         VALUES (?, ?, ?, ?)`,
        [suministroId, item.productoId, item.cantidad, item.costoUnitario],
      );

      await conexion.execute(
        `UPDATE producto
         SET stock = stock + ?, id_proveedor = ?
         WHERE id_producto = ? AND activo = 1`,
        [item.cantidad, datos.proveedorId, item.productoId],
      );
    }

    await conexion.commit();

    return buscarPorId(suministroId);
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = {
  listar,
  buscarPorId,
  crear,
};
