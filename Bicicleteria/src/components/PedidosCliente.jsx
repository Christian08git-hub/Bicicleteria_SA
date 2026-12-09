import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { listarMisPedidos, cancelarMiPedido } from '../services/pedidosService';
import { formatearPrecio } from '../utils/productosStorage';

function PedidosCliente() {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarPedidos = useCallback(async () => {
    try {
      setError('');
      const datos = await listarMisPedidos();
      setPedidos(datos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  async function cancelar(id) {
    const confirmacion = await Swal.fire({
      title: '¿Cancelar pedido?',
      text: 'Las unidades reservadas volverán a estar disponibles.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'Volver',
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await cancelarMiPedido(id);
      await cargarPedidos();

      Swal.fire(
        'Pedido cancelado',
        'La reserva de productos ha sido liberada.',
        'success',
      );
    } catch (error) {
      Swal.fire('No se pudo cancelar', error.message, 'error');
    }
  }

  if (cargando) {
    return <p className="text-muted">Cargando tus pedidos...</p>;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!pedidos.length) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-receipt fs-1 text-muted"></i>
        <h3 className="mt-3">Todavía no tienes pedidos</h3>
        <p className="text-muted">Cuando confirmes un pedido aparecerá aquí.</p>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-3">
      {pedidos.map((pedido) => (
        <article key={pedido.id} className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div>
                <h5 className="mb-1">Pedido #{pedido.id}</h5>
                <small className="text-muted">
                  {new Date(pedido.fecha).toLocaleString('es-CO')}
                </small>
              </div>

              <span className="badge text-bg-secondary align-self-start">
                {pedido.estado}
              </span>
            </div>

            <hr />

            {pedido.productos.map((item) => (
              <div
                key={item.productoId}
                className="d-flex justify-content-between gap-2 py-1"
              >
                <span>
                  {item.producto} × {item.cantidad}
                </span>
                <strong>{formatearPrecio(item.subtotal)} COP</strong>
              </div>
            ))}

            <hr />

            <div className="d-flex justify-content-between">
              <strong>Total</strong>
              <strong>{formatearPrecio(pedido.total)} COP</strong>
            </div>

            <p className="text-muted small mt-2 mb-0">
              Pago pendiente. Recoge y paga tu pedido en la tienda.
            </p>

            {pedido.estado === 'Pendiente' && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm mt-3"
                onClick={() => cancelar(pedido.id)}
              >
                Cancelar pedido
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export default PedidosCliente;
