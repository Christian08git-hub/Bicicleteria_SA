import { apiFetch } from './api';

export const listarInventario = async (parametros = {}) => {
  const query = new URLSearchParams();
  if (parametros.q) query.set('q', parametros.q);
  if (parametros.categoriaId) query.set('categoriaId', parametros.categoriaId);
  if (parametros.alertas) query.set('alertas', '1');
  const sufijo = query.toString() ? `?${query.toString()}` : '';
  return (await apiFetch(`/inventario${sufijo}`)).productos;
};

export const listarCategorias = async () =>
  (await apiFetch('/inventario/categorias')).categorias;

export const obtenerProducto = async (id) =>
  (await apiFetch(`/inventario/${id}`)).producto;

export const crearProducto = (datos) =>
  apiFetch('/inventario', { metodo: 'POST', datos });

export const actualizarProducto = (id, datos) =>
  apiFetch(`/inventario/${id}`, { metodo: 'PUT', datos });

export const inhabilitarProducto = (id) =>
  apiFetch(`/inventario/${id}/inhabilitar`, { metodo: 'PATCH', datos: {} });

export const fijarStock = (id, stock) =>
  apiFetch(`/inventario/${id}/stock`, { metodo: 'PATCH', datos: { stock } });

export const ajustarStockProducto = (id, ajuste) =>
  apiFetch(`/inventario/${id}/stock`, { metodo: 'PATCH', datos: { ajuste } });
