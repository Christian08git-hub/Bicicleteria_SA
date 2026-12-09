const repository = require('./proveedores.repository');
const { errorConEstado } = require('../utils/errores');

async function listar(busqueda) {
  return repository.listar(busqueda);
}

async function listarActivos() {
  return repository.listarActivos();
}

async function obtener(id) {
  const proveedor = await repository.buscarPorId(id);

  if (!proveedor) {
    throw errorConEstado('Proveedor no encontrado', 404);
  }

  return proveedor;
}

async function crear(datos) {
  return repository.crear(datos);
}

async function actualizar(id, datos) {
  await obtener(id);
  return repository.actualizar(id, datos);
}

async function cambiarEstado(id, activo) {
  await obtener(id);
  return repository.cambiarEstado(id, activo);
}

module.exports = {
  listar,
  listarActivos,
  obtener,
  crear,
  actualizar,
  cambiarEstado,
};
