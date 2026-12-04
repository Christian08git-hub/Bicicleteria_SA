const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function leerToken() {
  try {
    return (
      JSON.parse(sessionStorage.getItem('sesionBici') || 'null')?.token ?? null
    );
  } catch {
    return null;
  }
}

// Cliente HTTP común. Con auth=true envía el token de la sesión actual.
export async function apiFetch(
  ruta,
  { metodo = 'GET', datos, auth = true } = {},
) {
  const headers = {};
  if (datos !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) headers.Authorization = `Bearer ${leerToken()}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers,
      body: datos === undefined ? undefined : JSON.stringify(datos),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }

  const resultado = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    // Sesión vencida o cuenta inhabilitada: volver al inicio.
    if (auth && respuesta.status === 401) {
      sessionStorage.removeItem('sesionBici');
      window.location.assign('/');
    }
    const detalle = Object.values(resultado.errores || {})
      .flat()
      .join('. ');
    throw new Error(detalle || resultado.mensaje || 'Error en la solicitud.');
  }

  return resultado;
}
