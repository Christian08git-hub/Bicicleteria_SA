const { z } = require("zod");
const repository = require("./inventario.repository");
const { errorConEstado, responderError } = require("../utils/errores");

const idSchema = z.coerce.number().int().positive();

// Se envía el stock contado (stock) o una variación (ajuste), nunca ambos.
const stockSchema = z.union([
  z.object({ stock: z.number().int("Debe ser un número entero").min(0, "El stock no puede ser negativo").max(1000000) }).strict(),
  z.object({ ajuste: z.number().int("Debe ser un número entero").refine((n) => n !== 0, "El ajuste no puede ser 0").refine((n) => Math.abs(n) <= 1000000, "Ajuste demasiado grande") }).strict()
]);

function leerId(req, res) {
  const validacion = idSchema.safeParse(req.params.id);
  if (!validacion.success) {
    res.status(400).json({ mensaje: "Identificador inválido" });
    return null;
  }
  return validacion.data;
}

async function listar(req, res) {
  const busqueda = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 150) : "";
  const categoria = idSchema.safeParse(req.query.categoriaId);
  try {
    const productos = await repository.listar({
      busqueda,
      categoriaId: categoria.success ? categoria.data : null,
      soloAlertas: req.query.alertas === "1"
    });
    res.json({ productos });
  } catch (error) {
    responderError(res, error);
  }
}

async function listarCategorias(req, res) {
  try {
    res.json({ categorias: await repository.listarCategorias() });
  } catch (error) {
    responderError(res, error);
  }
}

async function obtener(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    const producto = await repository.buscarPorId(id);
    if (!producto || !producto.activo) throw errorConEstado("Producto no encontrado", 404);
    res.json({ producto });
  } catch (error) {
    responderError(res, error);
  }
}

async function ajustarStock(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  const validacion = stockSchema.safeParse(req.body);
  if (!validacion.success) {
    return res.status(400).json({
      mensaje: "Datos inválidos",
      errores: z.flattenError(validacion.error).fieldErrors
    });
  }
  const datos = validacion.data;

  try {
    const aplicado = await repository.ajustarStock(id, (actual) => {
      const nuevo = "stock" in datos ? datos.stock : actual + datos.ajuste;
      if (nuevo < 0) {
        throw errorConEstado(`No hay suficientes unidades: el stock actual es ${actual}`, 409);
      }
      return nuevo;
    });
    if (!aplicado) throw errorConEstado("Producto no encontrado", 404);
    res.json({ mensaje: "Stock actualizado", producto: await repository.buscarPorId(id) });
  } catch (error) {
    responderError(res, error);
  }
}

module.exports = { listar, listarCategorias, obtener, ajustarStock };
