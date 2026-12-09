import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { restablecerPasswordAPI } from '../services/recuperacionService';
import './RecuperacionPassword.css';

function RestablecerPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');

  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [completado, setCompletado] = useState(false);

  const restablecer = async (e) => {
    e.preventDefault();

    if (procesando) return;

    setError('');
    setMensaje('');

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      setError('El enlace no es válido o está incompleto.');
      return;
    }

    if (nuevaPassword.length < 8 || nuevaPassword.length > 128) {
      setError('La contraseña debe tener entre 8 y 128 caracteres.');
      return;
    }

    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setProcesando(true);

    try {
      const resultado = await restablecerPasswordAPI(token, nuevaPassword);

      setMensaje(resultado.mensaje);
      setCompletado(true);
      setNuevaPassword('');
      setConfirmarPassword('');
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
          <i className="bi bi-shield-lock"></i>
        </div>

        <h2>Nueva contraseña</h2>

        <p className="text-muted">
          Ingresa tu nueva contraseña para recuperar el acceso a tu cuenta.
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

        {!completado && (
          <form onSubmit={restablecer}>
            <div className="mb-3">
              <label htmlFor="nuevaPassword" className="form-label fw-semibold">
                Nueva contraseña
              </label>

              <input
                id="nuevaPassword"
                type="password"
                className="form-control form-control-lg"
                placeholder="Mínimo 8 caracteres"
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="mb-4">
              <label
                htmlFor="confirmarPassword"
                className="form-label fw-semibold"
              >
                Confirmar contraseña
              </label>

              <input
                id="confirmarPassword"
                type="password"
                className="form-control form-control-lg"
                placeholder="Repite tu contraseña"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-recuperacion w-100 py-3"
              disabled={procesando || !token}
            >
              {procesando ? 'Actualizando...' : 'Guardar nueva contraseña'}
            </button>
          </form>
        )}

        {completado && (
          <button
            type="button"
            className="btn btn-recuperacion w-100 py-3"
            onClick={() => navigate('/')}
          >
            Volver al inicio de sesión
          </button>
        )}

        {!completado && (
          <div className="text-center mt-4">
            <Link to="/" className="recuperacion-enlace">
              Volver al inicio
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default RestablecerPassword;
