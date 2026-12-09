const pool = require('../config/db');

const SELECT_PROVEEDOR = `
  SELECT
    p.id_proveedor AS id,
    p.nombre,
    p.telefono,
    p.correo,
    p.direccion,
    p.activo,
    (
      SELECT COUNT(*)
      FROM producto pr
      WHERE pr.id_proveedor = p.id_proveedor
    ) AS productosAsociados,
    (
      SELECT COUNT(*)
      FROM suministro s
      WHERE s.id_proveedor = p.id_proveedor
    ) AS totalSuministros
  FROM proveedor p
`;

function normalizar(fila) {
  return {
    ...fila,
    activo: Boolean(fila.activo),
    productosAsociados: Number(fila.productosAsociados),
    totalSuministros: Number(fila.totalSuministros),
  };
}

async function listar(busqueda = '') {
  let sql = SELECT_PROVEEDOR;
  const parametros = [];

  if (busqueda) {
    sql += `
      WHERE p.nombre LIKE ?
         OR p.correo LIKE ?
         OR p.telefono LIKE ?
         OR p.direccion LIKE ?
    `;

    const patron = `%${busqueda.replace(/[\\%_]/g, '\\$&')}%`;
    parametros.push(patron, patron, patron, patron);
  }

  sql += ' ORDER BY p.nombre ASC';

  const [filas] = await pool.execute(sql, parametros);
  return filas.map(normalizar);
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(
    `${SELECT_PROVEEDOR} WHERE p.id_proveedor = ?`,
    [id],
  );

  return filas[0] ? normalizar(filas[0]) : null;
}

async function listarActivos() {
  const [filas] = await pool.execute(
    `${SELECT_PROVEEDOR}
     WHERE p.activo = 1
     ORDER BY p.nombre ASC`,
  );

  return filas.map(normalizar);
}

async function crear(datos) {
  const [resultado] = await pool.execute(
    `INSERT INTO proveedor
      (nombre, telefono, correo, direccion, activo)
     VALUES (?, ?, ?, ?, 1)`,
    [
      datos.nombre,
      datos.telefono || null,
      datos.correo || null,
      datos.direccion || null,
    ],
  );

  return buscarPorId(resultado.insertId);
}

async function actualizar(id, datos) {
  const campos = {
    nombre: 'nombre',
    telefono: 'telefono',
    correo: 'correo',
    direccion: 'direccion',
  };

  const entradas = Object.entries(datos).filter(([campo]) => campos[campo]);

  if (!entradas.length) {
    return buscarPorId(id);
  }

  const asignaciones = entradas
    .map(([campo]) => `${campos[campo]} = ?`)
    .join(', ');

  const valores = entradas.map(([campo, valor]) => {
    if (valor === '') return null;
    return valor ?? null;
  });

  valores.push(id);

  const [resultado] = await pool.execute(
    `UPDATE proveedor
     SET ${asignaciones}
     WHERE id_proveedor = ?`,
    valores,
  );

  if (!resultado.affectedRows) {
    return buscarPorId(id);
  }

  return buscarPorId(id);
}

async function cambiarEstado(id, activo) {
  await pool.execute(
    `UPDATE proveedor
     SET activo = ?
     WHERE id_proveedor = ?`,
    [activo ? 1 : 0, id],
  );

  return buscarPorId(id);
}

module.exports = {
  listar,
  buscarPorId,
  listarActivos,
  crear,
  actualizar,
  cambiarEstado,
};
