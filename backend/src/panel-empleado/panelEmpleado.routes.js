const express = require("express");
const controller = require("./panelEmpleado.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");
const cargarEmpleado = require("../middlewares/cargarEmpleado");

const router = express.Router();

router.use(verificarToken, autorizarRoles("empleado", "administrador"), cargarEmpleado);

router.get("/resumen", controller.resumen);

module.exports = router;
