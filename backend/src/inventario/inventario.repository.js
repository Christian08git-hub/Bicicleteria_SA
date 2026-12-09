const pool = require("../config/db");

const SELECT_PRODUCTO = `
  SELECT p.id_producto AS id, p.nombre, p.descripcion, p.precio, p.stock,
         p.stock_minimo AS stockMinimo, p.activo,
         c.id_categoria AS categoriaId, c.nombre AS categoria,
         (p.stock = 0) AS agotado,
         (p.stock < p.stock_minimo) AS stockBajo
  FROM producto p
  JOIN categoria c ON c.id_categoria = p.id_categoria`;

function normalizar(fila) {
  return {
    ...fila,
    precio: Number(fila.precio),
    activo: Boolean(fila.activo),
    agotado: Boolean(fila.agotado),
    stockBajo: Boolean(fila.stockBajo)
  };
}

async function listar({ busqueda, categoriaId, soloAlertas }) {
  const condiciones = ["p.activo = 1"];
  const parametros = [];

  if (busqueda) {
    const patron = `%${busqueda.replace(/[\\%_]/g, "\\$&")}%`;
    condiciones.push("(p.nombre LIKE ? OR c.nombre LIKE ?)");
    parametros.push(patron, patron);
  }
  if (categoriaId) {
    condiciones.push("p.id_categoria = ?");
    parametros.push(categoriaId);
  }
  if (soloAlertas) {
    condiciones.push("p.stock < p.stock_minimo");
  }

  const [filas] = await pool.execute(
    `${SELECT_PRODUCTO} WHERE ${condiciones.join(" AND ")} ORDER BY p.nombre`,
    parametros
  );
  return filas.map(normalizar);
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(`${SELECT_PRODUCTO} WHERE p.id_producto = ?`, [id]);
  return filas[0] ? normalizar(filas[0]) : null;
}

async function listarCategorias() {
  const [filas] = await pool.execute(
    "SELECT id_categoria AS id, nombre FROM categoria WHERE activo = 1 ORDER BY nombre"
  );
  return filas;
}

// Lee el stock con bloqueo para que dos ajustes simultáneos no se pisen.
async function ajustarStock(id, calcularNuevoStock) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [filas] = await conexion.execute(
      "SELECT stock FROM producto WHERE id_producto = ? AND activo = 1 FOR UPDATE",
      [id]
    );
    if (!filas.length) {
      await conexion.rollback();
      return false;
    }
    const nuevoStock = calcularNuevoStock(filas[0].stock);
    await conexion.execute("UPDATE producto SET stock = ? WHERE id_producto = ?", [nuevoStock, id]);
    await conexion.commit();
    return true;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = { listar, buscarPorId, listarCategorias, ajustarStock };
