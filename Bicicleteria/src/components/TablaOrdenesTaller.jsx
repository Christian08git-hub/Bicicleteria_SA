import { useCallback, useEffect, useState } from "react"
import Swal from "sweetalert2"
import DataTable from "react-data-table-component"
import { createRoot } from "react-dom/client"
import FormularioOrdenTaller from "./FormularioOrdenTaller"
import {
    listarOrdenes,
    obtenerCatalogosOrden,
    crearOrden,
    actualizarOrden,
    cancelarOrden
} from "../services/ordenesService"
import { ejecutarAvance, ejecutarTomar } from "../utils/avanceOrden"
import { accionSiguiente, claseEstado, estadosTaller, etiquetaEstado, FINALES } from "../utils/estadosTaller"
import { formatearPrecio } from "../utils/formato"
import { opcionesPaginacion } from "../utils/tablaConfig"

const COLOR = "#1b2430"

/**
 * Órdenes de taller para el personal.
 *  - empleado: ve todas, crea, edita, toma las que no tienen mecánico y avanza las suyas.
 *  - administrador: además asigna a cualquier mecánico y opera cualquier orden.
 */
function TablaOrdenesTaller({ rol = "empleado" }) {
    const esAdmin = rol === "administrador"

    const [ordenes, setOrdenes] = useState([])
    const [catalogos, setCatalogos] = useState(null)
    const [cargando, setCargando] = useState(true)
    const [errorCarga, setErrorCarga] = useState("")
    const [busqueda, setBusqueda] = useState("")
    const [filtroEstado, setFiltroEstado] = useState("Todos")
    const [soloMias, setSoloMias] = useState(false)

    const cargar = useCallback(async () => {
        try {
            const [lista, datosCatalogos] = await Promise.all([listarOrdenes(), obtenerCatalogosOrden()])
            setOrdenes(lista)
            setCatalogos(datosCatalogos)
            setErrorCarga("")
        } catch (error) {
            setErrorCarga(error.message)
        } finally {
            setCargando(false)
        }
    }, [])

    useEffect(() => {
        cargar()
    }, [cargar])

    // Para un empleado, el catálogo de mecánicos contiene solo su propia ficha.
    const miEmpleadoId = !esAdmin ? catalogos?.mecanicos?.[0]?.id ?? null : null

    const esAjena = (orden) => !esAdmin && orden.empleadoId !== null && orden.empleadoId !== miEmpleadoId
    const esFinal = (orden) => FINALES.includes(orden.estado)

    const abrirFormulario = async (orden = null) => {
        const contenedor = document.createElement("div")
        const raiz = createRoot(contenedor)

        raiz.render(
            <FormularioOrdenTaller
                orden={orden}
                rol={rol}
                catalogos={catalogos}
                guardar={async (datos) => {
                    if (orden) {
                        await actualizarOrden(orden.id, datos)
                    } else {
                        await crearOrden(datos)
                    }
                    Swal.close()
                    await cargar()
                    Swal.fire({
                        icon: "success",
                        title: orden ? "Orden actualizada" : "Orden creada",
                        timer: 1800,
                        showConfirmButton: false
                    })
                }}
                cancelar={() => Swal.close()}
            />
        )

        await Swal.fire({
            title: orden ? `Editar ${orden.codigo}` : "Nueva orden de taller",
            html: contenedor,
            width: 600,
            showConfirmButton: false,
            didClose: () => raiz.unmount()
        })
    }

    const cancelar = async (orden) => {
        const resultado = await Swal.fire({
            title: "¿Cancelar la orden?",
            text: `Se cancelará ${orden.codigo} (${orden.servicio})`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, cancelar",
            cancelButtonText: "Volver",
            confirmButtonColor: "#dc3545"
        })
        if (!resultado.isConfirmed) return

        try {
            await cancelarOrden(orden.id)
            await cargar()
        } catch (error) {
            Swal.fire({ icon: "error", title: "No se pudo cancelar", text: error.message, confirmButtonColor: COLOR })
        }
    }

    const avanzar = async (orden) => {
        if (await ejecutarAvance(orden)) cargar()
    }

    const tomar = async (orden) => {
        if (await ejecutarTomar(orden)) cargar()
    }

    const columnas = [
        { name: "Código", selector: fila => fila.codigo, sortable: true, width: "100px" },
        { name: "Bicicleta", selector: fila => fila.bicicleta, sortable: true, grow: 1.4 },
        { name: "Servicio", selector: fila => fila.servicio, sortable: true, grow: 1.2 },
        { name: "Cliente", selector: fila => fila.cliente, sortable: true, grow: 1.2 },
        {
            name: "Costo",
            selector: fila => fila.costoEstimado ?? -1,
            format: fila => fila.costoEstimado === null ? "Por definir" : formatearPrecio(fila.costoEstimado),
            sortable: true
        },
        { name: "Solicitada", selector: fila => fila.fechaSolicitud, sortable: true, minWidth: "150px" },
        {
            name: "Mecánico",
            selector: fila => fila.empleado ?? "",
            format: fila => fila.empleado ?? "Sin asignar",
            sortable: true
        },
        {
            name: "Estado",
            selector: fila => fila.estado,
            sortable: true,
            minWidth: "180px",
            cell: fila => (
                <span className={`bk-status ${claseEstado(fila.estado)}`}>{etiquetaEstado(fila.estado)}</span>
            )
        },
        {
            name: "Acciones",
            minWidth: "260px",
            cell: fila => {
                const accion = accionSiguiente(fila)
                const ajena = esAjena(fila)
                const sinDueno = fila.empleadoId === null

                return (
                    <div className="d-flex gap-2 flex-wrap py-1">
                        {!esFinal(fila) && !esAdmin && sinDueno && (
                            <button className="btn btn-sm btn-outline-dark" onClick={() => tomar(fila)}>
                                <i className="bi bi-hand-index-thumb me-1"></i>Tomar
                            </button>
                        )}
                        {accion && (
                            <button
                                className="btn btn-sm btn-outline-success"
                                disabled={ajena}
                                title={ajena ? "Asignada a otro mecánico" : accion}
                                onClick={() => avanzar(fila)}
                            >
                                <i className="bi bi-arrow-right-circle me-1"></i>{accion}
                            </button>
                        )}
                        {!esFinal(fila) && (
                            <button
                                className="btn btn-sm btn-outline-primary"
                                title={ajena ? "Asignada a otro mecánico" : "Editar"}
                                disabled={ajena}
                                onClick={() => abrirFormulario(fila)}
                            >
                                <i className="bi bi-pencil-square"></i>
                            </button>
                        )}
                        {!esFinal(fila) && (
                            <button
                                className="btn btn-sm btn-outline-danger"
                                title={ajena ? "Asignada a otro mecánico" : "Cancelar orden"}
                                disabled={ajena}
                                onClick={() => cancelar(fila)}
                            >
                                <i className="bi bi-x-circle"></i>
                            </button>
                        )}
                    </div>
                )
            }
        }
    ]

    const texto = busqueda.toLowerCase()
    const visibles = ordenes
        .filter(orden => !soloMias || orden.empleadoId === miEmpleadoId)
        .filter(orden => filtroEstado === "Todos" || orden.estado === filtroEstado)
        .filter(orden =>
            [orden.codigo, orden.bicicleta, orden.servicio, orden.cliente]
                .some(valor => (valor ?? "").toLowerCase().includes(texto))
        )

    if (cargando) {
        return <p className="bk-vacio">Cargando órdenes de taller...</p>
    }

    if (errorCarga) {
        return (
            <div className="text-center">
                <p className="bk-vacio text-danger">{errorCarga}</p>
                <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => { setCargando(true); cargar() }}>
                    Reintentar
                </button>
            </div>
        )
    }

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
                <div className="d-flex gap-2 flex-wrap align-items-center">
                    <input
                        type="text"
                        className="form-control"
                        style={{ maxWidth: "260px" }}
                        placeholder="Buscar orden..."
                        value={busqueda}
                        onChange={e => setBusqueda(e.target.value)}
                    />
                    <select
                        className="form-select"
                        style={{ maxWidth: "220px" }}
                        value={filtroEstado}
                        onChange={e => setFiltroEstado(e.target.value)}
                        aria-label="Filtrar por estado"
                    >
                        <option value="Todos">Todos los estados</option>
                        {estadosTaller.map(estado => (
                            <option key={estado} value={estado}>{etiquetaEstado(estado)}</option>
                        ))}
                    </select>
                    {!esAdmin && (
                        <div className="form-check mb-0">
                            <input
                                id="solo-mias"
                                type="checkbox"
                                className="form-check-input"
                                checked={soloMias}
                                onChange={e => setSoloMias(e.target.checked)}
                            />
                            <label htmlFor="solo-mias" className="form-check-label">Solo mis órdenes</label>
                        </div>
                    )}
                </div>

                <button className="btn-nuevo" onClick={() => abrirFormulario()}>
                    <i className="bi bi-plus-circle me-2"></i>Nueva orden
                </button>
            </div>

            <DataTable
                columns={columnas}
                data={visibles}
                pagination
                paginationComponentOptions={opcionesPaginacion}
                highlightOnHover
                responsive
                noDataComponent="No se encontraron órdenes"
            />
        </div>
    )
}

export default TablaOrdenesTaller
