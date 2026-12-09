const pool = require('../config/db');

async function listar(busqueda = '') {
  let sql = `
    SELECT
      c.id_cliente AS id,
      u.nombre,
      u.apellido,
      CONCAT_WS(' ', u.nombre, u.apellido) AS nombreCompleto,
      u.correo,
      u.telefono,
      c.direccion,
      COUNT(o.id_orden_servicio) AS totalOrdenes,
      COALESCE(
        SUM(
          CASE
            WHEN o.estado = 'Entregada'
            THEN COALESCE(o.costo_estimado, 0)
            ELSE 0
          END
        ),
        0
      ) AS totalTaller
    FROM cliente c
    INNER JOIN usuario u
      ON u.id_usuario = c.id_usuario
    INNER JOIN rol r
      ON r.id_rol = u.id_rol
    LEFT JOIN orden_servicio o
      ON o.id_cliente = c.id_cliente
    WHERE u.activo = 1
      AND r.nombre = 'cliente'
  `;

  const parametros = [];

  if (busqueda) {
    const patron = `%${busqueda.replace(/[\\%_]/g, '\\$&')}%`;

    sql += `
      AND (
        CONCAT_WS(' ', u.nombre, u.apellido) LIKE ?
        OR u.correo LIKE ?
        OR u.telefono LIKE ?
        OR c.direccion LIKE ?
      )
    `;

    parametros.push(patron, patron, patron, patron);
  }

  sql += `
    GROUP BY
      c.id_cliente,
      u.nombre,
      u.apellido,
      u.correo,
      u.telefono,
      c.direccion
    ORDER BY u.nombre, u.apellido
  `;

  const [filas] = await pool.execute(sql, parametros);

  return filas.map((fila) => ({
    ...fila,
    totalOrdenes: Number(fila.totalOrdenes),
    totalTaller: Number(fila.totalTaller),
  }));
}

module.exports = {
  listar,
};
