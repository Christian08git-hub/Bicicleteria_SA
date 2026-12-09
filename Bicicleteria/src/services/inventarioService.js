import { apiFetch } from './api';

export const listarInventario = async () =>
  (await apiFetch('/inventario')).productos;

export const listarCategorias = async () =>
  (await apiFetch('/inventario/categorias')).categorias;

// Fija el stock contado.
export const fijarStock = (id, stock) =>
  apiFetch(`/inventario/${id}/stock`, { metodo: 'PATCH', datos: { stock } });

// Suma o resta unidades (ajuste negativo para salidas).
export const ajustarStockProducto = (id, ajuste) =>
  apiFetch(`/inventario/${id}/stock`, { metodo: 'PATCH', datos: { ajuste } });
