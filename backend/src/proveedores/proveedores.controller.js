const { z } = require('zod');
const service = require('./proveedores.service');
const schemas = require('./proveedores.schema');
const { responderError } = require('../utils/errores');

function datosInvalidos(res, error) {
  return res.status(400).json({
    mensaje: 'Datos inválidos',
    errores: z.flattenError(error).fieldErrors,
  });
}

function leerId(req, res) {
  const validacion = schemas.idSchema.safeParse(req.params.id);

  if (!validacion.success) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return null;
  }

  return validacion.data;
}

async function listar(req, res) {
  const busqueda =
    typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 150) : '';

  try {
    const proveedores = await service.listar(busqueda);
    return res.status(200).json({ proveedores });
  } catch (error) {
    return responderError(res, error);
  }
}

async function listarActivos(req, res) {
  try {
    const proveedores = await service.listarActivos();
    return res.status(200).json({ proveedores });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  const id = leerId(req, res);
  if (id === null) return;

  try {
    const proveedor = await service.obtener(id);
    return res.status(200).json({ proveedor });
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = schemas.datosProveedorSchema.safeParse(req.body);

  if (!validacion.success) {
    return datosInvalidos(res, validacion.error);
  }

  try {
    const proveedor = await service.crear(validacion.data);

    return res.status(201).json({
      mensaje: 'Proveedor registrado correctamente',
      proveedor,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function actualizar(req, res) {
  const id = leerId(req, res);
  if (id === null) return;

  const validacion = schemas.actualizarProveedorSchema.safeParse(req.body);

  if (!validacion.success) {
    return datosInvalidos(res, validacion.error);
  }

  try {
    const proveedor = await service.actualizar(id, validacion.data);

    return res.status(200).json({
      mensaje: 'Proveedor actualizado correctamente',
      proveedor,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function cambiarEstado(req, res) {
  const id = leerId(req, res);
  if (id === null) return;

  const validacion = schemas.estadoSchema.safeParse(req.body);

  if (!validacion.success) {
    return datosInvalidos(res, validacion.error);
  }

  try {
    const proveedor = await service.cambiarEstado(id, validacion.data.activo);

    return res.status(200).json({
      mensaje: validacion.data.activo
        ? 'Proveedor habilitado'
        : 'Proveedor inhabilitado',
      proveedor,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = {
  listar,
  listarActivos,
  obtener,
  crear,
  actualizar,
  cambiarEstado,
};
