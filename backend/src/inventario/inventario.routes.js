const express = require("express");
const controller = require("./inventario.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");

const router = express.Router();

// El personal consulta el inventario y ajusta unidades. No crea ni elimina productos.
router.use(verificarToken, autorizarRoles("empleado", "administrador"));

router.get("/", controller.listar);
router.get("/categorias", controller.listarCategorias);
router.get("/:id", controller.obtener);
router.patch("/:id/stock", controller.ajustarStock);

module.exports = router;
