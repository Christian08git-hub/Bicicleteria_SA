const repository = require("./ventas.repository");

async function crear(datos, actor) {
  return repository.crear({
    ...datos,
    empleadoId: actor.empleadoId
  });
}

async function listar(actor) {
  return repository.listar({
    empleadoId: actor.empleadoId,
    rol: actor.rol
  });
}

async function obtener(id, actor) {
  return repository.buscarPorId(id, {
    empleadoId: actor.empleadoId,
    rol: actor.rol
  });
}

module.exports = { crear, listar, obtener };
