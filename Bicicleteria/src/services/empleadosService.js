import { apiFetch } from './api';

export const listarEmpleados = async () =>
  (await apiFetch('/empleados')).empleados;

export const listarCargos = async () =>
  (await apiFetch('/empleados/cargos')).cargos;

export const obtenerEmpleado = async (id) =>
  (await apiFetch(`/empleados/${id}`)).empleado;

export const crearEmpleado = (datos) =>
  apiFetch('/empleados', { metodo: 'POST', datos });

export const actualizarEmpleado = (id, datos) =>
  apiFetch(`/empleados/${id}`, { metodo: 'PUT', datos });

export const cambiarEstadoEmpleado = (id, activo) =>
  apiFetch(`/empleados/${id}/estado`, { metodo: 'PATCH', datos: { activo } });
