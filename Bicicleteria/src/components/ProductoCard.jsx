import { resolverImagenProducto } from '../services/pedidosService';
import { formatearPrecio } from '../utils/productosStorage';

function ProductoCard({ producto, onAgregar }) {
  const disponible = Number(producto.disponible);

  return (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="card h-100 border-0 shadow-sm producto-card">
        <div className="producto-visual">
          <img
            src={resolverImagenProducto(producto.imagen)}
            alt={producto.nombre}
            className="img-fluid"
            onError={(e) => {
              e.currentTarget.src = '/sin-imagen.png';
            }}
          />

          <span className="producto-tipo">{producto.categoria}</span>
        </div>

        <div className="card-body p-4 d-flex flex-column">
          <h4 className="card-title fw-bold fs-5">{producto.nombre}</h4>

          {producto.descripcion && (
            <p className="text-muted small">{producto.descripcion}</p>
          )}

          <p className="fw-bold fs-5 mb-1">
            {formatearPrecio(producto.precio)} COP
          </p>

          <span
            className={`bk-status ${
              disponible > 0 ? 'lista' : 'cancelada'
            } align-self-start mb-3`}
          >
            {disponible > 0 ? `${disponible} disponibles` : 'No disponible'}
          </span>

          <button
            type="button"
            className="btn btn-dark mt-auto"
            disabled={disponible <= 0}
            onClick={() => onAgregar(producto)}
          >
            <i className="bi bi-cart-plus me-2"></i>
            Agregar al carrito
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductoCard;
