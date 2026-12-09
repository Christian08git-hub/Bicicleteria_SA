const repository = require('./ventas.repository');

async function crear(datos, actor) {
  return repository.crear({
    ...datos,
    usuarioId: actor.usuarioId,
    rol: actor.rol,
    empleadoId: actor.empleadoId,
  });
}

async function listar(actor) {
  return repository.listar({
    empleadoId: actor.empleadoId,
    rol: actor.rol,
  });
}

async function obtener(id, actor) {
  return repository.buscarPorId(id, {
    empleadoId: actor.empleadoId,
    rol: actor.rol,
  });
}

async function listarClientes() {
  return repository.listarClientesVenta();
}

async function obtenerContexto(actor) {
  return repository.obtenerContexto(actor);
}

module.exports = {
  crear,
  listar,
  obtener,
  listarClientes,
  obtenerContexto,
};
