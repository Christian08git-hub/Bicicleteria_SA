const argon2 = require("argon2");
const repository = require("./empleados.repository");
const { errorConEstado } = require("../utils/errores");

const hashear = (password) => argon2.hash(password, { type: argon2.argon2id });

async function obtener(id) {
  const empleado = await repository.buscarPorId(id);
  if (!empleado) {
    throw errorConEstado("Empleado no encontrado", 404);
  }
  return empleado;
}

async function validarCargo(cargoId) {
  if (!(await repository.existeCargoActivo(cargoId))) {
    throw errorConEstado("El cargo seleccionado no está disponible", 400);
  }
}

// El correo es único en la tabla de usuarios, sin importar el rol.
function traducirDuplicado(error) {
  if (error.code === "ER_DUP_ENTRY") {
    return errorConEstado("El correo ya está registrado", 409);
  }
  return error;
}

async function crear(datos) {
  await validarCargo(datos.cargoId);
  const passwordHash = await hashear(datos.password);

  try {
    const id = await repository.crear(datos, passwordHash);
    return obtener(id);
  } catch (error) {
    throw traducirDuplicado(error);
  }
}

async function actualizar(id, datos) {
  await obtener(id);
  await validarCargo(datos.cargoId);
  const passwordHash = datos.password ? await hashear(datos.password) : null;

  try {
    await repository.actualizar(id, datos, passwordHash);
  } catch (error) {
    throw traducirDuplicado(error);
  }
  return obtener(id);
}

async function cambiarEstado(id, activo) {
  await obtener(id);
  await repository.cambiarEstado(id, activo);
  return obtener(id);
}

module.exports = {
  listar: repository.listar,
  listarCargos: repository.listarCargos,
  obtener,
  crear,
  actualizar,
  cambiarEstado
};
