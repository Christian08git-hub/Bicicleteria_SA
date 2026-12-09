import { useCallback, useEffect, useState } from 'react';
import DataTable from 'react-data-table-component';
import Swal from 'sweetalert2';

import { listarInventario } from '../services/inventarioService';
import { listarProveedoresActivos } from '../services/proveedoresService';
import {
  listarSuministros,
  crearSuministro,
  obtenerSuministro,
} from '../services/suministrosService';

import { formatearPrecio } from '../utils/formato';
import { opcionesPaginacion } from '../utils/tablaConfig';

const nuevoProducto = () => ({
  productoId: '',
  cantidad: 1,
  costoUnitario: '',
});

function TablaSuministros() {
  const [suministros, setSuministros] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [productos, setProductos] = useState([]);

  const [proveedorId, setProveedorId] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [detalles, setDetalles] = useState([nuevoProducto()]);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setError('');

      const [listaSuministros, listaProveedores, listaProductos] =
        await Promise.all([
          listarSuministros(),
          listarProveedoresActivos(),
          listarInventario(),
        ]);

      setSuministros(listaSuministros);
      setProveedores(listaProveedores);
      setProductos(listaProductos.filter((producto) => producto.activo));
    } catch (err) {
      setError(err.message || 'No se pudo cargar la información.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarDetalle = (indice, campo, valor) => {
    setDetalles((actuales) =>
      actuales.map((detalle, i) =>
        i === indice ? { ...detalle, [campo]: valor } : detalle,
      ),
    );
  };

  const agregarDetalle = () => {
    setDetalles((actuales) => [...actuales, nuevoProducto()]);
  };

  const quitarDetalle = (indice) => {
    setDetalles((actuales) =>
      actuales.length === 1
        ? actuales
        : actuales.filter((_, i) => i !== indice),
    );
  };

  const reiniciarFormulario = () => {
    setProveedorId('');
    setObservaciones('');
    setDetalles([nuevoProducto()]);
    setMostrarFormulario(false);
  };

  const guardar = async (e) => {
    e.preventDefault();

    if (!proveedorId) {
      Swal.fire('Selecciona un proveedor', '', 'warning');
      return;
    }

    const ids = detalles.map((detalle) => Number(detalle.productoId));

    if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
      Swal.fire(
        'Revisa los productos',
        'Selecciona un producto diferente en cada fila.',
        'warning',
      );
      return;
    }
    const datosInvalidos = detalles.some((detalle) => {
      const cantidad = Number(detalle.cantidad);
      const costo = Number(detalle.costoUnitario);

      return (
        detalle.cantidad === '' ||
        !Number.isInteger(cantidad) ||
        cantidad <= 0 ||
        detalle.costoUnitario === '' ||
        !Number.isFinite(costo) ||
        costo < 0
      );
    });

    if (datosInvalidos) {
      Swal.fire(
        'Datos incompletos',
        'Verifica las cantidades y los costos unitarios.',
        'warning',
      );
      return;
    }

    const productosEnviar = detalles.map((detalle) => ({
      productoId: Number(detalle.productoId),
      cantidad: Number(detalle.cantidad),
      costoUnitario: Number(detalle.costoUnitario),
    }));

    if (
      productosEnviar.some(
        (item) =>
          !Number.isInteger(item.cantidad) ||
          item.cantidad <= 0 ||
          !Number.isFinite(item.costoUnitario) ||
          item.costoUnitario < 0 ||
          detalleVacio(item.costoUnitario),
      )
    ) {
      Swal.fire(
        'Datos incompletos',
        'Verifica las cantidades y los costos unitarios.',
        'warning',
      );
      return;
    }

    try {
      await crearSuministro({
        proveedorId: Number(proveedorId),
        observaciones: observaciones.trim() || null,
        productos: productosEnviar,
      });

      reiniciarFormulario();
      await cargar();

      Swal.fire({
        icon: 'success',
        title: 'Suministro registrado',
        text: 'Las existencias del inventario fueron actualizadas.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire('No se pudo registrar', err.message, 'error');
    }
  };

  const verDetalle = async (fila) => {
    try {
      const suministro = await obtenerSuministro(fila.id);

      const lineas = suministro.productos.map(
        (item) =>
          `${item.producto}: ${item.cantidad} unidades × ${formatearPrecio(item.costoUnitario)} = ${formatearPrecio(item.subtotal)}`,
      );

      await Swal.fire({
        title: `Suministro #${suministro.id}`,
        text: [
          `Proveedor: ${suministro.proveedor}`,
          `Fecha: ${new Date(suministro.fecha).toLocaleString()}`,
          '',
          ...lineas,
          '',
          `Observaciones: ${suministro.observaciones || 'Sin observaciones'}`,
        ].join('\n'),
        confirmButtonText: 'Cerrar',
      });
    } catch (err) {
      Swal.fire('No se pudo consultar', err.message, 'error');
    }
  };

  const columnas = [
    {
      name: 'N.º',
      selector: (fila) => fila.id,
      sortable: true,
      width: '80px',
    },
    {
      name: 'Proveedor',
      selector: (fila) => fila.proveedor,
      sortable: true,
      grow: 2,
    },
    {
      name: 'Fecha',
      selector: (fila) => new Date(fila.fecha).toLocaleDateString(),
      sortable: true,
    },
    {
      name: 'Productos',
      selector: (fila) => fila.totalProductos,
      sortable: true,
    },
    {
      name: 'Unidades',
      selector: (fila) => fila.totalUnidades,
      sortable: true,
    },
    {
      name: 'Costo total',
      selector: (fila) => fila.costoTotal,
      format: (fila) => formatearPrecio(fila.costoTotal),
      sortable: true,
    },
    {
      name: 'Detalle',
      cell: (fila) => (
        <button
          type="button"
          className="btn btn-sm btn-outline-dark"
          onClick={() => verDetalle(fila)}
        >
          <i className="bi bi-eye me-1"></i>
          Ver
        </button>
      ),
      ignoreRowClick: true,
    },
  ];

  return (
    <section className="bk-panel">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
        <div>
          <h2 className="mb-1">Suministros</h2>
          <p className="text-secondary mb-0">
            Registra las entradas de productos provenientes de proveedores.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-success"
          onClick={() => setMostrarFormulario((actual) => !actual)}
        >
          <i className="bi bi-plus-lg me-1"></i>
          Nuevo suministro
        </button>
      </div>

      {mostrarFormulario && (
        <form className="border rounded p-3 mb-4" onSubmit={guardar}>
          <h3 className="h5 mb-3">Registrar entrada de productos</h3>

          <div className="mb-3">
            <label className="form-label" htmlFor="proveedor-suministro">
              Proveedor
            </label>
            <select
              id="proveedor-suministro"
              className="form-select"
              value={proveedorId}
              onChange={(e) => setProveedorId(e.target.value)}
              required
            >
              <option value="">Selecciona un proveedor</option>
              {proveedores.map((proveedor) => (
                <option key={proveedor.id} value={proveedor.id}>
                  {proveedor.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label">Productos recibidos</label>

            {detalles.map((detalle, indice) => (
              <div className="row g-2 align-items-end mb-3" key={indice}>
                <div className="col-12 col-lg-5">
                  <label className="form-label">Producto</label>
                  <select
                    className="form-select"
                    value={detalle.productoId}
                    onChange={(e) =>
                      cambiarDetalle(indice, 'productoId', e.target.value)
                    }
                    required
                  >
                    <option value="">Selecciona un producto</option>
                    {productos.map((producto) => (
                      <option
                        key={producto.id}
                        value={producto.id}
                        disabled={detalles.some(
                          (otro, i) =>
                            i !== indice &&
                            Number(otro.productoId) === producto.id,
                        )}
                      >
                        {producto.nombre} · Stock: {producto.stock}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-6 col-lg-2">
                  <label className="form-label">Cantidad</label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    step="1"
                    value={detalle.cantidad}
                    onChange={(e) =>
                      cambiarDetalle(indice, 'cantidad', e.target.value)
                    }
                    required
                  />
                </div>

                <div className="col-6 col-lg-3">
                  <label className="form-label">Costo unitario</label>
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    step="0.01"
                    value={detalle.costoUnitario}
                    onChange={(e) =>
                      cambiarDetalle(indice, 'costoUnitario', e.target.value)
                    }
                    required
                  />
                </div>

                <div className="col-12 col-lg-2">
                  <button
                    type="button"
                    className="btn btn-outline-danger w-100"
                    disabled={detalles.length === 1}
                    onClick={() => quitarDetalle(indice)}
                  >
                    <i className="bi bi-trash me-1"></i>
                    Quitar
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline-dark btn-sm mb-3"
            onClick={agregarDetalle}
          >
            <i className="bi bi-plus-lg me-1"></i>
            Agregar otro producto
          </button>

          <div className="mb-3">
            <label className="form-label" htmlFor="observaciones-suministro">
              Observaciones
            </label>
            <textarea
              id="observaciones-suministro"
              className="form-control"
              rows="2"
              maxLength="250"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Información adicional de la recepción"
            ></textarea>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <button type="submit" className="btn btn-success">
              <i className="bi bi-check-lg me-1"></i>
              Registrar suministro
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={reiniciarFormulario}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <DataTable
        columns={columnas}
        data={suministros}
        pagination
        paginationComponentOptions={opcionesPaginacion}
        highlightOnHover
        striped
        responsive
        progressPending={cargando}
        progressComponent={<p className="py-4">Consultando suministros...</p>}
        noDataComponent="Todavía no hay suministros registrados."
      />
    </section>
  );
}

// Evita aceptar un campo de costo vacío convertido a cero.
function detalleVacio(valor) {
  return valor === null || valor === undefined;
}

export default TablaSuministros;
