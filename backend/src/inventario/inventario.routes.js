const express = require('express');

const controller = require('./inventario.controller');
const subirImagen = require('./imagen.middleware');

const verificarToken = require('../middlewares/verificarToken');
const autorizarRoles = require('../middlewares/autorizarRoles');

const router = express.Router();

router.use(verificarToken, autorizarRoles('empleado', 'administrador'));

router.get('/', controller.listar);
router.get('/categorias', controller.categorias);

// Subir imágenes: exclusivamente administrador.
router.post(
  '/imagen',
  autorizarRoles('administrador'),
  subirImagen,
  controller.guardarImagen,
);

router.get('/:id', controller.obtener);

router.post('/', autorizarRoles('administrador'), controller.crear);

router.put('/:id', autorizarRoles('administrador'), controller.actualizar);

router.patch(
  '/:id/inhabilitar',
  autorizarRoles('administrador'),
  controller.inhabilitar,
);

router.patch('/:id/stock', controller.ajustarStock);

module.exports = router;
