const repository = require("./ordenes.repository");
const { errorConEstado } = require("../utils/errores");

const ESTADOS = [
  "Solicitada",
  "Pendiente de aprobacion",
  "Aprobada",
  "En proceso",
  "Finalizada",
  "Entregada",
  "Cancelada"
];

// Flujo del taller: cada estado tiene un único paso siguiente.
const SIGUIENTE = {
  Solicitada: "Pendiente de aprobacion",
  "Pendiente de aprobacion": "Aprobada",
  Aprobada: "En proceso",
  "En proceso": "Finalizada",
  Finalizada: "Entregada"
};

const FINALES = ["Entregada", "Cancelada"];

// Un empleado solo opera órdenes sin mecánico o asignadas a él; el administrador opera todas.
function validarPermiso(orden, actor) {
  if (actor.rol === "administrador") return;
  if (orden.id_empleado !== null && orden.id_empleado !== actor.empleadoId) {
    throw errorConEstado("La orden está asignada a otro mecánico", 403);
  }
}

function validarNoFinal(orden) {
  if (FINALES.includes(orden.estado)) {
    throw errorConEstado(`La orden ya está ${orden.estado.toLowerCase()}`, 409);
  }
}

async function obtener(id) {
  const orden = await repository.buscarPorId(id);
  if (!orden) throw errorConEstado("Orden no encontrada", 404);
  return orden;
}

async function listar(filtros) {
  if (filtros.estado && !ESTADOS.includes(filtros.estado)) {
    throw errorConEstado("Estado inválido", 400);
  }
  return repository.listar(filtros);
}

async function catalogos(actor) {
  const [servicios, clientes, mecanicos] = await Promise.all([
    repository.listarServicios(),
    repository.listarClientes(),
    repository.listarMecanicos(actor.rol === "administrador" ? null : actor.empleadoId)
  ]);
  return { servicios, clientes, mecanicos };
}

async function resolverMecanico(datos, actor) {
  if (actor.rol === "administrador") {
    const id = datos.empleadoId ?? null;
    if (id !== null && !(await repository.existeEmpleadoActivo(id))) {
      throw errorConEstado("El mecánico seleccionado no está disponible", 400);
    }
    return id;
  }
  return datos.asignarme === false ? null : actor.empleadoId;
}

