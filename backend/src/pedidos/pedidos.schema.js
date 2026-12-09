const { z } = require('zod');

const itemSchema = z
  .object({
    productoId: z.coerce.number().int().positive(),
    cantidad: z.coerce.number().int().positive().max(100),
  })
  .strict();

const crearPedidoSchema = z
  .object({
    productos: z
      .array(itemSchema)
      .min(1)
      .max(50)
      .refine(
        (items) =>
          new Set(items.map((item) => item.productoId)).size === items.length,
        'No repitas productos; suma sus cantidades',
      ),
    observaciones: z.string().trim().max(250).nullable().optional(),
  })
  .strict();

const idSchema = z.coerce.number().int().positive();
const estadoGestionSchema = z
  .object({
    estado: z.enum(['Preparado', 'Cancelado']),
  })
  .strict();

module.exports = {
  crearPedidoSchema,
  idSchema,
  estadoGestionSchema,
};
