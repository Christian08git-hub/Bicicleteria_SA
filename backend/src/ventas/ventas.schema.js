const { z } = require("zod");

const itemSchema = z.object({
  productoId: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().int().positive().max(100000)
}).strict();

const crearVentaSchema = z.object({
  clienteId: z.coerce.number().int().positive().nullable().optional(),
  metodoPago: z.enum(["Efectivo", "Tarjeta", "Transferencia"]),
  observaciones: z.string().trim().max(250).nullable().optional(),
  productos: z.array(itemSchema).min(1).max(100)
    .refine(items => new Set(items.map(item => item.productoId)).size === items.length,
      "No repitas el mismo producto; suma sus cantidades en una sola línea")
}).strict();

const idSchema = z.coerce.number().int().positive();

module.exports = { crearVentaSchema, idSchema };
