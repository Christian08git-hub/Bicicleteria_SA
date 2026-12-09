import { apiFetch } from './api';

export const listarOrdenes = async () => (await apiFetch('/ordenes')).ordenes;

// Servicios, clientes y mecánicos disponibles para el formulario de órdenes.
export const obtenerCatalogosOrden = () => apiFetch('/ordenes/catalogos');

export const crearOrden = (datos) =>
  apiFetch('/ordenes', { metodo: 'POST', datos });

export const actualizarOrden = (id, datos) =>
  apiFetch(`/ordenes/${id}`, { metodo: 'PUT', datos });

export const tomarOrden = (id) =>
  apiFetch(`/ordenes/${id}/tomar`, { metodo: 'PATCH' });

export const avanzarOrden = (id, datos = {}) =>
  apiFetch(`/ordenes/${id}/avanzar`, { metodo: 'PATCH', datos });

export const cancelarOrden = (id) =>
  apiFetch(`/ordenes/${id}/cancelar`, { metodo: 'PATCH' });
