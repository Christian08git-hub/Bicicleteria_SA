import { useCallback, useEffect, useState } from 'react';

import Sidebar from '../../components/Sidebar';
import './Dashboard.css';

import TablaProductos from '../../components/TablaProductos';
import TablaOrdenesTaller from '../../components/TablaOrdenesTaller';
import TablaClientes from '../../components/TablaClientes';
import TablaEmpleados from '../../components/TablaEmpleados';
import TablaVentas from '../../components/TablaVentas';

import {
  listarOrdenes,
  obtenerCatalogosOrden,
} from '../../services/ordenesService';
import { listarInventario } from '../../services/inventarioService';
import { listarEmpleados } from '../../services/empleadosService';

import { formatearPrecio } from '../../utils/formato';
import {
  estadosTaller,
  claseEstado,
  etiquetaEstado,
} from '../../utils/estadosTaller';
import TablaProveedores from '../../components/TablaProveedores';
import TablaSuministros from '../../components/TablaSuministros';
import TablaPedidos from '../../components/TablaPedidos';

const secciones = [
  'Resumen',
  'Inventario',
  'Ventas',
  'Pedidos',
  'Órdenes',
  'Clientes',
  'Proveedores',
  'Suministros',
  'Empleados',
];
const subtitulos = {
  Resumen: 'Resumen general de la operación de la bicicletería',
  Inventario: 'Bicicletas, accesorios y repuestos disponibles',
  Ventas: 'Consulta las ventas registradas y quién las atendió',
  Órdenes: 'Seguimiento de las órdenes del taller',
  Clientes: 'Personas registradas en la bicicletería',
  Empleados: 'Equipo con acceso al panel de trabajo',
  Proveedores: 'Administración de proveedores y suministros',
  Suministros: 'Registro de entradas de productos y recepción de mercancía',
  Pedidos: 'Consulta y supervisa los pedidos realizados por los clientes',
};

