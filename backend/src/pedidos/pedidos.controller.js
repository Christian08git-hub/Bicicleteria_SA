const { z } = require('zod');
const schema = require('./pedidos.schema');
const service = require('./pedidos.service');
const { responderError } = require('../utils/errores');

function responderValidacion(res, error) {
  return res.status(400).json({
    mensaje: 'Datos inválidos',
    errores: z.flattenError(error).fieldErrors,
  });
}

async function crear(req, res) {
  const validacion = schema.crearPedidoSchema.safeParse(req.body);

  if (!validacion.success) {
    return responderValidacion(res, validacion.error);
  }

  try {
    const pedido = await service.crear(req.usuarioId, validacion.data);

    return res.status(201).json({
      mensaje: 'Pedido registrado. Paga al recogerlo en la tienda.',
      pedido,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function listar(req, res) {
  try {
    const pedidos = await service.listar(req.usuarioId);
    return res.status(200).json({ pedidos });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  const validacion = schema.idSchema.safeParse(req.params.id);

  if (!validacion.success) {
    return res.status(400).json({ mensaje: 'Identificador inválido' });
  }

  try {
    const pedido = await service.obtener(validacion.data, req.usuarioId);
    return res.status(200).json({ pedido });
  } catch (error) {
    return responderError(res, error);
  }
}

async function cancelar(req, res) {
  const validacion = schema.idSchema.safeParse(req.params.id);

  if (!validacion.success) {
    return res.status(400).json({ mensaje: 'Identificador inválido' });
  }

  try {
    const pedido = await service.cancelar(validacion.data, req.usuarioId);
    return res.status(200).json({
      mensaje: 'Pedido cancelado correctamente',
      pedido,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function listarGestion(req, res) {
  try {
    const pedidos = await service.listarGestion();

    return res.status(200).json({ pedidos });
  } catch (error) {
    return responderError(res, error);
  }
}

async function actualizarEstadoGestion(req, res) {
  const validacionId = schema.idSchema.safeParse(req.params.id);
  const validacionEstado = schema.estadoGestionSchema.safeParse(req.body);

  if (!validacionId.success) {
    return res.status(400).json({
      mensaje: 'Identificador inválido',
    });
  }

  if (!validacionEstado.success) {
    return responderValidacion(res, validacionEstado.error);
  }

  try {
    await service.actualizarEstadoGestion(
      validacionId.data,
      validacionEstado.data.estado,
      req.rol,
    );

    return res.status(200).json({
      mensaje: 'Estado del pedido actualizado',
    });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = {
  crear,
  listar,
  obtener,
  cancelar,
  listarGestion,
  actualizarEstadoGestion,
};
