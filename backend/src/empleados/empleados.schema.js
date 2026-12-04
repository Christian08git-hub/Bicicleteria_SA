const { z } = require("zod");

const texto = (campo, max) => z.string().trim()
  .min(1, `${campo} es obligatorio`)
  .max(max, `${campo} admite máximo ${max} caracteres`);

const password = z.string()
  .min(8, "La contraseña debe tener mínimo 8 caracteres")
  .max(128);

const datosEmpleado = {
  nombre: texto("El nombre", 100),
  apellido: texto("El apellido", 100),
  telefono: z.string().trim().min(7, "Teléfono demasiado corto").max(20),
  correo: z.string().trim().toLowerCase().max(150)
    .pipe(z.email("Correo electrónico inválido")),
  direccion: texto("La dirección", 200),
  cargoId: z.number().int().positive("Selecciona un cargo"),
  fechaIngreso: z.iso.date("Fecha de ingreso inválida")
};

const crearEmpleadoSchema = z.object({ ...datosEmpleado, password });
const editarEmpleadoSchema = z.object({ ...datosEmpleado, password: password.optional() });
const estadoSchema = z.object({ activo: z.boolean() });
const idSchema = z.coerce.number().int().positive();

module.exports = { crearEmpleadoSchema, editarEmpleadoSchema, estadoSchema, idSchema };
