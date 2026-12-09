const express = require('express');
const controller = require('./pedidos.controller');

const verificarToken = require('../middlewares/verificarToken');
const autorizarRoles = require('../middlewares/autorizarRoles');
const cargarEmpleado = require('../middlewares/cargarEmpleado');
const autorizarGestionPedidos = require('../middlewares/autorizarGestionPedidos');

const router = express.Router();

// CLIENTES: sus propios pedidos.
router.get('/', verificarToken, autorizarRoles('cliente'), controller.listar);

router.post('/', verificarToken, autorizarRoles('cliente'), controller.crear);

router.get(
  '/:id',
  verificarToken,
  autorizarRoles('cliente'),
  controller.obtener,
);

router.patch(
  '/:id/cancelar',
  verificarToken,
  autorizarRoles('cliente'),
  controller.cancelar,
);

// ADMINISTRADOR Y EMPLEADO AUTORIZADO: gestión de pedidos.
router.get(
  '/gestion',
  verificarToken,
  autorizarRoles('empleado', 'administrador'),
  cargarEmpleado,
  autorizarGestionPedidos,
  controller.listarGestion,
);

router.patch(
  '/gestion/:id/estado',
  verificarToken,
  autorizarRoles('empleado', 'administrador'),
  cargarEmpleado,
  autorizarGestionPedidos,
  controller.actualizarEstadoGestion,
);

module.exports = router;
