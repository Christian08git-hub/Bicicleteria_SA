const express = require('express');
const controller = require('./proveedores.controller');
const verificarToken = require('../middlewares/verificarToken');
const autorizarRoles = require('../middlewares/autorizarRoles');

const router = express.Router();

router.use(verificarToken, autorizarRoles('administrador'));

router.get('/', controller.listar);
router.get('/activos', controller.listarActivos);
router.get('/:id', controller.obtener);
router.post('/', controller.crear);
router.put('/:id', controller.actualizar);
router.patch('/:id/estado', controller.cambiarEstado);

module.exports = router;
