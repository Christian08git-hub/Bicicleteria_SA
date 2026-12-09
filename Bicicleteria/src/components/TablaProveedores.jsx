import { useCallback, useEffect, useState } from 'react';
import DataTable from 'react-data-table-component';
import Swal from 'sweetalert2';

import {
  listarProveedores,
  crearProveedor,
  actualizarProveedor,
  cambiarEstadoProveedor,
} from '../services/proveedoresService';

import FormularioProveedor from './FormularioProveedor';
import { opcionesPaginacion } from '../utils/tablaConfig';

function TablaProveedores() {
  const [proveedores, setProveedores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [proveedorEditar, setProveedorEditar] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarProveedores = useCallback(async () => {
    try {
      setError('');
      const datos = await listarProveedores(busqueda);
      setProveedores(datos);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los proveedores.');
    } finally {
      setCargando(false);
    }
  }, [busqueda]);

  useEffect(() => {
    cargarProveedores();
  }, [cargarProveedores]);

  const guardarProveedor = async (datos) => {
    if (proveedorEditar) {
      await actualizarProveedor(proveedorEditar.id, datos);
    } else {
      await crearProveedor(datos);
    }

    setMostrarFormulario(false);
    setProveedorEditar(null);

    await cargarProveedores();

    Swal.fire({
      icon: 'success',
      title: proveedorEditar ? 'Proveedor actualizado' : 'Proveedor registrado',
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const editar = (proveedor) => {
    setProveedorEditar(proveedor);
    setMostrarFormulario(true);
  };

  const nuevo = () => {
    setProveedorEditar(null);
    setMostrarFormulario(true);
  };

  const cambiarEstado = async (proveedor) => {
    const nuevoEstado = !proveedor.activo;

    const confirmacion = await Swal.fire({
      title: nuevoEstado ? '¿Habilitar proveedor?' : '¿Inhabilitar proveedor?',
      text: nuevoEstado
        ? 'Podrá volver a seleccionarse para nuevos registros.'
        : `Tiene ${proveedor.productosAsociados} productos asociados y ${proveedor.totalSuministros} suministros registrados. Sus relaciones históricas se conservarán.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Continuar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await cambiarEstadoProveedor(proveedor.id, nuevoEstado);
      await cargarProveedores();

      Swal.fire({
        icon: 'success',
        title: nuevoEstado ? 'Proveedor habilitado' : 'Proveedor inhabilitado',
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
      name: 'Proveedor',
      selector: (fila) => fila.nombre,
      sortable: true,
      grow: 1.4,
    },
    {
      name: 'Teléfono',
      selector: (fila) => fila.telefono || '—',
    },
    {
      name: 'Correo',
      selector: (fila) => fila.correo || '—',
      grow: 1.5,
    },
    {
      name: 'Dirección',
      selector: (fila) => fila.direccion || '—',
      grow: 1.3,
    },
    {
      name: 'Productos',
      selector: (fila) => fila.productosAsociados,
      sortable: true,
      width: '100px',
    },
    {
      name: 'Suministros',
      selector: (fila) => fila.totalSuministros,
      sortable: true,
      width: '110px',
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
            title="Editar proveedor"
            onClick={() => editar(fila)}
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
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
        <div>
          <h2 className="mb-1">Proveedores</h2>
          <p className="text-secondary mb-0">
            Administra los proveedores y consulta sus relaciones con el
            inventario.
          </p>
        </div>

        <button type="button" className="btn btn-success" onClick={nuevo}>
          <i className="bi bi-plus-lg me-1"></i>
          Nuevo proveedor
        </button>
      </div>

      {mostrarFormulario && (
        <div className="border rounded p-3 mb-4">
          <FormularioProveedor
            proveedor={proveedorEditar}
            guardar={guardarProveedor}
            cancelar={() => {
              setMostrarFormulario(false);
              setProveedorEditar(null);
            }}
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
            cargarProveedores();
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
        data={proveedores}
        pagination
        paginationComponentOptions={opcionesPaginacion}
        highlightOnHover
        striped
        responsive
        progressPending={cargando}
        progressComponent={<p className="py-4">Consultando proveedores...</p>}
        noDataComponent="Aún no hay proveedores registrados"
      />
    </section>
  );
}

export default TablaProveedores;
