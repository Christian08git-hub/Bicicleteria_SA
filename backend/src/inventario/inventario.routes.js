const express = require("express");
const controller = require("./inventario.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");

const router = express.Router();

router.use(verificarToken, autorizarRoles("empleado", "administrador"));

router.get("/", controller.listar);
router.get("/categorias", controller.categorias);
router.get("/:id", controller.obtener);

// El administrador administra el catálogo. Empleados solo consultan y ajustan stock.
router.post("/", autorizarRoles("administrador"), controller.crear);
router.put("/:id", autorizarRoles("administrador"), controller.actualizar);
router.patch("/:id/inhabilitar", autorizarRoles("administrador"), controller.inhabilitar);
router.patch("/:id/stock", controller.ajustarStock);

module.exports = router;
