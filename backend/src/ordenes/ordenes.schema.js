const { z } = require("zod");

const texto = (campo, max) => z.string().trim()
  .min(1, `${campo} es obligatorio`)
  .max(max, `${campo} admite máximo ${max} caracteres`);

const costo = z.number("El costo debe ser un número").min(0, "El costo no puede ser negativo").max(9999999999.99);

const datosOrden = {
  servicioId: z.number().int().positive("Selecciona un servicio"),
  bicicleta: texto("La bicicleta", 180),
  problema: texto("La descripción del problema", 2000),
  observaciones: z.string().trim().max(500, "Las notas admiten máximo 500 caracteres").optional().default(""),
  costoEstimado: costo.nullable().optional()
};

const crearOrdenSchema = z.object({
  ...datosOrden,
  clienteId: z.number().int().positive("Selecciona un cliente"),
  // Solo el administrador puede elegir mecánico; un empleado se asigna a sí mismo si asignarme = true.
  empleadoId: z.number().int().positive().nullable().optional(),
  asignarme: z.boolean().optional().default(true)
});

const editarOrdenSchema = z.object({
  ...datosOrden,
  empleadoId: z.number().int().positive().nullable().optional()
});

const avanzarSchema = z.object({ costoEstimado: costo.nullable().optional() });

const idSchema = z.coerce.number().int().positive();

module.exports = { crearOrdenSchema, editarOrdenSchema, avanzarSchema, idSchema };
