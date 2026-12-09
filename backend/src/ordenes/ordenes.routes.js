const express = require("express");
const controller = require("./ordenes.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");
const cargarEmpleado = require("../middlewares/cargarEmpleado");

const router = express.Router();

// Módulo del personal del taller. No hay rutas DELETE: las órdenes se cancelan.
router.use(verificarToken, autorizarRoles("empleado", "administrador"), cargarEmpleado);

router.get("/", controller.listar);
router.get("/catalogos", controller.catalogos);
router.get("/:id", controller.obtener);
router.post("/", controller.crear);
router.put("/:id", controller.actualizar);
router.patch("/:id/tomar", controller.tomar);
router.patch("/:id/avanzar", controller.avanzar);
router.patch("/:id/cancelar", controller.cancelar);

module.exports = router;
