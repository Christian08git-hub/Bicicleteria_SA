const pool = require("../config/db");
const { responderError } = require("../utils/errores");

const ACTIVAS = ["Solicitada", "Pendiente de aprobacion", "Aprobada", "En proceso", "Finalizada"];
const marcas = ACTIVAS.map(() => "?").join(", ");

// Resumen de lo que el empleado debe atender hoy en el taller.
async function resumen(req, res) {
  const empleadoId = req.empleadoId ?? 0;

  try {
    const [[indicadores]] = await pool.execute(
      `SELECT
         COALESCE(SUM(id_empleado = ? AND estado IN (${marcas})), 0) AS misActivas,
         COALESCE(SUM(id_empleado IS NULL AND estado = 'Solicitada'), 0) AS sinAsignar,
         COALESCE(SUM(estado = 'En proceso'), 0) AS enProceso,
         COALESCE(SUM(estado = 'Finalizada'), 0) AS porEntregar
       FROM orden_servicio`,
      [empleadoId, ...ACTIVAS]
    );

    const [cola] = await pool.execute(
      `SELECT o.id_orden_servicio AS id,
              CONCAT('ORD-', LPAD(o.id_orden_servicio, 3, '0')) AS codigo,
              o.id_empleado AS empleadoId, uc.nombre AS cliente,
              o.descripcion_bicicleta AS bicicleta, o.descripcion_problema AS problema,
              s.nombre AS servicio, o.costo_estimado AS costoEstimado, o.estado,
              o.observaciones,
              DATE_FORMAT(o.fecha_solicitud, '%Y-%m-%d %H:%i') AS fechaSolicitud
       FROM orden_servicio o
       JOIN cliente c ON c.id_cliente = o.id_cliente
       JOIN usuario uc ON uc.id_usuario = c.id_usuario
       LEFT JOIN detalle_orden_servicio d ON d.id_orden_servicio = o.id_orden_servicio
       LEFT JOIN servicio s ON s.id_servicio = d.id_servicio
       WHERE (o.id_empleado = ? AND o.estado IN (${marcas}))
          OR (o.id_empleado IS NULL AND o.estado = 'Solicitada')
       ORDER BY o.fecha_solicitud, o.id_orden_servicio
       LIMIT 30`,
      [empleadoId, ...ACTIVAS]
    );

    const [[{ total: stockBajo }]] = await pool.execute(
      "SELECT COUNT(*) AS total FROM vw_alertas_stock"
    );
    const [alertasStock] = await pool.execute(
      `SELECT id_producto AS id, nombre, stock, stock_minimo AS stockMinimo
       FROM vw_alertas_stock ORDER BY stock, nombre LIMIT 5`
    );

    res.json({
      miEmpleadoId: req.empleadoId,
      indicadores: {
        misActivas: Number(indicadores.misActivas),
        sinAsignar: Number(indicadores.sinAsignar),
        enProceso: Number(indicadores.enProceso),
        porEntregar: Number(indicadores.porEntregar),
        stockBajo: Number(stockBajo)
      },
      cola: cola.map((orden) => ({
        ...orden,
        costoEstimado: orden.costoEstimado === null ? null : Number(orden.costoEstimado)
      })),
      alertasStock
    });
  } catch (error) {
    responderError(res, error);
  }
}

module.exports = { resumen };
