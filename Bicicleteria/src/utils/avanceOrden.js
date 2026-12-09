import Swal from 'sweetalert2';
import { avanzarOrden, tomarOrden } from '../services/ordenesService';
import { formatearPrecio } from './formato';

const COLOR = '#1b2430';

const mostrarError = (error) =>
  Swal.fire({
    icon: 'error',
    title: 'No se pudo completar',
    text: error.message,
    confirmButtonColor: COLOR,
  });

const aviso = (titulo) =>
  Swal.fire({
    icon: 'success',
    title: titulo,
    timer: 1500,
    showConfirmButton: false,
  });

/** Un empleado toma una orden sin mecánico. Devuelve true si cambió algo. */
export async function ejecutarTomar(orden) {
  try {
    await tomarOrden(orden.id);
    aviso('Orden tomada');
    return true;
  } catch (error) {
    await mostrarError(error);
    return false;
  }
}

/**
 * Lleva la orden al siguiente paso del flujo, pidiendo lo que haga falta:
 *  - Solicitada → presupuesto: pide el costo estimado si aún no existe.
 *  - Pendiente de aprobación → Aprobada: confirma que el cliente aceptó.
 *  - Finalizada → Entregada: confirma la entrega.
 * Devuelve true si la orden cambió de estado.
 */
export async function ejecutarAvance(orden) {
  let datos = {};

  if (orden.estado === 'Solicitada' && orden.costoEstimado === null) {
    const respuesta = await Swal.fire({
      title: 'Enviar presupuesto',
      text: `${orden.codigo} · ${orden.servicio ?? 'Servicio'}`,
      input: 'number',
      inputLabel: 'Costo estimado (COP)',
      inputAttributes: { min: 0, step: 1000 },
      showCancelButton: true,
      confirmButtonText: 'Enviar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: COLOR,
      inputValidator: (valor) => {
        const numero = Number(valor);
        if (valor === '' || !Number.isFinite(numero) || numero < 0) {
          return 'Ingresa un costo válido';
        }
      },
    });
    if (!respuesta.isConfirmed) return false;
    datos = { costoEstimado: Number(respuesta.value) };
  } else if (orden.estado === 'Pendiente de aprobacion') {
    const respuesta = await Swal.fire({
      title: '¿El cliente aceptó el presupuesto?',
      text: `${orden.codigo} por ${formatearPrecio(orden.costoEstimado)}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, aceptó',
      cancelButtonText: 'Todavía no',
      confirmButtonColor: COLOR,
    });
    if (!respuesta.isConfirmed) return false;
  } else if (orden.estado === 'Finalizada') {
    const respuesta = await Swal.fire({
      title: '¿Entregar la bicicleta?',
      text: `${orden.codigo} · ${orden.bicicleta ?? ''}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, entregar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: COLOR,
    });
    if (!respuesta.isConfirmed) return false;
  }

  try {
    const resultado = await avanzarOrden(orden.id, datos);
    aviso(resultado.mensaje);
    return true;
  } catch (error) {
    await mostrarError(error);
    return false;
  }
}
