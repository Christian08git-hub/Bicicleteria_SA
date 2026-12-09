import { apiFetch } from './api';

export const obtenerResumenEmpleado = () => apiFetch('/panel-empleado/resumen');
