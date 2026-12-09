import { useCallback, useEffect, useState } from 'react';
import DataTable from 'react-data-table-component';
import { listarClientes } from '../services/clientesService';
import { formatearPrecio } from '../utils/formato';
import { opcionesPaginacion } from '../utils/tablaConfig';

function TablaClientes() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarClientes = useCallback(async () => {
    try {
      setError('');
      const datos = await listarClientes(busqueda);
      setClientes(datos);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los clientes.');
    } finally {
      setCargando(false);
    }
  }, [busqueda]);

  useEffect(() => {
    cargarClientes();
  }, [cargarClientes]);

  const columnas = [
    {
      name: 'Cliente',
      selector: (fila) => fila.nombreCompleto,
      sortable: true,
      grow: 1.5,
    },
    {
      name: 'Correo',
      selector: (fila) => fila.correo,
      sortable: true,
      grow: 1.5,
    },
    {
      name: 'Teléfono',
      selector: (fila) => fila.telefono || '—',
      sortable: true,
    },
    {
      name: 'Dirección',
      selector: (fila) => fila.direccion || '—',
      sortable: true,
      grow: 1.3,
    },
    {
      name: 'Órdenes',
      selector: (fila) => fila.totalOrdenes,
      sortable: true,
      width: '100px',
    },
    {
      name: 'Valor estimado de órdenes entregadas',
      selector: (fila) => fila.totalTaller,
      format: (fila) => formatearPrecio(fila.totalTaller),
      sortable: true,
      right: true,
      grow: 1.3,
    },
  ];

  return (
    <section className="bk-panel">
      <div className="mb-3">
        <h2 className="mb-1">Clientes</h2>
        <p className="text-secondary mb-0">
          Personas registradas en la bicicletería.
        </p>
      </div>

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="input-group w-100" style={{ maxWidth: '400px' }}>
          <span className="input-group-text">
            <i className="bi bi-search" aria-hidden="true"></i>
          </span>

          <input
            type="text"
            className="form-control"
            placeholder="Buscar por nombre, correo, teléfono o dirección"
            value={busqueda}
            onChange={(e) => {
              setCargando(true);
              setBusqueda(e.target.value);
            }}
          />
        </div>

        <button
          type="button"
          className="btn btn-outline-dark"
          onClick={() => {
            setCargando(true);
            cargarClientes();
          }}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>
          Actualizar
        </button>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}

          <button
            type="button"
            className="btn btn-sm btn-outline-dark ms-3"
            onClick={() => {
              setCargando(true);
              cargarClientes();
            }}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <DataTable
          columns={columnas}
          data={clientes}
          pagination
          paginationComponentOptions={opcionesPaginacion}
          highlightOnHover
          striped
          responsive
          progressPending={cargando}
          progressComponent={<p className="py-4">Consultando clientes...</p>}
          noDataComponent="Aún no hay clientes registrados"
        />
      )}
    </section>
  );
}

export default TablaClientes;
