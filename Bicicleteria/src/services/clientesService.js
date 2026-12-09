import { apiFetch } from './api';

export const listarClientes = async (busqueda = '') => {
  const parametros = new URLSearchParams();

  if (busqueda.trim()) {
    parametros.set('q', busqueda.trim());
  }

  const sufijo = parametros.toString() ? `?${parametros.toString()}` : '';

  const respuesta = await apiFetch(`/clientes${sufijo}`);
  return respuesta.clientes;
};

export const obtenerCliente = async (id) => {
  const respuesta = await apiFetch(`/clientes/${id}`);
  return respuesta.cliente;
};

export const actualizarCliente = (id, datos) =>
  apiFetch(`/clientes/${id}`, {
    metodo: 'PUT',
    datos,
  });

export const cambiarEstadoCliente = (id, activo) =>
  apiFetch(`/clientes/${id}/estado`, {
    metodo: 'PATCH',
    datos: { activo },
  });
