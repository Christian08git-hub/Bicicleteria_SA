const { z } = require("zod");
const service = require("./ordenes.service");
const schemas = require("./ordenes.schema");
const { responderError } = require("../utils/errores");

const actor = (req) => ({ rol: req.rol, empleadoId: req.empleadoId });

function datosInvalidos(res, error) {
  return res.status(400).json({
    mensaje: "Datos inválidos",
    errores: z.flattenError(error).fieldErrors
  });
}

function leerId(req, res) {
  const validacion = schemas.idSchema.safeParse(req.params.id);
  if (!validacion.success) {
    res.status(400).json({ mensaje: "Identificador inválido" });
    return null;
  }
  return validacion.data;
}

async function listar(req, res) {
  const busqueda = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 150) : "";
  const estado = typeof req.query.estado === "string" ? req.query.estado : "";
  try {
    res.json({ ordenes: await service.listar({ busqueda, estado }) });
  } catch (error) {
    responderError(res, error);
  }
}

async function catalogos(req, res) {
  try {
    res.json(await service.catalogos(actor(req)));
  } catch (error) {
    responderError(res, error);
  }
}

async function obtener(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    res.json({ orden: await service.obtener(id) });
  } catch (error) {
    responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = schemas.crearOrdenSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const orden = await service.crear(validacion.data, actor(req));
    res.status(201).json({ mensaje: "Orden creada", orden });
  } catch (error) {
    responderError(res, error);
  }
}

async function actualizar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  const validacion = schemas.editarOrdenSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const orden = await service.actualizar(id, validacion.data, actor(req));
    res.json({ mensaje: "Orden actualizada", orden });
  } catch (error) {
    responderError(res, error);
  }
}

async function tomar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    res.json({ mensaje: "Orden tomada", orden: await service.tomar(id, actor(req)) });
  } catch (error) {
    responderError(res, error);
  }
}

async function avanzar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  const validacion = schemas.avanzarSchema.safeParse(req.body ?? {});
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const orden = await service.avanzar(id, validacion.data, actor(req));
    res.json({ mensaje: `Orden en estado «${orden.estado}»`, orden });
  } catch (error) {
    responderError(res, error);
  }
}

async function cancelar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    res.json({ mensaje: "Orden cancelada", orden: await service.cancelar(id, actor(req)) });
  } catch (error) {
    responderError(res, error);
  }
}

module.exports = { listar, catalogos, obtener, crear, actualizar, tomar, avanzar, cancelar };
