import { useEffect, useState } from 'react';

import Sidebar from '../../components/Sidebar';
import ResumenEmpleado from '../../components/ResumenEmpleado';
import TablaOrdenesTaller from '../../components/TablaOrdenesTaller';
import TablaInventario from '../../components/TablaInventario';
import TablaVentas from '../../components/TablaVentas';
import TablaPedidosClientes from '../../components/TablaPedidosClientes';

import { obtenerPerfilAPI } from '../../services/authService';
import '../admin/Dashboard.css';

const opciones = [
  'Resumen',
  'Pedidos de clientes',
  'Órdenes de taller',
  'Inventario',
  'Ventas',
];

const subtitulos = {
  Resumen: 'Lo que necesitas atender hoy en el taller',
  'Pedidos de clientes':
    'Consulta y prepara los pedidos realizados por los clientes',
  'Órdenes de taller': 'Toma órdenes, avanza su estado y registra notas',
  Inventario: 'Consulta el stock y ajusta las unidades',
  Ventas: 'Registra las ventas realizadas a los clientes',
};

function EmpleadoDashboard({ empleadoId, onLogout }) {
  const [seccion, setSeccion] = useState('Resumen');
  const [empleado, setEmpleado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;

    async function cargarEmpleado() {
      try {
        const usuario = await obtenerPerfilAPI();

        if (
          usuario.rol !== 'empleado' ||
          String(usuario.id) !== String(empleadoId)
        ) {
          throw new Error('No tienes permiso para acceder a este panel.');
        }

        if (vigente) {
          setEmpleado(usuario);
        }
      } catch (errorCarga) {
        if (vigente) {
          setError(
            errorCarga.message || 'No se pudo cargar la cuenta del empleado.',
          );
        }
      } finally {
        if (vigente) {
          setCargando(false);
        }
      }
    }

    cargarEmpleado();

    return () => {
      vigente = false;
    };
  }, [empleadoId]);

  if (cargando) {
    return (
      <main className="bk-dashboard bk-main">
        <section className="bk-panel">
          <p className="bk-vacio">Consultando información del empleado...</p>
        </section>
      </main>
    );
  }

  if (!empleado) {
    return (
      <main className="bk-dashboard bk-main">
        <section className="bk-panel" role="alert">
          <h1>No se puede acceder al panel</h1>
          <p>{error || 'No fue posible consultar la cuenta del empleado.'}</p>

          <button type="button" className="btn-nuevo" onClick={onLogout}>
            Cerrar sesión
          </button>
        </section>
      </main>
    );
  }

  const nombre = empleado.nombre || 'Empleado';

  const iniciales = nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('');

  return (
    <div className="bk-dashboard">
      <Sidebar
        titulo="Panel del empleado"
        opciones={opciones}
        seccion={seccion}
        cambiarSeccion={setSeccion}
        cerrarSesion={onLogout}
      />

      <main className="bk-main">
        <header className="bk-header">
          <div>
            <p className="bk-eyebrow">PANEL DEL EMPLEADO</p>

            <h1>
              {seccion === 'Resumen'
                ? `Hola, ${nombre.split(' ')[0]}`
                : seccion}
            </h1>

            <p className="bk-subtitle">{subtitulos[seccion]}</p>
          </div>

          <div className="bk-user">
            <span className="bk-avatar">{iniciales}</span>
            <span>
              {nombre}
              <small>Equipo Pedal Andino</small>
            </span>
          </div>
        </header>

        {seccion === 'Resumen' && (
          <ResumenEmpleado
            irAOrdenes={() => setSeccion('Órdenes de taller')}
            irAInventario={() => setSeccion('Inventario')}
          />
        )}

        {seccion === 'Pedidos de clientes' && (
          <section className="bk-panel">
            <TablaPedidosClientes />
          </section>
        )}

        {seccion === 'Órdenes de taller' && (
          <section className="bk-panel">
            <TablaOrdenesTaller rol="empleado" />
          </section>
        )}

        {seccion === 'Inventario' && <TablaInventario />}

        {seccion === 'Ventas' && <TablaVentas />}

        <footer className="bk-footer">
          Pedal Andino · Proyecto académico React
        </footer>
      </main>
    </div>
  );
}

export default EmpleadoDashboard;
