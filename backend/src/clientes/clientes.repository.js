const pool = require('../config/db');

const SELECT_CLIENTE = `
  SELECT
    c.id_cliente AS id,
    u.id_usuario AS usuarioId,
    u.nombre,
    u.apellido,
    CONCAT_WS(" ", u.nombre, u.apellido) AS nombreCompleto,
    u.correo,
    u.telefono,
    c.direccion,
    u.activo,
    COUNT(o.id_orden_servicio) AS totalOrdenes,
    COALESCE(
      SUM(
        CASE
          WHEN o.estado = "Entregada"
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
    AND r.nombre = "cliente"
  LEFT JOIN orden_servicio o
    ON o.id_cliente = c.id_cliente
`;

function normalizar(fila) {
  return {
    ...fila,
    activo: Boolean(fila.activo),
    totalOrdenes: Number(fila.totalOrdenes),
    totalTaller: Number(fila.totalTaller),
  };
}

async function listar(busqueda = '') {
  let sql = SELECT_CLIENTE;
  const parametros = [];

  if (busqueda) {
    sql += `
      WHERE (
        CONCAT_WS(" ", u.nombre, u.apellido) LIKE ?
        OR u.correo LIKE ?
        OR u.telefono LIKE ?
        OR c.direccion LIKE ?
      )
    `;

    const patron = `%${busqueda.replace(/[\\%_]/g, '\\$&')}%`;
    parametros.push(patron, patron, patron, patron);
  }

  sql += `
    GROUP BY
      c.id_cliente,
      u.id_usuario,
      u.nombre,
      u.apellido,
      u.correo,
      u.telefono,
      c.direccion,
      u.activo
    ORDER BY u.nombre, u.apellido
  `;

  const [filas] = await pool.execute(sql, parametros);
  return filas.map(normalizar);
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(
    `${SELECT_CLIENTE}
     WHERE c.id_cliente = ?
     GROUP BY
       c.id_cliente,
       u.id_usuario,
       u.nombre,
       u.apellido,
       u.correo,
       u.telefono,
       c.direccion,
       u.activo`,
    [id],
  );

  return filas[0] ? normalizar(filas[0]) : null;
}

async function actualizar(id, datos) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    const [clientes] = await conexion.execute(
      `SELECT c.id_cliente, c.id_usuario
       FROM cliente c
       INNER JOIN usuario u ON u.id_usuario = c.id_usuario
       INNER JOIN rol r ON r.id_rol = u.id_rol
       WHERE c.id_cliente = ?
         AND r.nombre = "cliente"
       FOR UPDATE`,
      [id],
    );

    if (!clientes.length) {
      const error = new Error('Cliente no encontrado');
      error.status = 404;
      throw error;
    }

    const usuarioId = clientes[0].id_usuario;

    await conexion.execute(
      `UPDATE usuario
       SET nombre = ?,
           apellido = ?,
           correo = ?,
           telefono = ?
       WHERE id_usuario = ?`,
      [
        datos.nombre,
        datos.apellido ?? null,
        datos.correo,
        datos.telefono ?? null,
        usuarioId,
      ],
    );

    await conexion.execute(
      `UPDATE cliente
       SET direccion = ?
       WHERE id_cliente = ?`,
      [datos.direccion ?? null, id],
    );

    await conexion.commit();
    return buscarPorId(id);
  } catch (error) {
    await conexion.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      const duplicado = new Error('El correo ya está registrado');
      duplicado.status = 409;
      throw duplicado;
    }

    throw error;
  } finally {
    conexion.release();
  }
}

async function cambiarEstado(id, activo) {
  const [resultado] = await pool.execute(
    `UPDATE usuario u
     INNER JOIN cliente c ON c.id_usuario = u.id_usuario
     INNER JOIN rol r ON r.id_rol = u.id_rol
     SET u.activo = ?
     WHERE c.id_cliente = ?
       AND r.nombre = "cliente"`,
    [activo ? 1 : 0, id],
  );

  if (!resultado.affectedRows) {
    const cliente = await buscarPorId(id);

    if (!cliente) return null;

    // El registro existe y ya tenía el estado solicitado.
  }

  return buscarPorId(id);
}

module.exports = {
  listar,
  buscarPorId,
  actualizar,
  cambiarEstado,
};
