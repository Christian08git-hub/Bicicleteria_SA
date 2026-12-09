const repository = require('./catalogo.repository');
const { responderError } = require('../utils/errores');

async function listar(req, res) {
  try {
    const productos = await repository.listar();
    return res.status(200).json({ productos });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = { listar };
