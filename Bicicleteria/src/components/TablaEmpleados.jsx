import { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import DataTable from 'react-data-table-component';
import FormularioEmpleado from './FormularioEmpleado';
import {
  listarEmpleados,
  listarCargos,
  obtenerEmpleado,
  crearEmpleado,
  actualizarEmpleado,
  cambiarEstadoEmpleado,
} from '../services/empleadosService';
import { opcionesPaginacion } from '../utils/tablaConfig';

const nombreCompleto = (empleado) => `${empleado.nombre} ${empleado.apellido}`;

function TablaEmpleados() {
  const [empleados, setEmpleados] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [empleadoEditando, setEmpleadoEditando] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [lista, listaCargos] = await Promise.all([
        listarEmpleados(),
        listarCargos(),
      ]);
      setEmpleados(lista);
      setCargos(listaCargos);
      setErrorCarga('');
    } catch (error) {
      setErrorCarga(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde la API
    cargar();
  }, [cargar]);

  const mostrarError = (error) =>
    Swal.fire({
      icon: 'error',
      title: 'No se pudo completar',
      text: error.message,
      confirmButtonColor: '#d9560f',
    });

  const abrirFormulario = (empleado = null) => {
    setDetalle(null);
    setEmpleadoEditando(empleado);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setEmpleadoEditando(null);
  };

  const verDetalle = async (empleado) => {
    try {
      const datos = await obtenerEmpleado(empleado.id);
      cerrarFormulario();
      setDetalle(datos);
    } catch (error) {
      mostrarError(error);
    }
  };

  // Devuelve un mensaje de error para el formulario, o nada si se guardó.
  const guardarEmpleado = async (datos) => {
    try {
      if (empleadoEditando) {
        await actualizarEmpleado(empleadoEditando.id, datos);
      } else {
        await crearEmpleado(datos);
      }
    } catch (error) {
      return error.message;
    }

    Swal.fire({
      title: empleadoEditando ? 'Empleado actualizado' : 'Empleado registrado',
      icon: 'success',
      timer: 1800,
      showConfirmButton: false,
    });
    cerrarFormulario();
    await cargar();
  };

  const alternarEstado = async (empleado) => {
    const habilitar = !empleado.activo;
    const resultado = await Swal.fire({
      title: habilitar ? '¿Habilitar empleado?' : '¿Inhabilitar empleado?',
      text: habilitar
        ? `${nombreCompleto(empleado)} podrá volver a ingresar.`
        : `${nombreCompleto(empleado)} no podrá ingresar. Su registro se conserva.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: habilitar ? 'Sí, habilitar' : 'Sí, inhabilitar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: habilitar ? '#1b2430' : '#dc3545',
    });

    if (!resultado.isConfirmed) return;

    try {
      await cambiarEstadoEmpleado(empleado.id, habilitar);
      setDetalle(null);
      await cargar();
    } catch (error) {
      mostrarError(error);
    }
  };

  const insignia = (activo) => (
    <span className={`bk-status ${activo ? 'lista' : 'cancelada'}`}>
      {activo ? 'Activo' : 'Inhabilitado'}
    </span>
  );

  const columnas = [
    { name: 'Nombre', selector: nombreCompleto, sortable: true, grow: 1.3 },
    {
      name: 'Correo',
      selector: (fila) => fila.correo,
      sortable: true,
      grow: 1.5,
    },
    {
      name: 'Cargo',
      selector: (fila) => fila.cargo || 'Sin asignar',
      sortable: true,
    },
    {
      name: 'Estado',
      selector: (fila) => fila.activo,
      sortable: true,
      cell: (fila) => insignia(fila.activo),
    },
    {
      name: 'Acciones',
      minWidth: '150px',
      cell: (fila) => (
        <div className="d-flex gap-2">
          <button
            className="btn btn-sm btn-outline-dark"
            title="Ver detalles"
            onClick={() => verDetalle(fila)}
          >
            <i className="bi bi-eye"></i>
          </button>
          <button
            className="btn btn-sm btn-outline-primary"
            title="Editar"
            onClick={() => abrirFormulario(fila)}
          >
            <i className="bi bi-pencil-square"></i>
          </button>
          <button
            className="btn btn-sm btn-outline-secondary"
            title={fila.activo ? 'Inhabilitar' : 'Habilitar'}
            onClick={() => alternarEstado(fila)}
          >
            <i
              className={`bi ${fila.activo ? 'bi-toggle-on' : 'bi-toggle-off'}`}
            ></i>
          </button>
        </div>
      ),
    },
  ];

  const texto = busqueda.trim().toLowerCase();
  const empleadosFiltrados = empleados.filter(
    (empleado) =>
      nombreCompleto(empleado).toLowerCase().includes(texto) ||
      empleado.correo.toLowerCase().includes(texto),
  );

  return (
    <section className="bk-panel">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-1">Empleados</h2>
          <p className="text-secondary mb-0">
            Crea cuentas para el equipo del taller y la tienda
          </p>
        </div>
        <button className="btn-nuevo" onClick={() => abrirFormulario()}>
          <i className="bi bi-plus-circle me-2"></i>Nuevo empleado
        </button>
      </div>

      {errorCarga && (
        <div className="alert alert-danger py-2" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {errorCarga}
        </div>
      )}

      {mostrarFormulario && (
        <div className="card p-4 mb-4">
          <h5 className="mb-3">
            {empleadoEditando ? 'Editar empleado' : 'Registrar empleado'}
          </h5>
          <FormularioEmpleado
            key={empleadoEditando?.id ?? 'nuevo'}
            empleado={empleadoEditando}
            cargos={cargos}
            guardar={guardarEmpleado}
            cancelar={cerrarFormulario}
          />
        </div>
      )}

      {detalle && (
        <div className="card p-4 mb-4">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <h5 className="mb-0">{nombreCompleto(detalle)}</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Cerrar detalles"
              onClick={() => setDetalle(null)}
            />
          </div>
          <div className="row g-3">
            {[
              ['Correo', detalle.correo],
              ['Teléfono', detalle.telefono],
              ['Dirección', detalle.direccion],
              ['Cargo', detalle.cargo || 'Sin asignar'],
              ['Fecha de ingreso', detalle.fechaIngreso || 'Sin registrar'],
              ['Estado laboral', insignia(detalle.activo)],
              ...(detalle.fechaInhabilitacion
                ? [['Inhabilitado el', detalle.fechaInhabilitacion]]
                : []),
            ].map(([etiqueta, valor]) => (
              <div className="col-md-4" key={etiqueta}>
                <small className="text-secondary d-block">{etiqueta}</small>
                {valor}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end mb-3">
        <div className="input-group w-100" style={{ maxWidth: '400px' }}>
          <span className="input-group-text">
            <i className="bi bi-search" aria-hidden="true"></i>
          </span>
          <input
            type="text"
            className="form-control"
            placeholder="Buscar por nombre o correo"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        columns={columnas}
        data={empleadosFiltrados}
        progressPending={cargando}
        progressComponent={<p className="bk-vacio">Cargando empleados...</p>}
        pagination
        paginationComponentOptions={opcionesPaginacion}
        highlightOnHover
        striped
        responsive
        noDataComponent="No hay empleados registrados"
      />
    </section>
  );
}

export default TablaEmpleados;
