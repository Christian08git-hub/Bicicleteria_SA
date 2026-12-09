
// Uso local:
// node scripts/crear-usuario-interno.js admin "Nombre" "Apellido" correo telefono "Direccion"
// También admite el rol empleado.

require("dotenv").config();

const argon2 = require("argon2");
const pool = require("../src/config/db");
const readline = require("node:readline/promises");

async function main() {
  const [rol, nombre, apellido, correo, telefono, direccion] =
    process.argv.slice(2);

  if (
    !["admin", "empleado"].includes(rol) ||
    !nombre || !apellido || !correo || !telefono || !direccion
  ) {
    throw new Error(
      'Uso: node scripts/crear-usuario-interno.js admin "Nombre" "Apellido" correo telefono "Direccion"'
    );
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  let password;

  try {
    password = await rl.question(
      "Contraseña temporal (mínimo 8 caracteres): "
    );
  } finally {
    rl.close();
  }

  if (password.length < 8) {
    throw new Error("Contraseña demasiado corta");
  }

  const nombreRol = rol === "admin" ? "administrador" : "empleado";

  const [roles] = await pool.execute(
    "SELECT id_rol AS id FROM rol WHERE nombre = ?",
    [nombreRol]
  );

  if (!roles.length) {
    throw new Error("El rol no existe en MySQL");
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id
  });

  const [resultado] = await pool.execute(
    `INSERT INTO usuario
    (nombre, correo, password_hash, telefono, direccion, id_rol)
    VALUES (?, ?, ?, ?, ?, ?)`,
    [
      `${nombre.trim()} ${apellido.trim()}`,
      correo.trim().toLowerCase(),
      hash,
      telefono.trim(),
      direccion.trim(),
      roles[0].id
    ]
  );

  // Un empleado necesita además su ficha (cargo y fecha de ingreso).
  if (rol === "empleado") {
    const [cargos] = await pool.execute(
      "SELECT id_cargo FROM cargo WHERE activo = 1 ORDER BY id_cargo LIMIT 1"
    );
    if (!cargos.length) {
      throw new Error("No hay cargos activos; crea uno antes de registrar empleados");
    }
    await pool.execute(
      "INSERT INTO empleado (id_usuario, id_cargo, fecha_ingreso) VALUES (?, ?, CURDATE())",
      [resultado.insertId, cargos[0].id_cargo]
    );
  }

  console.log(`Cuenta ${nombreRol} creada correctamente`);
}

main()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
