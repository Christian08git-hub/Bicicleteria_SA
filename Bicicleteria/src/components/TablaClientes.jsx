import { useCallback, useEffect, useState } from 'react';
import DataTable from 'react-data-table-component';
import Swal from 'sweetalert2';

import {
  listarClientes,
  actualizarCliente,
  cambiarEstadoCliente,
} from '../services/clientesService';

import FormularioCliente from './FormularioCliente';
import { formatearPrecio } from '../utils/formato';
import { opcionesPaginacion } from '../utils/tablaConfig';

function TablaClientes() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [clienteEditar, setClienteEditar] = useState(null);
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

  const guardarCliente = async (datos) => {
    await actualizarCliente(clienteEditar.id, datos);

    setClienteEditar(null);
    await cargarClientes();

    Swal.fire({
      icon: 'success',
      title: 'Cliente actualizado',
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const cambiarEstado = async (cliente) => {
    const nuevoEstado = !cliente.activo;

    const confirmacion = await Swal.fire({
      title: nuevoEstado ? '¿Habilitar cliente?' : '¿Inhabilitar cliente?',
      text: nuevoEstado
        ? 'El cliente podrá volver a utilizar su cuenta.'
        : 'El cliente no podrá iniciar sesión.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Continuar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await cambiarEstadoCliente(cliente.id, nuevoEstado);
      await cargarClientes();

      Swal.fire({
        icon: 'success',
        title: nuevoEstado ? 'Cliente habilitado' : 'Cliente inhabilitado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo cambiar el estado',
        text: err.message,
      });
    }
  };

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
    },
    {
      name: 'Dirección',
      selector: (fila) => fila.direccion || '—',
      grow: 1.3,
    },
    {
      name: 'Órdenes',
      selector: (fila) => fila.totalOrdenes,
      sortable: true,
      width: '90px',
    },
    {
      name: 'Valor taller',
      selector: (fila) => fila.totalTaller,
      format: (fila) => formatearPrecio(fila.totalTaller),
      sortable: true,
      right: true,
    },
    {
      name: 'Estado',
      cell: (fila) => (
        <span
          className={`badge ${fila.activo ? 'text-bg-success' : 'text-bg-secondary'}`}
        >
          {fila.activo ? 'Activo' : 'Inhabilitado'}
        </span>
      ),
      width: '120px',
    },
    {
      name: 'Acciones',
      cell: (fila) => (
        <div className="d-flex gap-1">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            title="Editar cliente"
            onClick={() => setClienteEditar(fila)}
          >
            <i className="bi bi-pencil"></i>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${fila.activo ? 'btn-outline-danger' : 'btn-outline-success'}`}
            title={fila.activo ? 'Inhabilitar' : 'Habilitar'}
            onClick={() => cambiarEstado(fila)}
          >
            <i
              className={`bi ${fila.activo ? 'bi-person-x' : 'bi-person-check'}`}
            ></i>
          </button>
        </div>
      ),
      ignoreRowClick: true,
      width: '110px',
    },
  ];

  return (
    <section className="bk-panel">
      <div className="mb-3">
        <h2 className="mb-1">Clientes</h2>
        <p className="text-secondary mb-0">
          Consulta y administra las cuentas de los clientes registrados.
        </p>
      </div>

      {clienteEditar && (
        <div className="border rounded p-3 mb-4">
          <FormularioCliente
            cliente={clienteEditar}
            guardar={guardarCliente}
            cancelar={() => setClienteEditar(null)}
          />
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: '400px' }}
          placeholder="Buscar por nombre, correo, teléfono o dirección"
          value={busqueda}
          onChange={(e) => {
            setCargando(true);
            setBusqueda(e.target.value);
          }}
        />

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

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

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
    </section>
  );
}

export default TablaClientes;
