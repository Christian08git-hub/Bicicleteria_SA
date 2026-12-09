import { useCallback, useEffect, useState } from "react"
import Swal from "sweetalert2"
import DataTable from "react-data-table-component"
import { listarInventario, fijarStock } from "../services/inventarioService"
import { formatearPrecio } from "../utils/formato"
import { opcionesPaginacion } from "../utils/tablaConfig"

const COLOR = "#1b2430"

function estadoStock(producto) {
    if (producto.agotado) return { texto: "Agotado", clase: "cancelada" }
    if (producto.stockBajo) return { texto: "Stock bajo", clase: "pendiente" }
    return { texto: "Disponible", clase: "lista" }
}

// El personal consulta el inventario y ajusta las unidades; no crea ni elimina productos.
function TablaInventario() {
    const [productos, setProductos] = useState([])
    const [cargando, setCargando] = useState(true)
    const [errorCarga, setErrorCarga] = useState("")
    const [busqueda, setBusqueda] = useState("")
    const [soloAlertas, setSoloAlertas] = useState(false)

    const cargar = useCallback(async () => {
        try {
            setProductos(await listarInventario())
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

    const ajustarStock = async (producto) => {
        const resultado = await Swal.fire({
            title: "Ajustar stock",
            text: `${producto.nombre} · mínimo ${producto.stockMinimo}`,
            input: "number",
            inputLabel: "Unidades contadas en bodega",
            inputValue: producto.stock,
            inputAttributes: { min: 0, step: 1 },
            showCancelButton: true,
            confirmButtonText: "Guardar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: COLOR,
            inputValidator: (valor) => {
                const numero = Number(valor)
                if (valor === "" || !Number.isInteger(numero) || numero < 0) {
                    return "Ingresa un número entero mayor o igual a 0"
                }
            }
        })

        if (!resultado.isConfirmed) return

        try {
            await fijarStock(producto.id, Number(resultado.value))
            await cargar()
            Swal.fire({ icon: "success", title: "Stock actualizado", timer: 1500, showConfirmButton: false })
        } catch (error) {
            Swal.fire({ icon: "error", title: "No se pudo actualizar", text: error.message, confirmButtonColor: COLOR })
        }
    }

    const columnas = [
        { name: "ID", selector: fila => fila.id, sortable: true, width: "70px" },
        { name: "Producto", selector: fila => fila.nombre, sortable: true, grow: 2 },
        { name: "Categoría", selector: fila => fila.categoria, sortable: true },
        {
            name: "Precio",
            selector: fila => fila.precio,
            format: fila => formatearPrecio(fila.precio),
            sortable: true
        },
        {
            name: "Stock",
            selector: fila => fila.stock,
            sortable: true,
            cell: fila => (
                <span className={fila.stockBajo ? "text-danger fw-bold" : ""}>
                    {fila.stock}
                    <small className="text-secondary fw-normal"> / mín. {fila.stockMinimo}</small>
                    {fila.stockBajo && !fila.agotado && (
                        <i className="bi bi-exclamation-triangle ms-1" title="Stock bajo"></i>
                    )}
                </span>
            )
        },
        {
            name: "Estado",
            selector: fila => estadoStock(fila).texto,
            sortable: true,
            cell: fila => {
                const estado = estadoStock(fila)
                return <span className={`bk-status ${estado.clase}`}>{estado.texto}</span>
            }
        },
        {
            name: "Acciones",
            minWidth: "170px",
            cell: fila => (
                <button className="btn btn-sm btn-outline-dark" onClick={() => ajustarStock(fila)}>
                    <i className="bi bi-box-seam me-1"></i> Ajustar stock
                </button>
            )
        }
    ]

    const texto = busqueda.toLowerCase()
    const visibles = productos
        .filter(producto => !soloAlertas || producto.stockBajo)
        .filter(producto =>
            producto.nombre.toLowerCase().includes(texto) ||
            producto.categoria.toLowerCase().includes(texto) ||
            estadoStock(producto).texto.toLowerCase().includes(texto)
        )

    return (
        <section className="bk-panel">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div>
                    <h2 className="mb-1">Inventario</h2>
                    <p className="text-secondary mb-0">Consulta el inventario y ajusta las unidades en stock</p>
                </div>
            </div>

            {cargando ? (
                <p className="bk-vacio">Cargando inventario...</p>
            ) : errorCarga ? (
                <div className="text-center">
                    <p className="bk-vacio text-danger">{errorCarga}</p>
                    <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => { setCargando(true); cargar() }}>
                        Reintentar
                    </button>
                </div>
            ) : (
                <>
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                        <div className="form-check mb-0">
                            <input
                                id="solo-alertas"
                                type="checkbox"
                                className="form-check-input"
                                checked={soloAlertas}
                                onChange={e => setSoloAlertas(e.target.checked)}
                            />
                            <label htmlFor="solo-alertas" className="form-check-label">Solo productos con stock bajo</label>
                        </div>

                        <div className="input-group w-100" style={{ maxWidth: "400px" }}>
                            <span className="input-group-text">
                                <i className="bi bi-search" aria-hidden="true"></i>
                            </span>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Buscar por nombre, categoría o estado"
                                value={busqueda}
                                onChange={e => setBusqueda(e.target.value)}
                            />
                        </div>
                    </div>

                    <DataTable
                        columns={columnas}
                        data={visibles}
                        pagination
                        paginationComponentOptions={opcionesPaginacion}
                        highlightOnHover
                        striped
                        responsive
                        noDataComponent="No hay productos para mostrar"
                    />
                </>
            )}
        </section>
    )
}

export default TablaInventario
