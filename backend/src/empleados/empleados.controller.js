const { z } = require("zod");
const service = require("./empleados.service");
const schemas = require("./empleados.schema");
const { responderError } = require("../utils/errores");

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
  try {
    res.json({ empleados: await service.listar(busqueda) });
  } catch (error) {
    responderError(res, error);
  }
}

async function listarCargos(req, res) {
  try {
    res.json({ cargos: await service.listarCargos() });
  } catch (error) {
    responderError(res, error);
  }
}

async function obtener(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    res.json({ empleado: await service.obtener(id) });
  } catch (error) {
    responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = schemas.crearEmpleadoSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const empleado = await service.crear(validacion.data);
    res.status(201).json({ mensaje: "Empleado registrado", empleado });
  } catch (error) {
    responderError(res, error);
  }
}

async function actualizar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  const validacion = schemas.editarEmpleadoSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const empleado = await service.actualizar(id, validacion.data);
    res.json({ mensaje: "Empleado actualizado", empleado });
  } catch (error) {
    responderError(res, error);
  }
}

async function cambiarEstado(req, res) {
  const id = leerId(req, res);
  if (id === null) return;
  const validacion = schemas.estadoSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);
  try {
    const empleado = await service.cambiarEstado(id, validacion.data.activo);
    const mensaje = validacion.data.activo ? "Empleado habilitado" : "Empleado inhabilitado";
    res.json({ mensaje, empleado });
  } catch (error) {
    responderError(res, error);
  }
}

module.exports = { listar, listarCargos, obtener, crear, actualizar, cambiarEstado };
