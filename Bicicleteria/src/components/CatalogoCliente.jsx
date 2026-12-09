import { useEffect, useMemo, useState } from 'react';
import ProductoCard from './ProductoCard';
import { listarCatalogo } from '../services/pedidosService';
import './Catalogo.css';

function CatalogoCliente({ onAgregar }) {
  const [productos, setProductos] = useState([]);
  const [categoria, setCategoria] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        setCargando(true);
        setError('');

        const datos = await listarCatalogo();

        if (activo) setProductos(datos);
      } catch (error) {
        if (activo) setError(error.message);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();

    return () => {
      activo = false;
    };
  }, []);

  const categorias = useMemo(
    () => [
      'Todas',
      ...new Set(productos.map((p) => p.categoria).filter(Boolean)),
    ],
    [productos],
  );

  const visibles = productos.filter((producto) => {
    const coincideCategoria =
      categoria === 'Todas' || producto.categoria === categoria;

    const texto = busqueda.trim().toLowerCase();

    const coincideBusqueda =
      producto.nombre.toLowerCase().includes(texto) ||
      (producto.descripcion || '').toLowerCase().includes(texto);

    return coincideCategoria && coincideBusqueda;
  });

  if (cargando) {
    return <p className="text-muted">Cargando catálogo...</p>;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return (
    <div>
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <div className="bk-filtros mb-0">
          {categorias.map((opcion) => (
            <button
              key={opcion}
              type="button"
              className={`bk-pill ${categoria === opcion ? 'active' : ''}`}
              onClick={() => setCategoria(opcion)}
            >
              {opcion}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="form-control"
          style={{ maxWidth: '260px' }}
          placeholder="Buscar producto..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="row">
        {visibles.length > 0 ? (
          visibles.map((producto) => (
            <ProductoCard
              key={producto.id}
              producto={producto}
              onAgregar={onAgregar}
            />
          ))
        ) : (
          <p className="bk-vacio">No encontramos productos con ese filtro.</p>
        )}
      </div>
    </div>
  );
}

export default CatalogoCliente;
