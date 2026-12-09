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
