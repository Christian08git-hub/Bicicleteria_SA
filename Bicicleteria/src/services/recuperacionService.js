import { apiFetch } from './api';

export function solicitarRecuperacionAPI(correo) {
  return apiFetch('/recuperacion/solicitar', {
    metodo: 'POST',
    datos: { correo },
    auth: false,
  });
}

export function restablecerPasswordAPI(token, nuevaPassword) {
  return apiFetch('/recuperacion/restablecer', {
    metodo: 'POST',
    datos: { token, nuevaPassword },
    auth: false,
  });
}
