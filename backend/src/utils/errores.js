function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

function responderError(res, error) {
  console.error("Error de la API:", error.message);
  return res.status(error.status || 500).json({
    mensaje: error.status ? error.message : "Error interno del servidor"
  });
}

module.exports = { errorConEstado, responderError };
