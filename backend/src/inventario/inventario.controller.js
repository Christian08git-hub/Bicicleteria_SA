const { z } = require('zod');
const repository = require('./inventario.repository');
const schema = require('./inventario.schema');
const { errorConEstado, responderError } = require('../utils/errores');

function validarId(req, res) {
  const validacion = schema.idSchema.safeParse(req.params.id);
  if (!validacion.success) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return null;
  }
  return validacion.data;
}

function responderValidacion(res, error) {
  return res.status(400).json({
    mensaje: 'Datos inválidos',
    errores: z.flattenError(error).fieldErrors,
  });
}

async function listar(req, res) {
  try {
    const busqueda =
      typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const categoriaId = req.query.categoriaId
      ? Number(req.query.categoriaId)
      : null;
    if (
      categoriaId !== null &&
      (!Number.isInteger(categoriaId) || categoriaId < 1)
    ) {
      return res.status(400).json({ mensaje: 'Categoría inválida' });
    }

    const productos = await repository.listar({
      busqueda,
      categoriaId,
      alertas: req.query.alertas === '1',
      incluirInactivos:
        req.rol === 'administrador' && req.query.inactivos === '1',
    });
    return res.json({ productos });
  } catch (error) {
    return responderError(res, error);
  }
}

async function categorias(req, res) {
  try {
    return res.json({ categorias: await repository.listarCategorias() });
  } catch (error) {
    return responderError(res, error);
  }
}

async function obtener(req, res) {
  const id = validarId(req, res);
  if (id === null) return;
  try {
    const producto = await repository.buscarPorId(id);
    if (!producto || (!producto.activo && req.rol !== 'administrador')) {
      throw errorConEstado('Producto no encontrado', 404);
    }
    return res.json({ producto });
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = schema.productoSchema.safeParse(req.body);
  if (!validacion.success) return responderValidacion(res, validacion.error);
  try {
    if (
      !(await repository.existeCategoriaActiva(validacion.data.categoriaId))
    ) {
      throw errorConEstado('La categoría no existe o está inhabilitada', 400);
    }
    const producto = await repository.crear(validacion.data);
    return res.status(201).json({ mensaje: 'Producto registrado', producto });
  } catch (error) {
    return responderError(res, error);
  }
}

async function actualizar(req, res) {
  const id = validarId(req, res);
  if (id === null) return;
  const validacion = schema.actualizarProductoSchema.safeParse(req.body);
  if (!validacion.success) return responderValidacion(res, validacion.error);
  try {
    if (
      validacion.data.categoriaId &&
      !(await repository.existeCategoriaActiva(validacion.data.categoriaId))
    ) {
      throw errorConEstado('La categoría no existe o está inhabilitada', 400);
    }
    const producto = await repository.actualizar(id, validacion.data);
    if (!producto) throw errorConEstado('Producto no encontrado', 404);
    return res.json({ mensaje: 'Producto actualizado', producto });
  } catch (error) {
    return responderError(res, error);
  }
}

async function inhabilitar(req, res) {
  const id = validarId(req, res);
  if (id === null) return;
  try {
    if (!(await repository.inhabilitar(id))) {
      throw errorConEstado('Producto no encontrado o ya inhabilitado', 404);
    }
    return res.json({ mensaje: 'Producto inhabilitado' });
  } catch (error) {
    return responderError(res, error);
  }
}

async function ajustarStock(req, res) {
  const id = validarId(req, res);
  if (id === null) return;
  const validacion = schema.stockSchema.safeParse(req.body);
  if (!validacion.success) return responderValidacion(res, validacion.error);
  try {
    const datos = validacion.data;
    const producto = await repository.ajustarStock(id, (actual) =>
      Object.hasOwn(datos, 'stock') ? datos.stock : actual + datos.ajuste,
    );
    if (!producto) throw errorConEstado('Producto no encontrado', 404);
    return res.json({
      mensaje: 'Stock actualizado',
      producto,
      estado: producto.agotado
        ? 'No disponible'
        : producto.stockBajo
          ? 'Stock bajo'
          : 'Disponible',
    });
  } catch (error) {
    return responderError(res, error);
  }
}

async function guardarImagen(req, res) {
  if (!req.file) {
    return res.status(400).json({
      mensaje: 'Debes seleccionar una imagen.',
    });
  }

  return res.status(201).json({
    mensaje: 'Imagen subida correctamente',
    imagen: `/uploads/${req.file.filename}`,
  });
}

module.exports = {
  listar,
  categorias,
  obtener,
  crear,
  actualizar,
  inhabilitar,
  ajustarStock,
  guardarImagen,
};
