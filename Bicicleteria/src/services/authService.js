import { apiFetch } from '../../../Bicicleteria/src/services/api';

// Iniciar sesión
export function iniciarSesionAPI(correo, password) {
  return apiFetch('/auth/login', {
    metodo: 'POST',
    datos: { correo, password },
    auth: false,
  });
}

// Registrar cliente
export function registrarClienteAPI(datos) {
  return apiFetch('/auth/registro', { metodo: 'POST', datos, auth: false });
}

// Consultar perfil del usuario autenticado
export async function obtenerPerfilAPI() {
  const resultado = await apiFetch('/auth/me');
  return resultado.usuario;
}
