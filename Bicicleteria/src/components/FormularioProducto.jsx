import { useEffect, useState } from 'react';

import {
  listarCategorias,
  subirImagenProducto,
} from '../services/inventarioService';

import imagenesProductos from '../utils/imagenesProductos';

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

function FormularioProducto({ producto, guardar, cancelar }) {
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  const [formulario, setFormulario] = useState({
    nombre: producto?.nombre ?? '',
    descripcion: producto?.descripcion ?? '',
    precio: producto?.precio ?? '',
    stock: producto?.stock ?? 0,
    stockMinimo: producto?.stockMinimo ?? 0,
    categoriaId: producto?.categoriaId ? String(producto.categoriaId) : '',
    imagen: producto?.imagen ?? '',
  });

  useEffect(() => {
    let vigente = true;

    listarCategorias()
      .then((datos) => {
        if (vigente) setCategorias(datos);
      })
      .catch((err) => {
        if (vigente) setError(err.message);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, []);

  const manejarCambio = (e) => {
    setFormulario((actual) => ({
      ...actual,
      [e.target.name]: e.target.value,
    }));
  };

  const seleccionarArchivo = async (e) => {
    const archivo = e.target.files?.[0];

    if (!archivo) return;

    const tipos = ['image/jpeg', 'image/png', 'image/webp'];

    if (!tipos.includes(archivo.type)) {
      setError('Selecciona una imagen JPG, PNG o WEBP.');
      e.target.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setError('La imagen no puede superar los 5 MB.');
      e.target.value = '';
      return;
    }

    setError('');
    setSubiendo(true);

    try {
      const ruta = await subirImagenProducto(archivo);

      setFormulario((actual) => ({
        ...actual,
        imagen: ruta,
      }));
    } catch (err) {
      setError(err.message || 'No se pudo cargar la imagen.');
    } finally {
      setSubiendo(false);
      e.target.value = '';
    }
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');

    const datos = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim() || null,
      precio: Number(formulario.precio),
      stock: Number(formulario.stock),
      stockMinimo: Number(formulario.stockMinimo),
      categoriaId: Number(formulario.categoriaId),
      imagen: formulario.imagen.trim() || null,
    };

    if (
      !datos.nombre ||
      !Number.isFinite(datos.precio) ||
      datos.precio <= 0 ||
      !Number.isInteger(datos.stock) ||
      datos.stock < 0 ||
      !Number.isInteger(datos.stockMinimo) ||
      datos.stockMinimo < 0 ||
      !Number.isInteger(datos.categoriaId) ||
      datos.categoriaId < 1
    ) {
      setError('Revisa el nombre, precio, existencias y categoría.');
      return;
    }

    if (subiendo) {
      setError('Espera a que termine la carga de la imagen.');
      return;
    }

    try {
      await guardar(datos);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.');
    }
  };

  return (
    <form onSubmit={manejarEnvio}>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p>Cargando categorías...</p>
      ) : (
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Nombre del producto</label>

            <input
              className="form-control"
              name="nombre"
              value={formulario.nombre}
              onChange={manejarCambio}
              minLength="2"
              maxLength="100"
              required
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Categoría</label>

            <select
              className="form-select"
              name="categoriaId"
              value={formulario.categoriaId}
              onChange={manejarCambio}
              required
            >
              <option value="">Selecciona una categoría</option>

              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12">
            <label className="form-label">Descripción</label>

            <textarea
              className="form-control"
              name="descripcion"
              rows="2"
              value={formulario.descripcion}
              onChange={manejarCambio}
              maxLength="2000"
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">Precio (COP)</label>

            <input
              type="number"
              className="form-control"
              name="precio"
              min="1"
              step="0.01"
              value={formulario.precio}
              onChange={manejarCambio}
              required
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">Unidades en stock</label>

            <input
              type="number"
              className="form-control"
              name="stock"
              min="0"
              step="1"
              value={formulario.stock}
              onChange={manejarCambio}
              required
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">Stock mínimo</label>

            <input
              type="number"
              className="form-control"
              name="stockMinimo"
              min="0"
              step="1"
              value={formulario.stockMinimo}
              onChange={manejarCambio}
              required
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Seleccionar imagen existente</label>

            <select
              className="form-select"
              value={
                imagenesProductos.some(
                  (item) => item.ruta === formulario.imagen,
                )
                  ? formulario.imagen
                  : ''
              }
              onChange={(e) =>
                setFormulario((actual) => ({
                  ...actual,
                  imagen: e.target.value,
                }))
              }
            >
              <option value="">Selecciona una imagen</option>

              {imagenesProductos.map((item) => (
                <option key={item.ruta} value={item.ruta}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-6">
            <label className="form-label">
              Subir imagen desde el computador
            </label>

            <input
              type="file"
              className="form-control"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={seleccionarArchivo}
              disabled={subiendo}
            />

            <small className="text-secondary">
              JPG, PNG o WEBP. Máximo 5 MB.
            </small>
          </div>

          <div className="col-12">
            <label className="form-label d-block">Vista previa</label>

            {formulario.imagen ? (
              <img
                src={resolverImagen(formulario.imagen)}
                alt="Vista previa del producto"
                className="border rounded p-2"
                style={{
                  width: '180px',
                  height: '150px',
                  objectFit: 'contain',
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="border rounded p-4 text-secondary">
                No se ha seleccionado una imagen.
              </div>
            )}

            {subiendo && (
              <p className="text-primary mt-2">Cargando imagen...</p>
            )}
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={cancelar}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="btn btn-success"
          disabled={cargando || categorias.length === 0 || subiendo}
        >
          {subiendo
            ? 'Cargando imagen...'
            : producto
              ? 'Actualizar producto'
              : 'Guardar producto'}
        </button>
      </div>
    </form>
  );
}

export default FormularioProducto;
