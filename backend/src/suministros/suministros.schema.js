const { z } = require('zod');

const idSchema = z.coerce.number().int().positive();

const productoSuministroSchema = z
  .object({
    productoId: idSchema,
    cantidad: z.coerce.number().int().positive().max(1000000),
    costoUnitario: z.coerce.number().finite().min(0).max(9999999999.99),
  })
  .strict();

const crearSuministroSchema = z
  .object({
    proveedorId: idSchema,
    observaciones: z.string().trim().max(250).nullable().optional(),
    productos: z.array(productoSuministroSchema).min(1).max(100),
  })
  .strict()
  .refine(
    (datos) => {
      const ids = datos.productos.map((producto) => producto.productoId);
      return new Set(ids).size === ids.length;
    },
    {
      message: 'No repitas un producto en el mismo suministro.',
      path: ['productos'],
    },
  );

module.exports = {
  idSchema,
  crearSuministroSchema,
};
