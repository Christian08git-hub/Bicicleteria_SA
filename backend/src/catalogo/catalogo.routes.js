
const express = require("express");
const controller = require("./catalogo.controller");
const verificarToken = require("../middlewares/verificarToken");
const autorizarRoles = require("../middlewares/autorizarRoles");

const router = express.Router();

router.use(verificarToken, autorizarRoles("cliente"));

router.get("/", controller.listar);

module.exports = router;