async function crear(datos, actor) {
  if (!(await repository.existeClienteActivo(datos.clienteId))) {
    throw errorConEstado("El cliente seleccionado no está disponible", 400);
  }
  if (!(await repository.existeServicioActivo(datos.servicioId))) {
    throw errorConEstado("El servicio seleccionado no está disponible", 400);
  }
  const empleadoId = await resolverMecanico(datos, actor);

  const id = await repository.enTransaccion(async (conexion) => {
    const [resultado] = await conexion.execute(
      `INSERT INTO orden_servicio
         (id_cliente, id_empleado, descripcion_bicicleta, descripcion_problema, costo_estimado, observaciones)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        datos.clienteId,
        empleadoId,
        datos.bicicleta,
        datos.problema,
        datos.costoEstimado ?? null,
        datos.observaciones || null
      ]
    );
    await conexion.execute(
      `INSERT INTO detalle_orden_servicio (id_orden_servicio, id_servicio, cantidad, precio_unitario)
       VALUES (?, ?, 1, ?)`,
      [resultado.insertId, datos.servicioId, await repository.precioBaseServicio(datos.servicioId, conexion)]
    );
    return resultado.insertId;
  });

  return obtener(id);
}

async function actualizar(id, datos, actor) {
  if (!(await repository.existeServicioActivo(datos.servicioId))) {
    throw errorConEstado("El servicio seleccionado no está disponible", 400);
  }

  await repository.enTransaccion(async (conexion) => {
    const orden = await repository.bloquearOrden(conexion, id);
    if (!orden) throw errorConEstado("Orden no encontrada", 404);
    validarPermiso(orden, actor);
    validarNoFinal(orden);

    // Con el presupuesto aceptado el precio ya está pactado: no se modifica.
    const presupuestoAbierto = !orden.presupuesto_aceptado;
    const costo = presupuestoAbierto ? datos.costoEstimado ?? null : orden.costo_estimado;

    let empleadoId = orden.id_empleado;
    if (actor.rol === "administrador" && datos.empleadoId !== undefined) {
      if (datos.empleadoId !== null && !(await repository.existeEmpleadoActivo(datos.empleadoId))) {
        throw errorConEstado("El mecánico seleccionado no está disponible", 400);
      }
      if (datos.empleadoId === null && orden.estado !== "Solicitada") {
        throw errorConEstado("Una orden en curso no puede quedar sin mecánico", 409);
      }
      empleadoId = datos.empleadoId;
    }

    await conexion.execute(
      `UPDATE orden_servicio
       SET descripcion_bicicleta = ?, descripcion_problema = ?, observaciones = ?,
           costo_estimado = ?, id_empleado = ?
       WHERE id_orden_servicio = ?`,
      [datos.bicicleta, datos.problema, datos.observaciones || null, costo, empleadoId, id]
    );

    // El servicio solo se cambia mientras la orden no tiene presupuesto en marcha.
    if (orden.estado === "Solicitada") {
      await conexion.execute(
        `UPDATE detalle_orden_servicio SET id_servicio = ?, precio_unitario = ?
         WHERE id_orden_servicio = ?`,
        [datos.servicioId, await repository.precioBaseServicio(datos.servicioId, conexion), id]
      );
    }
  });

  return obtener(id);
}

async function tomar(id, actor) {
  if (!actor.empleadoId) {
    throw errorConEstado("Solo un empleado puede tomar órdenes", 403);
  }
  await repository.enTransaccion(async (conexion) => {
    const orden = await repository.bloquearOrden(conexion, id);
    if (!orden) throw errorConEstado("Orden no encontrada", 404);
    validarNoFinal(orden);
    if (orden.id_empleado !== null) {
      throw errorConEstado(
        orden.id_empleado === actor.empleadoId
          ? "La orden ya es tuya"
          : "Otro mecánico ya tomó esta orden",
        409
      );
    }
    await conexion.execute(
      "UPDATE orden_servicio SET id_empleado = ? WHERE id_orden_servicio = ?",
      [actor.empleadoId, id]
    );
  });
  return obtener(id);
}

async function avanzar(id, datos, actor) {
  await repository.enTransaccion(async (conexion) => {
    const orden = await repository.bloquearOrden(conexion, id);
    if (!orden) throw errorConEstado("Orden no encontrada", 404);
    validarPermiso(orden, actor);
    validarNoFinal(orden);

    const siguiente = SIGUIENTE[orden.estado];
    // Al avanzar, un empleado toma la orden si nadie la tenía.
    const empleadoId = orden.id_empleado ?? actor.empleadoId;
    if (siguiente !== "Aprobada" && empleadoId === null) {
      throw errorConEstado("Asigna un mecánico antes de avanzar la orden", 409);
    }

    if (siguiente === "Pendiente de aprobacion") {
      const costo = datos.costoEstimado ?? orden.costo_estimado;
      if (costo === null || costo === undefined) {
        throw errorConEstado("Define el costo estimado para enviar el presupuesto", 400);
      }
      await conexion.execute(
        `UPDATE orden_servicio SET estado = ?, costo_estimado = ?, id_empleado = ?
         WHERE id_orden_servicio = ?`,
        [siguiente, costo, empleadoId, id]
      );
      return;
    }

    // Registrar que el cliente aceptó el presupuesto (por ejemplo, en mostrador).
    if (siguiente === "Aprobada") {
      await conexion.execute(
        `UPDATE orden_servicio
         SET estado = ?, presupuesto_aceptado = 1, fecha_aceptacion = NOW(), id_empleado = ?
         WHERE id_orden_servicio = ?`,
        [siguiente, empleadoId, id]
      );
      return;
    }

    const columnaFecha = {
      "En proceso": "fecha_inicio",
      Finalizada: "fecha_finalizacion",
      Entregada: "fecha_entrega"
    }[siguiente];

    await conexion.execute(
      `UPDATE orden_servicio SET estado = ?, ${columnaFecha} = NOW(), id_empleado = ?
       WHERE id_orden_servicio = ?`,
      [siguiente, empleadoId, id]
    );
  });
  return obtener(id);
}

async function cancelar(id, actor) {
  await repository.enTransaccion(async (conexion) => {
    const orden = await repository.bloquearOrden(conexion, id);
    if (!orden) throw errorConEstado("Orden no encontrada", 404);
    validarPermiso(orden, actor);
    validarNoFinal(orden);
    await conexion.execute(
      "UPDATE orden_servicio SET estado = 'Cancelada' WHERE id_orden_servicio = ?",
      [id]
    );
  });
  return obtener(id);
}

module.exports = { listar, obtener, catalogos, crear, actualizar, tomar, avanzar, cancelar, SIGUIENTE };
