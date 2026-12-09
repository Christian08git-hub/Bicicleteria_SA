const repository = require('./suministros.repository');
const { errorConEstado } = require('../utils/errores');

async function listar() {
  return repository.listar();
}

async function obtener(id) {
  const suministro = await repository.buscarPorId(id);

  if (!suministro) {
    throw errorConEstado('Suministro no encontrado.', 404);
  }

  return suministro;
}

async function crear(datos) {
  return repository.crear(datos);
}

module.exports = {
  listar,
  obtener,
  crear,
};
