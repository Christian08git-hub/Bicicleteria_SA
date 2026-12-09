import { useState } from "react"
import { formatearPrecio } from "../utils/formato"
import { etiquetaEstado } from "../utils/estadosTaller"

/**
 * Formulario de orden de taller (personal). `guardar` es asíncrono y lanza un Error con el
 * mensaje del servidor si algo falla, que se muestra dentro del formulario.
 */
function FormularioOrdenTaller({ orden, rol, catalogos, guardar, cancelar }) {
    const esAdmin = rol === "administrador"
    const editando = Boolean(orden)
    const servicioBloqueado = editando && orden.estado !== "Solicitada"
    const costoBloqueado = editando && orden.presupuestoAceptado

    const [error, setError] = useState("")
    const [enviando, setEnviando] = useState(false)
    const [datos, setDatos] = useState(() => ({
        clienteId: orden?.clienteId ?? "",
        servicioId: orden?.servicioId ?? "",
        bicicleta: orden?.bicicleta ?? "",
        problema: orden?.problema ?? "",
        costoEstimado: orden?.costoEstimado ?? "",
        observaciones: orden?.observaciones ?? "",
        empleadoId: orden?.empleadoId ?? "",
        asignarme: true
    }))

    const servicio = catalogos.servicios.find(item => String(item.id) === String(datos.servicioId))

    const manejarCambio = (e) => {
        const { name, type, checked, value } = e.target
        setError("")
        setDatos(actuales => ({ ...actuales, [name]: type === "checkbox" ? checked : value }))
    }

    const manejarEnvio = async (e) => {
        e.preventDefault()

        if (!datos.servicioId) {
            setError("Selecciona el servicio.")
            return
        }
        if (!editando && !datos.clienteId) {
            setError("Selecciona el cliente.")
            return
        }

        const costo = datos.costoEstimado === "" ? null : Number(datos.costoEstimado)
        if (costo !== null && (!Number.isFinite(costo) || costo < 0)) {
            setError("El costo estimado debe ser un número mayor o igual a 0.")
            return
        }

        const carga = {
            servicioId: Number(datos.servicioId),
            bicicleta: datos.bicicleta.trim(),
            problema: datos.problema.trim(),
            observaciones: datos.observaciones.trim(),
            costoEstimado: costo
        }

        if (!editando) {
            carga.clienteId = Number(datos.clienteId)
            if (esAdmin) {
                carga.empleadoId = datos.empleadoId ? Number(datos.empleadoId) : null
            } else {
                carga.asignarme = datos.asignarme
            }
        } else if (esAdmin) {
            carga.empleadoId = datos.empleadoId ? Number(datos.empleadoId) : null
        }

        setEnviando(true)
        try {
            await guardar(carga)
        } catch (errorGuardado) {
            setError(errorGuardado.message)
            setEnviando(false)
        }
    }

    return (
        <form onSubmit={manejarEnvio} className="text-start">
            {error && (
                <div className="alert alert-warning py-2" role="alert">
                    <i className="bi bi-exclamation-triangle me-2"></i>{error}
                </div>
            )}

            {editando && (
                <p className="small text-secondary">
                    Estado actual: <b>{etiquetaEstado(orden.estado)}</b>
                </p>
            )}

            <div className="mb-3">
                <label className="form-label">Cliente</label>
                {editando ? (
                    <input type="text" className="form-control" value={orden.cliente} disabled />
                ) : (
                    <select className="form-select" name="clienteId" value={datos.clienteId} onChange={manejarCambio} required>
                        <option value="">Selecciona un cliente</option>
                        {catalogos.clientes.map(cliente => (
                            <option key={cliente.id} value={cliente.id}>
                                {cliente.nombre} ({cliente.correo})
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <div className="mb-3">
                <label className="form-label">Servicio</label>
                <select
                    className="form-select"
                    name="servicioId"
                    value={datos.servicioId}
                    onChange={manejarCambio}
                    disabled={servicioBloqueado}
                    required
                >
                    <option value="">Selecciona un servicio</option>
                    {catalogos.servicios.map(item => (
                        <option key={item.id} value={item.id}>{item.nombre}</option>
                    ))}
                </select>
                {servicio && (
                    <div className="mt-2 p-3 rounded-3 bg-light" aria-live="polite">
                        <strong>{servicio.nombre}</strong>
                        {servicio.descripcion && <span className="d-block text-secondary small">{servicio.descripcion}</span>}
                        {servicio.precioBase > 0 && (
                            <span className="d-block text-secondary small">Precio base: {formatearPrecio(servicio.precioBase)}</span>
                        )}
                    </div>
                )}
                {servicioBloqueado && (
                    <small className="text-secondary">El servicio no se cambia una vez enviado el presupuesto.</small>
                )}
            </div>

            <div className="mb-3">
                <label className="form-label">Bicicleta</label>
                <input
                    type="text"
                    name="bicicleta"
                    className="form-control"
                    placeholder="Marca, modelo y color"
                    maxLength={180}
                    value={datos.bicicleta}
                    onChange={manejarCambio}
                    required
                />
            </div>

            <div className="mb-3">
                <label className="form-label">Problema reportado</label>
                <textarea
                    name="problema"
                    className="form-control"
                    rows="2"
                    placeholder="Ruidos, frenos, cambios, golpes…"
                    value={datos.problema}
                    onChange={manejarCambio}
                    required
                />
            </div>

            <div className="row g-3 mb-3">
                <div className="col-sm-6">
                    <label className="form-label">Costo estimado (COP)</label>
                    <input
                        type="number"
                        name="costoEstimado"
                        className="form-control"
                        min="0"
                        step="1000"
                        placeholder="Opcional"
                        value={datos.costoEstimado}
                        onChange={manejarCambio}
                        disabled={costoBloqueado}
                    />
                    {costoBloqueado && <small className="text-secondary">Presupuesto ya aceptado.</small>}
                </div>

                <div className="col-sm-6">
                    <label className="form-label">Mecánico</label>
                    {esAdmin ? (
                        <select className="form-select" name="empleadoId" value={datos.empleadoId} onChange={manejarCambio}>
                            <option value="">Sin asignar</option>
                            {catalogos.mecanicos.map(mecanico => (
                                <option key={mecanico.id} value={mecanico.id}>
                                    {mecanico.nombre} ({mecanico.cargo})
                                </option>
                            ))}
                        </select>
                    ) : editando ? (
                        <input type="text" className="form-control" value={orden.empleado ?? "Sin asignar"} disabled />
                    ) : (
                        <div className="form-check mt-2">
                            <input
                                id="asignarme"
                                type="checkbox"
                                className="form-check-input"
                                name="asignarme"
                                checked={datos.asignarme}
                                onChange={manejarCambio}
                            />
                            <label htmlFor="asignarme" className="form-check-label">Asignármela a mí</label>
                        </div>
                    )}
                </div>
            </div>

            <div className="mb-3">
                <label className="form-label">Notas del servicio</label>
                <textarea
                    name="observaciones"
                    className="form-control"
                    rows="2"
                    maxLength={500}
                    placeholder="Diagnóstico, repuestos usados…"
                    value={datos.observaciones}
                    onChange={manejarCambio}
                />
            </div>

            <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={cancelar} disabled={enviando}>
                    Cancelar
                </button>
                <button type="submit" className="btn btn-success" disabled={enviando}>
                    <i className="bi bi-check-circle me-2"></i>
                    {enviando ? "Guardando..." : editando ? "Guardar cambios" : "Crear orden"}
                </button>
            </div>
        </form>
    )
}

export default FormularioOrdenTaller
