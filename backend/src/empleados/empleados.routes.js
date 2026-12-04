const express = require("express");
const controller = require("./empleados.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");

const router = express.Router();

// Todo el módulo es exclusivo del administrador. No hay rutas DELETE.
router.use(verificarToken, autorizarRoles("administrador"));

router.get("/", controller.listar);
router.get("/cargos", controller.listarCargos);
router.get("/:id", controller.obtener);
router.post("/", controller.crear);
router.put("/:id", controller.actualizar);
router.patch("/:id/estado", controller.cambiarEstado);

module.exports = router;
