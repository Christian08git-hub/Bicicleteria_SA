const express = require('express');
const controller = require('./pedidos.controller');
const verificarToken = require('../middlewares/verificarToken');
const autorizarRoles = require('../middlewares/autorizarRoles');

const router = express.Router();

router.use(verificarToken, autorizarRoles('cliente'));

router.get('/', controller.listar);
router.get('/:id', controller.obtener);
router.post('/', controller.crear);
router.patch('/:id/cancelar', controller.cancelar);

module.exports = router;
