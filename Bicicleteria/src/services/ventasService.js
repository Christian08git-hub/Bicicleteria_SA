import { apiFetch } from './api';

export const listarVentas = async () => {
  const respuesta = await apiFetch('/ventas');
  return respuesta.ventas;
};

export const obtenerVenta = async (id) => {
  const respuesta = await apiFetch(`/ventas/${id}`);
  return respuesta.venta;
};

export const registrarVenta = (datos) =>
  apiFetch('/ventas', {
    metodo: 'POST',
    datos,
  });

export const listarClientesVenta = async () => {
  const respuesta = await apiFetch('/ventas/clientes');
  return respuesta.clientes;
};

export const obtenerContextoVenta = async () => {
  const respuesta = await apiFetch('/ventas/contexto');
  return respuesta.contexto;
};
