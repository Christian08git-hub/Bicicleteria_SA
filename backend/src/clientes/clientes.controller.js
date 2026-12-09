const repository = require('./clientes.repository');
const { responderError } = require('../utils/errores');

async function listar(req, res) {
  const busqueda =
    typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 150) : '';

  try {
    const clientes = await repository.listar(busqueda);

    return res.status(200).json({
      clientes,
    });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = {
  listar,
};
