const { z } = require('zod');

const idSchema = z.coerce.number().int().positive();

const datosProveedorSchema = z
  .object({
    nombre: z.string().trim().min(2).max(100),
    telefono: z.string().trim().max(25).nullable().optional(),
    correo: z
      .union([
        z
          .string()
          .trim()
          .toLowerCase()
          .max(150)
          .pipe(z.email('Correo electrónico inválido')),
        z.literal(''),
        z.null(),
      ])
      .optional(),
    direccion: z.string().trim().max(180).nullable().optional(),
  })
  .strict();

const actualizarProveedorSchema = datosProveedorSchema
  .partial()
  .refine(
    (datos) => Object.keys(datos).length > 0,
    'Debes enviar al menos un campo para actualizar',
  );

const estadoSchema = z
  .object({
    activo: z.boolean(),
  })
  .strict();

module.exports = {
  idSchema,
  datosProveedorSchema,
  actualizarProveedorSchema,
  estadoSchema,
};
