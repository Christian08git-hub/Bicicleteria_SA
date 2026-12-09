import { apiFetch } from './api';

export const listarProveedores = async (busqueda = '') => {
  const parametros = new URLSearchParams();

  if (busqueda.trim()) {
    parametros.set('q', busqueda.trim());
  }

  const sufijo = parametros.toString() ? `?${parametros.toString()}` : '';

  const respuesta = await apiFetch(`/proveedores${sufijo}`);
  return respuesta.proveedores;
};

export const listarProveedoresActivos = async () => {
  const respuesta = await apiFetch('/proveedores/activos');
  return respuesta.proveedores;
};

export const obtenerProveedor = async (id) => {
  const respuesta = await apiFetch(`/proveedores/${id}`);
  return respuesta.proveedor;
};

export const crearProveedor = (datos) =>
  apiFetch('/proveedores', {
    metodo: 'POST',
    datos,
  });

export const actualizarProveedor = (id, datos) =>
  apiFetch(`/proveedores/${id}`, {
    metodo: 'PUT',
    datos,
  });

export const cambiarEstadoProveedor = (id, activo) =>
  apiFetch(`/proveedores/${id}/estado`, {
    metodo: 'PATCH',
    datos: { activo },
  });
