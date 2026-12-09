import { useCallback, useEffect, useState } from "react"
import { obtenerResumenEmpleado } from "../services/panelEmpleadoService"
import { ejecutarAvance, ejecutarTomar } from "../utils/avanceOrden"
import { accionSiguiente, claseEstado, etiquetaEstado } from "../utils/estadosTaller"

function ResumenEmpleado({ irAOrdenes, irAInventario }) {
    const [resumen, setResumen] = useState(null)
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")

    const cargar = useCallback(async () => {
        try {
            setResumen(await obtenerResumenEmpleado())
            setError("")
        } catch (errorCarga) {
            setError(errorCarga.message)
        } finally {
            setCargando(false)
        }
    }, [])

    useEffect(() => {
        cargar()
    }, [cargar])

    const tomar = async (orden) => {
        if (await ejecutarTomar(orden)) cargar()
    }

    const avanzar = async (orden) => {
        if (await ejecutarAvance(orden)) cargar()
    }

    if (cargando) {
        return <section className="bk-panel"><p className="bk-vacio">Cargando resumen del taller...</p></section>
    }

    if (error || !resumen) {
        return (
            <section className="bk-panel">
                <p className="bk-vacio text-danger">{error || "No se pudo cargar el resumen."}</p>
                <div className="text-center">
                    <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => { setCargando(true); cargar() }}>
                        Reintentar
                    </button>
                </div>
            </section>
        )
    }

    const { indicadores, cola, alertasStock, miEmpleadoId } = resumen

    const tarjetas = [
        { titulo: "Mis órdenes activas", valor: indicadores.misActivas, detalle: "Asignadas a ti", icono: "bi-wrench-adjustable" },
        { titulo: "Sin asignar", valor: indicadores.sinAsignar, detalle: "Esperan un mecánico", icono: "bi-inbox" },
        { titulo: "En proceso", valor: indicadores.enProceso, detalle: "En todo el taller", icono: "bi-gear" },
        { titulo: "Listas para entregar", valor: indicadores.porEntregar, detalle: "Avisar al cliente", icono: "bi-check2-circle" }
    ]

    return (
        <>
            <section className="bk-stats" aria-label="Indicadores del taller">
                {tarjetas.map(dato => (
                    <article className="bk-stat" key={dato.titulo}>
                        <div className="bk-stat-top">
                            <span>{dato.titulo}</span>
                            <span className="bk-stat-icon"><i className={`bi ${dato.icono}`}></i></span>
                        </div>
                        <strong>{dato.valor}</strong>
                        <small>{dato.detalle}</small>
                    </article>
                ))}
            </section>

            <div className="bk-grid-2">
                <section className="bk-panel">
                    <div className="bk-panel-header">
                        <div>
                            <h2>Mi cola de trabajo</h2>
                            <p>Tus órdenes activas y las que nadie ha tomado, de la más antigua a la más reciente</p>
                        </div>
                        <button type="button" className="btn btn-sm btn-outline-dark" onClick={irAOrdenes}>
                            Ver todas
                        </button>
                    </div>

                    {cola.length ? (
                        <div className="bk-cola">
                            {cola.map(orden => {
                                const sinDueno = !orden.empleadoId
                                const accion = accionSiguiente(orden)

                                return (
                                    <article className="bk-tarea" key={orden.id}>
                                        <div>
                                            <h3>{orden.codigo} · {orden.servicio}</h3>
                                            <p>{orden.bicicleta} · {orden.cliente} · {orden.fechaSolicitud}</p>
                                            {orden.problema && <p className="fst-italic">“{orden.problema}”</p>}
                                        </div>
                                        <div className="bk-tarea-acciones">
                                            <span className={`bk-status ${claseEstado(orden.estado)}`}>
                                                {etiquetaEstado(orden.estado)}
                                            </span>
                                            {sinDueno ? (
                                                <button type="button" className="btn-accent" onClick={() => tomar(orden)}>
                                                    Tomar orden
                                                </button>
                                            ) : (
                                                accion && orden.empleadoId === miEmpleadoId && (
                                                    <button type="button" className="btn-accent" onClick={() => avanzar(orden)}>
                                                        {accion}
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="bk-vacio">¡Todo al día! No tienes órdenes pendientes.</p>
                    )}
                </section>

                <section className="bk-panel">
                    <div className="bk-panel-header">
                        <div>
                            <h2>Alertas de stock</h2>
                            <p>
                                {indicadores.stockBajo
                                    ? `${indicadores.stockBajo} producto(s) por debajo del mínimo`
                                    : "Productos por debajo del mínimo"}
                            </p>
                        </div>
                        <button type="button" className="btn btn-sm btn-outline-dark" onClick={irAInventario}>
                            Inventario
                        </button>
                    </div>

                    {alertasStock.length ? (
                        <ul className="bk-lista">
                            {alertasStock.map(producto => (
                                <li key={producto.id}>
                                    <div>
                                        {producto.nombre}
                                        <small>Mínimo recomendado: {producto.stockMinimo}</small>
                                    </div>
                                    <span className={`bk-status ${producto.stock === 0 ? "cancelada" : "pendiente"}`}>
                                        {producto.stock === 0 ? "Agotado" : `${producto.stock} u.`}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="bk-vacio">El inventario está en orden.</p>
                    )}
                </section>
            </div>
        </>
    )
}

export default ResumenEmpleado
