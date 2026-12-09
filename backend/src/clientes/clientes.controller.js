const { z } = require('zod');
const service = require('./clientes.service');
const {
  idSchema,
  actualizarClienteSchema,
  estadoSchema,
} = require('./clientes.schema');

const { responderError } = require('../utils/errores');

async function listar(req, res) {
  const busqueda =
    typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 150) : '';

  try {
    const clientes = await service.listar(busqueda);
    return res.status(200).json({ clientes });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  try {
    const validacion = idSchema.safeParse(req.params.id);

    if (!validacion.success) {
      return res.status(400).json({
        mensaje: 'Identificador de cliente inválido.',
      });
    }

    const cliente = await service.obtener(validacion.data);

    return res.status(200).json({ cliente });
  } catch (error) {
    return responderError(res, error);
  }
}

async function actualizar(req, res) {
  try {
    const validacionId = idSchema.safeParse(req.params.id);
    const validacionDatos = actualizarClienteSchema.safeParse(req.body);

    if (!validacionId.success || !validacionDatos.success) {
      return res.status(400).json({
        mensaje: 'Datos del cliente inválidos.',
        errores: {
          id: validacionId.success
            ? undefined
            : z.flattenError(validacionId.error).formErrors,
          campos: validacionDatos.success
            ? undefined
            : z.flattenError(validacionDatos.error).fieldErrors,
        },
      });
    }

    const cliente = await service.actualizar(
      validacionId.data,
      validacionDatos.data,
    );

    return res.status(200).json({
      mensaje: 'Cliente actualizado correctamente.',
      cliente,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function cambiarEstado(req, res) {
  try {
    const validacionId = idSchema.safeParse(req.params.id);
    const validacionEstado = estadoSchema.safeParse(req.body);

    if (!validacionId.success || !validacionEstado.success) {
      return res.status(400).json({
        mensaje: 'Datos para cambiar el estado inválidos.',
      });
    }

    const cliente = await service.cambiarEstado(
      validacionId.data,
      validacionEstado.data.activo,
    );

    return res.status(200).json({
      mensaje: 'Estado del cliente actualizado correctamente.',
      cliente,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = {
  listar,
  obtener,
  actualizar,
  cambiarEstado,
};
