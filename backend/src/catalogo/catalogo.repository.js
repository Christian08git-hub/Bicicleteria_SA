
const pool = require("../config/db");

async function listar() {
  const [filas] = await pool.execute(`
    SELECT
      p.id_producto AS id,
      p.nombre,
      p.descripcion,
      p.precio,
      p.imagen,
      p.stock,
      p.stock_minimo AS stockMinimo,
      c.nombre AS categoria,
      GREATEST(
        p.stock - COALESCE(reservas.cantidadReservada, 0),
        0
      ) AS disponible
    FROM producto p
    INNER JOIN categoria c
      ON c.id_categoria = p.id_categoria
    LEFT JOIN (
      SELECT
        dp.id_producto,
        SUM(dp.cantidad) AS cantidadReservada
      FROM detalle_pedido dp
      INNER JOIN pedido pe
        ON pe.id_pedido = dp.id_pedido
      WHERE pe.estado IN ('Pendiente', 'Preparado')
      GROUP BY dp.id_producto
    ) reservas
      ON reservas.id_producto = p.id_producto
    WHERE p.activo = 1
      AND c.activo = 1
    ORDER BY p.nombre ASC
  `);

  return filas.map((producto) => ({
    ...producto,
    precio: Number(producto.precio),
    stock: Number(producto.stock),
    stockMinimo: Number(producto.stockMinimo),
    disponible: Number(producto.disponible)
  }));
}

module.exports = { listar };
