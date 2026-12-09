const { z } = require('zod');
const service = require('./suministros.service');
const schemas = require('./suministros.schema');
const { responderError } = require('../utils/errores');

async function listar(req, res) {
  try {
    const suministros = await service.listar();
    return res.status(200).json({ suministros });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  const validacion = schemas.idSchema.safeParse(req.params.id);

  if (!validacion.success) {
    return res.status(400).json({
      mensaje: 'Identificador de suministro inválido.',
    });
  }

  try {
    const suministro = await service.obtener(validacion.data);
    return res.status(200).json({ suministro });
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = schemas.crearSuministroSchema.safeParse(req.body);

  if (!validacion.success) {
    return res.status(400).json({
      mensaje: 'Datos del suministro inválidos.',
      errores: z.flattenError(validacion.error).fieldErrors,
    });
  }

  try {
    const suministro = await service.crear(validacion.data);

    return res.status(201).json({
      mensaje: 'Suministro registrado y existencias actualizadas.',
      suministro,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = {
  listar,
  obtener,
  crear,
};
