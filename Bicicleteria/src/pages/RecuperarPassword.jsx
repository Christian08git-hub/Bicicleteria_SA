import { useState } from 'react';
import { Link } from 'react-router-dom';
import { solicitarRecuperacionAPI } from '../services/recuperacionService';
import './RecuperacionPassword.css';

function RecuperarPassword() {
  const [correo, setCorreo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const solicitar = async (e) => {
    e.preventDefault();

    if (procesando) return;

    setProcesando(true);
    setMensaje('');
    setError('');

    try {
      const resultado = await solicitarRecuperacionAPI(
        correo.trim().toLowerCase(),
      );

      setMensaje(resultado.mensaje);
      setCorreo('');
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <main className="recuperacion-fondo">
      <section className="recuperacion-card">
        <div className="recuperacion-icono">
          <i className="bi bi-envelope-lock"></i>
        </div>

        <h2>Recuperar contraseña</h2>

        <p className="text-muted">
          Ingresa el correo electrónico asociado a tu cuenta. Te enviaremos un
          enlace para restablecer tu contraseña.
        </p>

        {mensaje && (
          <div className="alert alert-success" role="alert">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={solicitar}>
          <label htmlFor="correo" className="form-label fw-semibold">
            Correo electrónico
          </label>

          <input
            id="correo"
            type="email"
            className="form-control form-control-lg mb-4"
            placeholder="correo@ejemplo.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
            required
          />

          <button
            type="submit"
            className="btn btn-recuperacion w-100 py-3"
            disabled={procesando}
          >
            {procesando ? 'Enviando...' : 'Enviar enlace de recuperación'}
          </button>
        </form>

        <div className="text-center mt-4">
          <Link to="/" className="recuperacion-enlace">
            <i className="bi bi-arrow-left me-2"></i>
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}

export default RecuperarPassword;
