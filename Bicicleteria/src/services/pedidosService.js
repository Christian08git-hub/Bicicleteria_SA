import { apiFetch } from './api';

export async function listarCatalogo() {
  const respuesta = await apiFetch('/catalogo');
  return respuesta.productos;
}

export async function crearPedido(datos) {
  const respuesta = await apiFetch('/pedidos', {
    metodo: 'POST',
    datos,
  });

  return respuesta.pedido;
}

export async function listarMisPedidos() {
  const respuesta = await apiFetch('/pedidos');
  return respuesta.pedidos;
}

export async function cancelarMiPedido(id) {
  const respuesta = await apiFetch(`/pedidos/${id}/cancelar`, {
    metodo: 'PATCH',
    datos: {},
  });

  return respuesta.pedido;
}

// Las imágenes guardadas en /uploads pertenecen al servidor.
// Las demás rutas relativas pueden ser imágenes públicas de React.
export function resolverImagenProducto(imagen) {
  if (!imagen) return '/sin-imagen.png';

  if (/^https?:\/\//i.test(imagen)) return imagen;

  if (imagen.startsWith('/uploads/')) {
    const api = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    const servidor = api.replace(/\/api\/?$/, '');
    return `${servidor}${imagen}`;
  }

  return imagen;
}
