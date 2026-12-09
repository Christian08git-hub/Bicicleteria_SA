import { apiFetch } from './api';

export const listarInventario = async (parametros = {}) => {
  const query = new URLSearchParams();

  if (parametros.q) query.set('q', parametros.q);
  if (parametros.categoriaId) query.set('categoriaId', parametros.categoriaId);
  if (parametros.alertas) query.set('alertas', '1');

  const sufijo = query.toString() ? `?${query.toString()}` : '';

  const respuesta = await apiFetch(`/inventario${sufijo}`);
  return respuesta.productos;
};

export const listarCategorias = async () => {
  const respuesta = await apiFetch('/inventario/categorias');
  return respuesta.categorias;
};

export const obtenerProducto = async (id) => {
  const respuesta = await apiFetch(`/inventario/${id}`);
  return respuesta.producto;
};

export const crearProducto = (datos) =>
  apiFetch('/inventario', {
    metodo: 'POST',
    datos,
  });

export const actualizarProducto = (id, datos) =>
  apiFetch(`/inventario/${id}`, {
    metodo: 'PUT',
    datos,
  });

export const inhabilitarProducto = (id) =>
  apiFetch(`/inventario/${id}/inhabilitar`, {
    metodo: 'PATCH',
    datos: {},
  });

export const fijarStock = (id, stock) =>
  apiFetch(`/inventario/${id}/stock`, {
    metodo: 'PATCH',
    datos: { stock },
  });

export const ajustarStockProducto = (id, ajuste) =>
  apiFetch(`/inventario/${id}/stock`, {
    metodo: 'PATCH',
    datos: { ajuste },
  });

export const subirImagenProducto = async (archivo) => {
  const formulario = new FormData();
  formulario.append('imagen', archivo);

  const respuesta = await apiFetch('/inventario/imagen', {
    metodo: 'POST',
    archivo: formulario,
  });

  return respuesta.imagen;
};
