import { useCallback, useEffect, useState } from 'react';
import DataTable from 'react-data-table-component';
import Swal from 'sweetalert2';

import {
  listarPedidosGestion,
  cambiarEstadoPedido,
} from '../services/pedidosService';

import { formatearPrecio } from '../utils/formato';
import { opcionesPaginacion } from '../utils/tablaConfig';

function TablaPedidos({ rol = 'empleado' }) {
  const esAdmin = rol === 'administrador';

  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setError('');
      setPedidos(await listarPedidosGestion());
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los pedidos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function cambiarEstado(pedido, estado) {
    const accion = estado === 'Preparado' ? 'preparar' : 'cancelar';

    const confirmacion = await Swal.fire({
      title: `¿Deseas ${accion} el pedido #${pedido.id}?`,
      text:
        estado === 'Preparado'
          ? 'El cliente podrá recoger sus productos en la tienda.'
          : 'Se liberarán las unidades reservadas.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Confirmar',
      cancelButtonText: 'Volver',
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await cambiarEstadoPedido(pedido.id, estado);
      await cargar();

      Swal.fire({
        icon: 'success',
        title: 'Pedido actualizado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: err.message,
      });
    }
  }

  const columnas = [
    {
      name: 'Pedido',
      selector: (fila) => fila.id,
      sortable: true,
      width: '95px',
      format: (fila) => `#${fila.id}`,
    },
    {
      name: 'Fecha',
      selector: (fila) => fila.fecha,
      sortable: true,
      minWidth: '150px',
    },
    {
      name: 'Cliente',
      selector: (fila) => fila.cliente,
      sortable: true,
      grow: 1.5,
      cell: (fila) => (
        <div>
          <strong>{fila.cliente}</strong>
          <small className="d-block text-secondary">{fila.telefono}</small>
          <small className="d-block text-secondary">{fila.correo}</small>
        </div>
      ),
    },
    {
      name: 'Productos',
      grow: 2,
      cell: (fila) => (
        <div className="py-2">
          {fila.productos.map((item) => (
            <div key={item.productoId}>
              {item.producto} × {item.cantidad}
            </div>
          ))}
        </div>
      ),
    },
    {
      name: 'Total',
      selector: (fila) => Number(fila.total),
      format: (fila) => formatearPrecio(fila.total),
      sortable: true,
    },
    {
      name: 'Estado',
      selector: (fila) => fila.estado,
      cell: (fila) => {
        const clases = {
          Pendiente: 'text-bg-warning',
          Preparado: 'text-bg-info',
          Entregado: 'text-bg-success',
          Cancelado: 'text-bg-danger',
        };

        return (
          <span
            className={`badge ${clases[fila.estado] || 'text-bg-secondary'}`}
          >
            {fila.estado}
          </span>
        );
      },
    },
    {
      name: 'Acciones',
      minWidth: '160px',
      cell: (fila) => (
        <div className="d-flex gap-2 flex-wrap">
          {fila.estado === 'Pendiente' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={() => cambiarEstado(fila, 'Preparado')}
            >
              <i className="bi bi-check-circle me-1"></i>
              Preparar
            </button>
          )}

          {esAdmin && ['Pendiente', 'Preparado'].includes(fila.estado) && (
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={() => cambiarEstado(fila, 'Cancelado')}
            >
              <i className="bi bi-x-circle"></i>
            </button>
          )}
        </div>
      ),
    },
  ];

  if (cargando) {
    return <p className="bk-vacio">Cargando pedidos...</p>;
  }

  return (
    <section className="bk-panel">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2>Pedidos de clientes</h2>
          <p className="text-secondary">
            Consulta y prepara los pedidos realizados desde el catálogo.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-dark btn-sm"
          onClick={() => {
            setCargando(true);
            cargar();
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
        data={pedidos}
        pagination
        paginationComponentOptions={opcionesPaginacion}
        responsive
        highlightOnHover
        noDataComponent="No hay pedidos registrados."
      />
    </section>
  );
}

export default TablaPedidos;
