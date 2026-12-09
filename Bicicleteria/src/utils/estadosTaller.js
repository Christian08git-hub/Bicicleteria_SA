// Estados reales de orden_servicio (bicicleteria_sa.sql) y su flujo en el taller.
export const estadosTaller = [
  'Solicitada',
  'Pendiente de aprobacion',
  'Aprobada',
  'En proceso',
  'Finalizada',
  'Entregada',
  'Cancelada',
];

export const FINALES = ['Entregada', 'Cancelada'];

const etiquetas = {
  'Pendiente de aprobacion': 'Pendiente de aprobación',
};

export const etiquetaEstado = (estado) => etiquetas[estado] ?? estado;

// Reutiliza las insignias de index.css (pendiente, proceso, lista, entregada, cancelada).
export function claseEstado(estado) {
  return (
    {
      Solicitada: 'pendiente',
      'Pendiente de aprobacion': 'pendiente',
      Aprobada: 'proceso',
      'En proceso': 'proceso',
      Finalizada: 'lista',
      Entregada: 'entregada',
      Cancelada: 'cancelada',
    }[estado] ?? 'pendiente'
  );
}

// Texto del botón que lleva la orden al siguiente paso (null si ya terminó).
export function accionSiguiente(orden) {
  return (
    {
      Solicitada: 'Enviar presupuesto',
      'Pendiente de aprobacion': 'Cliente aceptó',
      Aprobada: 'Iniciar reparación',
      'En proceso': 'Finalizar',
      Finalizada: 'Entregar',
    }[orden.estado] ?? null
  );
}
