const repository = require('./clientes.repository');
const { errorConEstado } = require('../utils/errores');

async function listar(busqueda) {
  return repository.listar(busqueda);
}

async function obtener(id) {
  const cliente = await repository.buscarPorId(id);

  if (!cliente) {
    throw errorConEstado('Cliente no encontrado', 404);
  }

  return cliente;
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
  obtener,
  actualizar,
  cambiarEstado,
};
