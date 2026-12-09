
import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import DataTable from "react-data-table-component";

import { listarInventario } from "../services/inventarioService";
import { listarVentas, registrarVenta } from "../services/ventasService";

import { formatearPrecio } from "../utils/formato";
import { opcionesPaginacion } from "../utils/tablaConfig";

function TablaVentas() {
    const [productos, setProductos] = useState([]);
    const [ventas, setVentas] = useState([]);
    const [cantidades, setCantidades] = useState({});
    const [metodoPago, setMetodoPago] = useState("Efectivo");
    const [observaciones, setObservaciones] = useState("");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(async () => {
        try {
            const [listaProductos, listaVentas] = await Promise.all([
                listarInventario(),
                listarVentas()
            ]);

            setProductos(
                listaProductos.filter(p => p.activo && p.stock > 0)
            );

            setVentas(listaVentas);
            setError("");
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const cambiarCantidad = (id, valor) => {
        setCantidades(actual => ({
            ...actual,
            [id]: valor
        }));
    };

    const seleccion = productos
        .map(p => ({
            productoId: p.id,
            cantidad: Number(cantidades[p.id] || 0),
            producto: p
        }))
        .filter(item =>
            Number.isInteger(item.cantidad) && item.cantidad > 0
        );

    const total = seleccion.reduce(
        (suma, item) =>
            suma + Number(item.producto.precio) * item.cantidad,
        0
    );

    const guardarVenta = async (e) => {
        e.preventDefault();

        if (!seleccion.length) {
            setError("Selecciona al menos un producto.");
            return;
        }

        for (const item of seleccion) {
            if (item.cantidad > item.producto.stock) {
                setError(
                    `Existencias insuficientes de ${item.producto.nombre}.`
                );
                return;
            }
        }

        setGuardando(true);
        setError("");

        try {
            const resultado = await registrarVenta({
                clienteId: null,
                metodoPago,
                observaciones: observaciones.trim() || null,
                productos: seleccion.map(({ productoId, cantidad }) => ({
                    productoId,
                    cantidad
                }))
            });

            setCantidades({});
            setObservaciones("");

            await cargar();

            await Swal.fire({
                icon: "success",
                title: "Venta registrada",
                text: `Total: ${formatearPrecio(
                    resultado.venta?.total ?? total
                )}`,
                confirmButtonColor: "#1b2430"
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    };

    const columnas = [
        {
            name: "N.º",
            selector: fila => fila.id,
            sortable: true
        },
        {
            name: "Fecha",
            selector: fila => fila.fecha,
            sortable: true
        },
        {
            name: "Método de pago",
            selector: fila => fila.metodoPago
        },
        {
            name: "Total",
            selector: fila => fila.total,
            format: fila => formatearPrecio(fila.total),
            sortable: true
        }
    ];

    if (cargando) {
        return (
            <section className="bk-panel">
                <p className="bk-vacio">Cargando ventas...</p>
            </section>
        );
    }

    return (
        <section className="bk-panel">
            <h2 className="mb-1">Ventas presenciales</h2>

            <p className="text-secondary">
                Registra ventas y descuenta automáticamente las existencias.
            </p>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            <form onSubmit={guardarVenta} className="card p-3 mb-4">
                <div className="row g-3">
                    <div className="col-md-4">
                        <label className="form-label">
                            Método de pago
                        </label>

                        <select
                            className="form-select"
                            value={metodoPago}
                            onChange={e => setMetodoPago(e.target.value)}
                        >
                            <option value="Efectivo">Efectivo</option>
                            <option value="Tarjeta">Tarjeta</option>
                            <option value="Transferencia">
                                Transferencia
                            </option>
                        </select>
                    </div>

                    <div className="col-md-8">
                        <label className="form-label">
                            Observaciones
                        </label>

                        <input
                            className="form-control"
                            maxLength="250"
                            value={observaciones}
                            onChange={e => setObservaciones(e.target.value)}
                            placeholder="Detalle de la venta"
                        />
                    </div>
                </div>

                <div className="table-responsive mt-3">
                    <table className="table align-middle">
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th>Precio</th>
                                <th>Disponible</th>
                                <th>Cantidad</th>
                            </tr>
                        </thead>

                        <tbody>
                            {productos.map(p => (
                                <tr key={p.id}>
                                    <td>
                                        {p.nombre}
                                        <small className="d-block text-secondary">
                                            {p.categoria}
                                        </small>
                                    </td>

                                    <td>{formatearPrecio(p.precio)}</td>
                                    <td>{p.stock}</td>

                                    <td>
                                        <input
                                            type="number"
                                            className="form-control"
                                            min="0"
                                            max={p.stock}
                                            step="1"
                                            value={cantidades[p.id] ?? ""}
                                            onChange={e =>
                                                cambiarCantidad(
                                                    p.id,
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </td>
                                </tr>
                            ))}

                            {!productos.length && (
                                <tr>
                                    <td colSpan="4" className="text-center">
                                        No hay productos con existencias.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <strong className="fs-5">
                        Total: {formatearPrecio(total)}
                    </strong>

                    <button
                        className="btn btn-success"
                        type="submit"
                        disabled={guardando || !seleccion.length}
                    >
                        {guardando
                            ? "Registrando..."
                            : "Registrar venta"}
                    </button>
                </div>

                <small className="text-secondary mt-2">
                    Venta presencial sin asociar cliente registrado.
                </small>
            </form>

            <h3 className="h5 mt-4">Ventas registradas</h3>

            <DataTable
                columns={columnas}
                data={ventas}
                pagination
                paginationComponentOptions={opcionesPaginacion}
                responsive
                striped
                noDataComponent="Todavía no hay ventas registradas"
            />

            <button
                className="btn btn-outline-dark btn-sm mt-3"
                onClick={() => {
                    setCargando(true);
                    cargar();
                }}
            >
                Actualizar información
            </button>
        </section>
    );
}

export default TablaVentas;
