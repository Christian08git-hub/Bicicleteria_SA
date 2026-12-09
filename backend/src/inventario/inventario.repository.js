const pool = require("../config/db");

const SELECT_PRODUCTO = `
  SELECT p.id_producto AS id, p.nombre, p.descripcion, p.precio, p.imagen,
         p.stock, p.stock_minimo AS stockMinimo, p.activo,
         p.id_categoria AS categoriaId, c.nombre AS categoria,
         p.id_proveedor AS proveedorId,
         (p.stock = 0) AS agotado,
         (p.stock > 0 AND p.stock <= p.stock_minimo) AS stockBajo
  FROM producto p
  INNER JOIN categoria c ON c.id_categoria = p.id_categoria
`;

function normalizar(fila) {
  return {
    ...fila,
    precio: Number(fila.precio),
    stock: Number(fila.stock),
    stockMinimo: Number(fila.stockMinimo),
    categoriaId: Number(fila.categoriaId),
    proveedorId: fila.proveedorId === null ? null : Number(fila.proveedorId),
    activo: Boolean(fila.activo),
    agotado: Boolean(fila.agotado),
    stockBajo: Boolean(fila.stockBajo)
  };
}

async function listar({ busqueda = "", categoriaId = null, alertas = false, incluirInactivos = false }) {
  const condiciones = [];
  const parametros = [];

  if (!incluirInactivos) condiciones.push("p.activo = 1");
  if (busqueda) {
    condiciones.push("(p.nombre LIKE ? OR c.nombre LIKE ?)");
    const patron = `%${busqueda.replace(/[\\%_]/g, "\\$&")}%`;
    parametros.push(patron, patron);
  }
  if (categoriaId) {
    condiciones.push("p.id_categoria = ?");
    parametros.push(categoriaId);
  }
  if (alertas) condiciones.push("p.stock <= p.stock_minimo");

  const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
  const [filas] = await pool.execute(
    `${SELECT_PRODUCTO} ${where} ORDER BY p.nombre ASC`,
    parametros
  );
  return filas.map(normalizar);
}

async function buscarPorId(id, conexion = pool) {
  const [filas] = await conexion.execute(
    `${SELECT_PRODUCTO} WHERE p.id_producto = ?`,
    [id]
  );
  return filas[0] ? normalizar(filas[0]) : null;
}

async function listarCategorias() {
  const [filas] = await pool.execute(
    `SELECT id_categoria AS id, nombre, descripcion
     FROM categoria WHERE activo = 1 ORDER BY nombre`
  );
  return filas;
}

async function existeCategoriaActiva(id, conexion = pool) {
  const [filas] = await conexion.execute(
    "SELECT id_categoria FROM categoria WHERE id_categoria = ? AND activo = 1",
    [id]
  );
  return filas.length > 0;
}

async function crear(datos) {
  const [resultado] = await pool.execute(
    `INSERT INTO producto
      (nombre, descripcion, precio, imagen, stock, stock_minimo, id_categoria, id_proveedor, activo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      datos.nombre, datos.descripcion ?? null, datos.precio,
      datos.imagen ?? null, datos.stock, datos.stockMinimo,
      datos.categoriaId, datos.proveedorId ?? null
    ]
  );
  return buscarPorId(resultado.insertId);
}

async function actualizar(id, datos) {
  const campos = {
    nombre: "nombre",
    descripcion: "descripcion",
    precio: "precio",
    imagen: "imagen",
    stock: "stock",
    stockMinimo: "stock_minimo",
    categoriaId: "id_categoria",
    proveedorId: "id_proveedor"
  };

  const entradas = Object.entries(datos).filter(([campo]) => campos[campo]);
  if (!entradas.length) return buscarPorId(id);

  const asignaciones = entradas.map(([campo]) => `${campos[campo]} = ?`).join(", ");
  const valores = entradas.map(([campo, valor]) => valor ?? null);
  valores.push(id);

  const [resultado] = await pool.execute(
    `UPDATE producto SET ${asignaciones} WHERE id_producto = ? AND activo = 1`,
    valores
  );
  if (!resultado.affectedRows) return null;
  return buscarPorId(id);
}

async function inhabilitar(id) {
  const [resultado] = await pool.execute(
    "UPDATE producto SET activo = 0 WHERE id_producto = ? AND activo = 1",
    [id]
  );
  return resultado.affectedRows > 0;
}

// El bloqueo evita que dos ajustes simultáneos sobrescriban el stock.
async function ajustarStock(id, calcular) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [filas] = await conexion.execute(
      "SELECT stock FROM producto WHERE id_producto = ? AND activo = 1 FOR UPDATE",
      [id]
    );
    if (!filas.length) {
      await conexion.rollback();
      return null;
    }

    const actual = Number(filas[0].stock);
    const nuevo = calcular(actual);
    if (!Number.isInteger(nuevo) || nuevo < 0) {
      const error = new Error("El ajuste dejaría el inventario en negativo");
      error.status = 409;
      throw error;
    }

    await conexion.execute(
      "UPDATE producto SET stock = ? WHERE id_producto = ?",
      [nuevo, id]
    );
    await conexion.commit();
    return buscarPorId(id);
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = {
  listar, buscarPorId, listarCategorias, existeCategoriaActiva,
  crear, actualizar, inhabilitar, ajustarStock
};