function Dashboard({ onLogout }) {
  const [seccion, setSeccion] = useState('Resumen');

  const [ordenes, setOrdenes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [empleados, setEmpleados] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  // Consultar toda la información del resumen desde el backend.
  const cargarResumen = useCallback(async () => {
    try {
      setErrorCarga('');

      const [listaOrdenes, listaProductos, listaEmpleados, catalogos] =
        await Promise.all([
          listarOrdenes(),
          listarInventario(),
          listarEmpleados(),
          obtenerCatalogosOrden(),
        ]);

      setOrdenes(listaOrdenes);
      setProductos(listaProductos);
      setEmpleados(listaEmpleados);
      setClientes(catalogos.clientes || []);
    } catch (error) {
      setErrorCarga(error.message || 'No se pudo cargar el resumen.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarResumen();
  }, [cargarResumen]);

  // Productos activos: el backend ya excluye los inhabilitados.
  const productosActivos = productos.filter((producto) => producto.activo);

  // El mínimo de existencias se obtiene de cada producto.
  const stockBajo = productosActivos.filter(
    (producto) => Number(producto.stock) <= Number(producto.stockMinimo),
  );

  const activas = ordenes.filter(
    (orden) => !['Entregada', 'Cancelada'].includes(orden.estado),
  ).length;

  const ingresos = ordenes
    .filter((orden) => orden.estado === 'Entregada')
    .reduce((total, orden) => total + Number(orden.costoEstimado || 0), 0);

  // La API entrega las órdenes ordenadas por identificador descendente.
  const recientes = ordenes.slice(0, 5);

  const maximoPorEstado = Math.max(
    1,
    ...estadosTaller.map(
      (estado) => ordenes.filter((orden) => orden.estado === estado).length,
    ),
  );

  const indicadores = [
    {
      titulo: 'Productos',
      valor: productosActivos.length,
      detalle: 'En catálogo activo',
      icono: 'bi-bicycle',
    },
    {
      titulo: 'Stock bajo',
      valor: stockBajo.length,
      detalle: 'Productos en el mínimo o por debajo',
      icono: 'bi-exclamation-triangle',
    },
    {
      titulo: 'Órdenes activas',
      valor: activas,
      detalle: 'Órdenes pendientes o en proceso',
      icono: 'bi-wrench-adjustable',
    },
    {
      titulo: 'Clientes',
      valor: clientes.length,
      detalle: 'Clientes registrados',
      icono: 'bi-people',
    },
    {
      titulo: 'Empleados',
      valor: empleados.filter((empleado) => empleado.activo).length,
      detalle: 'Cuentas activas',
      icono: 'bi-person-badge',
    },
    {
      titulo: 'Órdenes entregadas',
      valor: formatearPrecio(ingresos),
      detalle: 'Según el costo estimado registrado',
      icono: 'bi-cash-coin',
    },
  ];

  return (
    <div className="bk-dashboard">
      <Sidebar
        titulo="Administración"
        opciones={secciones}
        seccion={seccion}
        cambiarSeccion={setSeccion}
        cerrarSesion={onLogout}
      />

      <main className="bk-main">
        <header className="bk-header">
          <div>
            <p className="bk-eyebrow">PANEL ADMINISTRATIVO</p>

            <h1>
              {seccion === 'Resumen' ? 'Bienvenido a Pedal Andino' : seccion}
            </h1>

            <p className="bk-subtitle">{subtitulos[seccion]}</p>
          </div>

          <div className="bk-user">
            <span className="bk-avatar">A</span>
            <span>Administrador</span>
          </div>
        </header>

        {/* RESUMEN */}
        {seccion === 'Resumen' && (
          <>
            {errorCarga && (
              <div className="alert alert-danger" role="alert">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {errorCarga}

                <button
                  type="button"
                  className="btn btn-sm btn-outline-dark ms-3"
                  onClick={() => {
                    setCargando(true);
                    cargarResumen();
                  }}
                >
                  Reintentar
                </button>
              </div>
            )}

            {cargando ? (
              <section className="bk-panel">
                <p className="bk-vacio">
                  Consultando información de la bicicletería...
                </p>
              </section>
            ) : (
              <>
                <section
                  className="bk-stats"
                  aria-label="Indicadores de la bicicletería"
                >
                  {indicadores.map((dato) => (
                    <article className="bk-stat" key={dato.titulo}>
                      <div className="bk-stat-top">
                        <span>{dato.titulo}</span>

                        <span className="bk-stat-icon">
                          <i className={`bi ${dato.icono}`}></i>
                        </span>
                      </div>

                      <strong>{dato.valor}</strong>
                      <small>{dato.detalle}</small>
                    </article>
                  ))}
                </section>

                <div className="bk-grid-2">
                  {/* ÓRDENES RECIENTES */}
                  <section className="bk-panel">
                    <div className="bk-panel-header">
                      <div>
                        <h2>Órdenes recientes</h2>
                        <p>Últimos registros del taller</p>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => setSeccion('Órdenes')}
                      >
                        Ver todas
                      </button>
                    </div>

                    <div className="bk-table-wrap">
                      <table className="bk-table">
                        <thead>
                          <tr>
                            <th>Código</th>
                            <th>Cliente</th>
                            <th>Servicio</th>
                            <th>Fecha</th>
                            <th>Estado</th>
                          </tr>
                        </thead>

                        <tbody>
                          {recientes.map((orden) => (
                            <tr key={orden.id}>
                              <td>{orden.codigo}</td>
                              <td>{orden.cliente}</td>
                              <td>{orden.servicio}</td>
                              <td>{orden.fechaSolicitud}</td>

                              <td>
                                <span
                                  className={`bk-status ${claseEstado(orden.estado)}`}
                                >
                                  {etiquetaEstado(orden.estado)}
                                </span>
                              </td>
                            </tr>
                          ))}

                          {!recientes.length && (
                            <tr>
                              <td colSpan="5" className="text-center">
                                No hay órdenes registradas.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <div>
                    {/* ÓRDENES POR ESTADO */}
                    <section className="bk-panel">
                      <div className="bk-panel-header">
                        <div>
                          <h2>Órdenes por estado</h2>
                        </div>
                      </div>

                      <div className="bk-barras">
                        {estadosTaller.map((estado) => {
                          const cantidad = ordenes.filter(
                            (orden) => orden.estado === estado,
                          ).length;

                          return (
                            <div className="bk-barra-fila" key={estado}>
                              <span>{etiquetaEstado(estado)}</span>

                              <div className="bk-barra">
                                <span
                                  style={{
                                    width: `${
                                      (cantidad / maximoPorEstado) * 100
                                    }%`,
                                  }}
                                ></span>
                              </div>

                              <strong>{cantidad}</strong>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* ALERTAS DE STOCK */}
                    <section className="bk-panel">
                      <div className="bk-panel-header">
                        <div>
                          <h2>Alertas de stock</h2>
                          <p>Productos por reponer</p>
                        </div>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-dark"
                          onClick={() => setSeccion('Inventario')}
                        >
                          Inventario
                        </button>
                      </div>

                      {stockBajo.length ? (
                        <ul className="bk-lista">
                          {stockBajo.map((producto) => (
                            <li key={producto.id}>
                              <div>
                                {producto.nombre}
                                <small>{producto.categoria}</small>
                              </div>

                              <span
                                className={`bk-status ${
                                  Number(producto.stock) === 0
                                    ? 'cancelada'
                                    : 'pendiente'
                                }`}
                              >
                                {Number(producto.stock) === 0
                                  ? 'Agotado'
                                  : `${producto.stock} u.`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="bk-vacio">
                          No hay productos por debajo del stock mínimo.
                        </p>
                      )}
                    </section>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {/* INVENTARIO */}
        {seccion === 'Inventario' && <TablaProductos esAdmin />}

        {/* VENTAS: SOLO CONSULTA */}
        {seccion === 'Ventas' && <TablaVentas soloConsulta />}

        {/* ÓRDENES */}
        {seccion === 'Órdenes' && (
          <section className="bk-panel">
            <TablaOrdenesTaller rol="administrador" />
          </section>
        )}

        {/* CLIENTES */}
        {seccion === 'Clientes' && <TablaClientes />}

        {/* EMPLEADOS */}
        {seccion === 'Empleados' && <TablaEmpleados />}

        {/* PROVEEDORES */}
        {seccion === 'Proveedores' && <TablaProveedores />}

        {/* SUMINISTROS */}
        {seccion === 'Suministros' && <TablaSuministros />}

        {seccion === 'Pedidos' && <TablaPedidos rol="administrador" />}

        <footer className="bk-footer">Bicicleteria S.A</footer>
      </main>
    </div>
  );
}

export default Dashboard;
