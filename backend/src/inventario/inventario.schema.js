const { z } = require("zod");

const nombreSchema = z.string().trim().min(2).max(100);
const descripcionSchema = z.string().trim().max(2000).nullable().optional();
const precioSchema = z.coerce.number().finite().positive().max(9999999999.99);
const enteroNoNegativo = z.coerce.number().int().min(0).max(1000000);
const idSchema = z.coerce.number().int().positive();

const productoSchema = z.object({
  nombre: nombreSchema,
  descripcion: descripcionSchema,
  precio: precioSchema,
  stock: enteroNoNegativo,
  stockMinimo: enteroNoNegativo,
  categoriaId: idSchema,
  imagen: z.string().trim().max(255).nullable().optional(),
  proveedorId: idSchema.nullable().optional()
}).strict();

const actualizarProductoSchema = productoSchema.partial().refine(
  (datos) => Object.keys(datos).length > 0,
  "Debes enviar al menos un campo para actualizar"
);

const stockSchema = z.union([
  z.object({ stock: enteroNoNegativo }).strict(),
  z.object({
    ajuste: z.coerce.number().int().min(-1000000).max(1000000).refine(n => n !== 0)
  }).strict()
]);

module.exports = {
  idSchema,
  productoSchema,
  actualizarProductoSchema,
  stockSchema
};
