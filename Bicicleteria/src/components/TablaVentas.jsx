import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import DataTable from 'react-data-table-component';

import { listarInventario } from '../services/inventarioService';
import { listarVentas, registrarVenta } from '../services/ventasService';
import { apiFetch } from '../services/api';

import { formatearPrecio } from '../utils/formato';
import { opcionesPaginacion } from '../utils/tablaConfig';

function TablaVentas({ soloConsulta = false }) {
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [contexto, setContexto] = useState(null);

  const [cantidades, setCantidades] = useState({});
  const [clienteId, setClienteId] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [observaciones, setObservaciones] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);

    try {
      setError('');

      const solicitudes = [listarVentas()];

      if (!soloConsulta) {
        solicitudes.push(
          listarInventario(),
          apiFetch('/ventas/clientes'),
          apiFetch('/ventas/contexto'),
        );
      }

      const resultados = await Promise.all(solicitudes);

      setVentas(resultados[0] || []);

      if (!soloConsulta) {
        const listaProductos = resultados[1] || [];
        const respuestaClientes = resultados[2];
        const respuestaContexto = resultados[3];

        setProductos(
          listaProductos.filter(
            (producto) => producto.activo && Number(producto.stock) > 0,
          ),
        );

        setClientes(respuestaClientes.clientes || []);
        setContexto(respuestaContexto.contexto || null);
      }
    } catch (err) {
      setError(err.message || 'No se pudo cargar la información de ventas.');
    } finally {
      setCargando(false);
    }
  }, [soloConsulta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarCantidad = (id, valor) => {
    setCantidades((actual) => ({
      ...actual,
      [id]: valor,
    }));
  };

  const seleccion = productos
    .map((producto) => ({
      productoId: producto.id,
      cantidad: Number(cantidades[producto.id] || 0),
      producto,
    }))
    .filter((item) => Number.isInteger(item.cantidad) && item.cantidad > 0);

  const total = seleccion.reduce(
    (suma, item) => suma + Number(item.producto.precio) * item.cantidad,
    0,
  );

  const guardarVenta = async (e) => {
    e.preventDefault();

    if (soloConsulta) {
      return;
    }

    if (!contexto?.empleadoId) {
      setError('No se pudo identificar al empleado responsable de la venta.');
      return;
    }

    if (!seleccion.length) {
      setError('Selecciona al menos un producto.');
      return;
    }

    for (const item of seleccion) {
      if (item.cantidad > Number(item.producto.stock)) {
        setError(`Existencias insuficientes de ${item.producto.nombre}.`);
        return;
      }
    }

    setGuardando(true);
    setError('');

    try {
      const resultado = await registrarVenta({
        clienteId: clienteId ? Number(clienteId) : null,
        metodoPago,
        observaciones: observaciones.trim() || null,
        productos: seleccion.map(({ productoId, cantidad }) => ({
          productoId,
          cantidad,
        })),
      });

      setCantidades({});
      setClienteId('');
      setObservaciones('');
      setMetodoPago('Efectivo');

      await cargar();

      await Swal.fire({
        icon: 'success',
        title: 'Venta registrada',
        html: `
          <p>La venta se registró correctamente.</p>
          <p><strong>Número:</strong> ${resultado.venta?.id ?? '—'}</p>
          <p><strong>Empleado:</strong> ${contexto.nombre}</p>
          <p><strong>ID empleado:</strong> ${contexto.empleadoId}</p>
          <p><strong>Total:</strong> ${formatearPrecio(
            resultado.venta?.total ?? total,
          )}</p>
        `,
        confirmButtonColor: '#1b2430',
      });
    } catch (err) {
      setError(err.message || 'No se pudo registrar la venta.');
    } finally {
      setGuardando(false);
    }
  };

  const columnas = [
    {
      name: 'N.º',
      selector: (fila) => fila.id,
      sortable: true,
      width: '75px',
    },
    {
      name: 'Fecha',
      selector: (fila) => fila.fecha,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Cliente',
      cell: (fila) => (
        <div>
          <div>{fila.cliente || 'Cliente ocasional'}</div>
          <small className="text-secondary">
            {fila.clienteId
              ? `ID cliente: ${fila.clienteId}`
              : 'Sin cliente registrado'}
          </small>
        </div>
      ),
      sortable: true,
    },
    {
      name: 'Empleado responsable',
      cell: (fila) => (
        <div>
          <div>{fila.empleado || 'Sin información'}</div>
          <small className="text-secondary">
            {fila.empleadoId
              ? `ID empleado: ${fila.empleadoId}`
              : 'Sin empleado asociado'}
          </small>
        </div>
      ),
      sortable: true,
    },
    {
      name: 'Método de pago',
      selector: (fila) => fila.metodoPago,
    },
    {
      name: 'Total',
      selector: (fila) => Number(fila.total),
      format: (fila) => formatearPrecio(fila.total),
      sortable: true,
    },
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
      <h2 className="mb-1">
        {soloConsulta ? 'Historial de ventas' : 'Ventas presenciales'}
      </h2>

      <p className="text-secondary">
        {soloConsulta
          ? 'Consulta las ventas registradas y sus responsables.'
          : 'Registra las ventas realizadas en el establecimiento.'}
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!soloConsulta && (
        <form onSubmit={guardarVenta} className="card p-3 mb-4">
          <h3 className="h5 mb-3">Registrar una venta</h3>

          <div className="row g-3">
            <div className="col-md-6">
              <label htmlFor="clienteVenta" className="form-label">
                Cliente
              </label>

              <select
                id="clienteVenta"
                className="form-select"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                <option value="">Cliente ocasional (sin registro)</option>

                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nombreCompleto ||
                      `${cliente.nombre || ''} ${cliente.apellido || ''}`.trim()}
                    {' — ID: '}
                    {cliente.id}
                  </option>
                ))}
              </select>

              <small className="text-secondary">
                Puedes asociar un cliente registrado o dejarlo como ocasional.
              </small>
            </div>

            <div className="col-md-6">
              <label className="form-label">Empleado responsable</label>

              <div className="form-control bg-light">
                {contexto
                  ? `${contexto.nombre} — ID empleado: ${contexto.empleadoId}`
                  : 'Consultando empleado...'}
              </div>

              <small className="text-secondary">
                Se obtiene automáticamente de tu sesión.
              </small>
            </div>

            <div className="col-md-4">
              <label htmlFor="metodoPago" className="form-label">
                Método de pago
              </label>

              <select
                id="metodoPago"
                className="form-select"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>
            </div>

            <div className="col-md-8">
              <label htmlFor="observacionesVenta" className="form-label">
                Observaciones
              </label>

              <input
                id="observacionesVenta"
                className="form-control"
                maxLength="250"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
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
                {productos.map((producto) => (
                  <tr key={producto.id}>
                    <td>
                      {producto.nombre}
                      <small className="d-block text-secondary">
                        {producto.categoria}
                      </small>
                    </td>

                    <td>{formatearPrecio(producto.precio)}</td>
                    <td>{producto.stock}</td>

                    <td>
                      <input
                        type="number"
                        className="form-control"
                        min="0"
                        max={producto.stock}
                        step="1"
                        value={cantidades[producto.id] ?? ''}
                        onChange={(e) =>
                          cambiarCantidad(producto.id, e.target.value)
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
            <strong className="fs-5">Total: {formatearPrecio(total)}</strong>

            <button
              className="btn btn-success"
              type="submit"
              disabled={guardando || !seleccion.length || !contexto?.empleadoId}
            >
              {guardando ? 'Registrando...' : 'Registrar venta'}
            </button>
          </div>

          <small className="text-secondary mt-2">
            El precio y el total definitivos se verifican en el servidor. El
            inventario se descuenta al confirmar la venta.
          </small>
        </form>
      )}

      <h3 className="h5 mt-4">
        {soloConsulta ? 'Ventas registradas' : 'Historial de mis ventas'}
      </h3>

      <DataTable
        columns={columnas}
        data={ventas}
        pagination
        paginationComponentOptions={opcionesPaginacion}
        responsive
        striped
        highlightOnHover
        noDataComponent="Todavía no hay ventas registradas"
      />

      <button
        type="button"
        className="btn btn-outline-dark btn-sm mt-3"
        onClick={cargar}
        disabled={cargando}
      >
        Actualizar información
      </button>
    </section>
  );
}

export default TablaVentas;
