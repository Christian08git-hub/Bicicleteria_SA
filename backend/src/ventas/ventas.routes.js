const express = require("express");
const controller = require("./ventas.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");
const cargarEmpleado = require("../middlewares/cargarEmpleado");

const router = express.Router();

router.use(
  verificarToken,
  autorizarRoles("empleado", "administrador"),
  cargarEmpleado
);

router.get("/", controller.listar);
router.get("/:id", controller.obtener);
router.post("/", controller.crear);

module.exports = router;
