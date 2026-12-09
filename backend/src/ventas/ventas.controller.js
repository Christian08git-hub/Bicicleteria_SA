const { z } = require("zod");
const schema = require("./ventas.schema");
const service = require("./ventas.service");
const { errorConEstado, responderError } = require("../utils/errores");

const actor = req => ({ rol: req.rol, empleadoId: req.empleadoId });

function datosInvalidos(res, error) {
  return res.status(400).json({
    mensaje: "Datos inválidos",
    errores: z.flattenError(error).fieldErrors
  });
}

async function crear(req, res) {
  const validacion = schema.crearVentaSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const venta = await service.crear(validacion.data, actor(req));
    return res.status(201).json({ mensaje: "Venta registrada", venta });
  } catch (error) {
    return responderError(res, error);
  }
}

async function listar(req, res) {
  try {
    return res.json({ ventas: await service.listar(actor(req)) });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  const validacion = schema.idSchema.safeParse(req.params.id);
  if (!validacion.success) return res.status(400).json({ mensaje: "Identificador inválido" });
  try {
    const venta = await service.obtener(validacion.data, actor(req));
    if (!venta) throw errorConEstado("Venta no encontrada", 404);
    return res.json({ venta });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = { crear, listar, obtener };
