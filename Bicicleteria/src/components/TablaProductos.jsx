import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import DataTable from 'react-data-table-component';

import FormularioProducto from './FormularioProducto';

import {
  listarInventario,
  crearProducto,
  actualizarProducto,
  inhabilitarProducto,
} from '../services/inventarioService';

import { opcionesPaginacion } from '../utils/tablaConfig';
import { formatearPrecio } from '../utils/formato';

const resolverImagen = (ruta) => {
  if (!ruta) return '';

  if (ruta.startsWith('/uploads/')) {
    const base = (
      import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
    ).replace(/\/api\/?$/, '');

    return `${base}${ruta}`;
  }

  return ruta;
};

function estadoStock(producto) {
  if (producto.agotado || Number(producto.stock) === 0) {
    return { texto: 'No disponible', clase: 'cancelada' };
  }

  if (producto.stockBajo) {
    return { texto: 'Stock bajo', clase: 'pendiente' };
  }

  return { texto: 'Disponible', clase: 'lista' };
}

function TablaProductos({ esAdmin = false }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    try {
      const datos = await listarInventario();

      setProductos(datos);
      setErrorCarga('');
    } catch (error) {
      setErrorCarga(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirFormulario = (producto = null) => {
    setProductoEditando(producto);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setProductoEditando(null);
  };

  const guardarProducto = async (datos) => {
    if (productoEditando) {
      await actualizarProducto(productoEditando.id, datos);
    } else {
      await crearProducto(datos);
    }

    cerrarFormulario();

    setCargando(true);
    await cargar();

    await Swal.fire({
      title: productoEditando ? 'Producto actualizado' : 'Producto registrado',
      icon: 'success',
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const desactivarProducto = async (producto) => {
    const confirmar = await Swal.fire({
      title: '¿Inhabilitar producto?',
      text: `El producto ${producto.nombre} dejará de aparecer en el catálogo activo.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, inhabilitar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b02a37',
    });

    if (!confirmar.isConfirmed) return;

    try {
      await inhabilitarProducto(producto.id);

      setCargando(true);
      await cargar();

      Swal.fire({
        title: 'Producto inhabilitado',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: 'No se pudo inhabilitar',
        text: error.message,
        icon: 'error',
      });
    }
  };

  const texto = busqueda.toLowerCase();

  const visibles = productos.filter(
    (producto) =>
      producto.nombre.toLowerCase().includes(texto) ||
      (producto.categoria || '').toLowerCase().includes(texto) ||
      estadoStock(producto).texto.toLowerCase().includes(texto),
  );

  const columnas = [
    {
      name: 'ID',
      selector: (fila) => fila.id,
      sortable: true,
      width: '70px',
    },
    {
      name: 'Imagen',
      width: '110px',
      cell: (fila) =>
        fila.imagen ? (
          <img
            src={resolverImagen(fila.imagen)}
            alt={fila.nombre}
            style={{
              width: '65px',
              height: '55px',
              objectFit: 'contain',
              borderRadius: '6px',
            }}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <span className="text-secondary small">Sin imagen</span>
        ),
    },
    {
      name: 'Producto',
      selector: (fila) => fila.nombre,
      sortable: true,
      grow: 2,
    },
    {
      name: 'Categoría',
      selector: (fila) => fila.categoria,
      sortable: true,
    },
    {
      name: 'Precio',
      selector: (fila) => fila.precio,
      format: (fila) => formatearPrecio(fila.precio),
      sortable: true,
    },
    {
      name: 'Stock',
      selector: (fila) => fila.stock,
      sortable: true,
      cell: (fila) => (
        <span className={fila.stockBajo ? 'text-danger fw-bold' : ''}>
          {fila.stock}
          <small className="text-secondary"> / mín. {fila.stockMinimo}</small>
        </span>
      ),
    },
    {
      name: 'Estado',
      selector: (fila) => estadoStock(fila).texto,
      sortable: true,
      cell: (fila) => {
        const estado = estadoStock(fila);

        return (
          <span className={`bk-status ${estado.clase}`}>{estado.texto}</span>
        );
      },
    },
    ...(esAdmin
      ? [
          {
            name: 'Acciones',
            minWidth: '110px',
            cell: (fila) => (
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => abrirFormulario(fila)}
                  title="Editar"
                >
                  <i className="bi bi-pencil-square"></i>
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => desactivarProducto(fila)}
                  title="Inhabilitar"
                >
                  <i className="bi bi-ban"></i>
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <section className="bk-panel">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-1">Inventario</h2>
          <p className="text-secondary mb-0">
            Administración de productos y existencias
          </p>
        </div>

        {esAdmin && (
          <button
            type="button"
            className="btn-nuevo"
            onClick={() => abrirFormulario()}
          >
            <i className="bi bi-plus-circle me-2"></i>
            Nuevo producto
          </button>
        )}
      </div>

      {esAdmin && mostrarFormulario && (
        <div className="card p-4 mb-4">
          <h5 className="mb-3">
            {productoEditando ? 'Editar producto' : 'Registrar producto'}
          </h5>

          <FormularioProducto
            key={productoEditando?.id ?? 'nuevo'}
            producto={productoEditando}
            guardar={guardarProducto}
            cancelar={cerrarFormulario}
          />
        </div>
      )}

      <div className="d-flex justify-content-end mb-3">
        <input
          type="text"
          className="form-control"
          style={{ maxWidth: 400 }}
          placeholder="Buscar producto..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {cargando ? (
        <p className="bk-vacio">Cargando inventario...</p>
      ) : errorCarga ? (
        <div className="alert alert-danger">
          {errorCarga}

          <button
            type="button"
            className="btn btn-sm btn-outline-dark ms-3"
            onClick={() => {
              setCargando(true);
              cargar();
            }}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <DataTable
          columns={columnas}
          data={visibles}
          pagination
          paginationComponentOptions={opcionesPaginacion}
          highlightOnHover
          striped
          responsive
          noDataComponent="No hay productos registrados"
        />
      )}
    </section>
  );
}

export default TablaProductos;
