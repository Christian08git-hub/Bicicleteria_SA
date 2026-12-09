const repository = require('./pedidos.repository');
const { errorConEstado } = require('../utils/errores');

async function crear(usuarioId, datos) {
  return repository.crear(usuarioId, datos);
}

async function listar(usuarioId) {
  return repository.listarPorUsuario(usuarioId);
}

async function obtener(id, usuarioId) {
  const pedido = await repository.buscarPorId(id, usuarioId);

  if (!pedido) {
    throw errorConEstado('Pedido no encontrado', 404);
  }

  return pedido;
}

async function cancelar(id, usuarioId) {
  await repository.cancelar(id, usuarioId);
  return obtener(id, usuarioId);
}
async function listarGestion() {
  return repository.listarTodos();
}

async function actualizarEstadoGestion(id, estado, rol) {
  await repository.actualizarEstadoGestion(id, estado, rol);
  return true;
}

module.exports = {
  crear,
  listar,
  obtener,
  cancelar,
  listarGestion,
  actualizarEstadoGestion,
};
