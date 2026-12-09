
const { z } = require("zod");

const idSchema = z.coerce.number().int().positive();

const actualizarClienteSchema = z.object({
  nombre: z.string().trim().min(2).max(100),
  apellido: z.string().trim().max(100).nullable().optional(),
  correo: z.string().trim().toLowerCase().max(150)
    .pipe(z.email("Correo electrónico inválido")),
  telefono: z.string().trim().max(25).nullable().optional(),
  direccion: z.string().trim().max(180).nullable().optional()
}).strict();

const estadoSchema = z.object({
  activo: z.boolean()
}).strict();

module.exports = {
  idSchema,
  actualizarClienteSchema,
  estadoSchema
};
