const express = require('express');
const controller = require('./ventas.controller');
const verificarToken = require('../middlewares/verificarToken');
const autorizarRoles = require('../middlewares/autorizarRoles');
const cargarEmpleado = require('../middlewares/cargarEmpleado');

const router = express.Router();

router.use(
  verificarToken,
  autorizarRoles('empleado', 'administrador'),
  cargarEmpleado,
);

// Ambos roles pueden consultar.
router.get('/', controller.listar);
router.get('/clientes', controller.listarClientes);
router.get('/contexto', controller.contexto);
router.get('/:id', controller.obtener);

// Solo un empleado puede registrar una venta.
router.post('/', autorizarRoles('empleado'), controller.crear);

module.exports = router;
