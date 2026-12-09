import { apiFetch } from './api';

export const listarSuministros = async () => {
  const respuesta = await apiFetch('/suministros');
  return respuesta.suministros;
};

export const obtenerSuministro = async (id) => {
  const respuesta = await apiFetch(`/suministros/${id}`);
  return respuesta.suministro;
};

export const crearSuministro = async (datos) =>
  apiFetch('/suministros', {
    metodo: 'POST',
    datos,
  });
