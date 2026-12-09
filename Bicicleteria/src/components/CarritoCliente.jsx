import { formatearPrecio } from '../utils/productosStorage';

function CarritoCliente({
  productos,
  cambiarCantidad,
  quitarProducto,
  confirmarPedido,
  procesando,
}) {
  const total = productos.reduce(
    (suma, item) => suma + Number(item.precio) * item.cantidad,
    0,
  );

  if (!productos.length) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-cart3 fs-1 text-muted"></i>
        <h3 className="mt-3">Tu carrito está vacío</h3>
        <p className="text-muted">Agrega productos desde nuestro catálogo.</p>
      </div>
    );
  }

  return (
    <div>
      {productos.map((item) => (
        <div
          key={item.id}
          className="d-flex justify-content-between align-items-center gap-3 border-bottom py-3"
        >
          <div>
            <strong>{item.nombre}</strong>
            <p className="mb-1 text-muted small">
              {formatearPrecio(item.precio)} COP por unidad
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={item.cantidad <= 1}
              onClick={() => cambiarCantidad(item.id, item.cantidad - 1)}
            >
              −
            </button>

            <span>{item.cantidad}</span>

            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={item.cantidad >= item.disponible}
              onClick={() => cambiarCantidad(item.id, item.cantidad + 1)}
            >
              +
            </button>

            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => quitarProducto(item.id)}
              aria-label={`Quitar ${item.nombre}`}
            >
              <i className="bi bi-trash"></i>
            </button>
          </div>
        </div>
      ))}

      <div className="mt-4 text-end">
        <h4>Total: {formatearPrecio(total)} COP</h4>

        <p className="text-muted small">
          No realizas ningún pago en línea. Pagarás en la tienda al recoger.
        </p>

        <button
          type="button"
          className="btn btn-dark"
          disabled={procesando}
          onClick={confirmarPedido}
        >
          {procesando ? 'Registrando pedido...' : 'Confirmar pedido'}
        </button>
      </div>
    </div>
  );
}

export default CarritoCliente;
