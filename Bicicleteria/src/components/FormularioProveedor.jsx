import { useState } from 'react';

function FormularioProveedor({ proveedor, guardar, cancelar }) {
  const [formulario, setFormulario] = useState({
    nombre: proveedor?.nombre ?? '',
    telefono: proveedor?.telefono ?? '',
    correo: proveedor?.correo ?? '',
    direccion: proveedor?.direccion ?? '',
  });

  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const manejarCambio = (e) => {
    setFormulario((actual) => ({
      ...actual,
      [e.target.name]: e.target.value,
    }));
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');

    const datos = {
      nombre: formulario.nombre.trim(),
      telefono: formulario.telefono.trim() || null,
      correo: formulario.correo.trim().toLowerCase() || null,
      direccion: formulario.direccion.trim() || null,
    };

    if (datos.nombre.length < 2) {
      setError('El nombre debe tener al menos dos caracteres.');
      return;
    }

    try {
      setGuardando(true);
      await guardar(datos);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el proveedor.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={manejarEnvio}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="h5 mb-0">
          {proveedor ? 'Editar proveedor' : 'Registrar proveedor'}
        </h3>

        <button
          type="button"
          className="btn-close"
          aria-label="Cerrar"
          onClick={cancelar}
        />
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Nombre del proveedor</label>
          <input
            className="form-control"
            name="nombre"
            value={formulario.nombre}
            onChange={manejarCambio}
            minLength="2"
            maxLength="100"
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label">Teléfono</label>
          <input
            className="form-control"
            name="telefono"
            value={formulario.telefono}
            onChange={manejarCambio}
            maxLength="25"
          />
        </div>

        <div className="col-md-6">
          <label className="form-label">Correo electrónico</label>
          <input
            type="email"
            className="form-control"
            name="correo"
            value={formulario.correo}
            onChange={manejarCambio}
            maxLength="150"
          />
        </div>

        <div className="col-md-6">
          <label className="form-label">Dirección</label>
          <input
            className="form-control"
            name="direccion"
            value={formulario.direccion}
            onChange={manejarCambio}
            maxLength="180"
          />
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={cancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button type="submit" className="btn btn-success" disabled={guardando}>
          {guardando
            ? 'Guardando...'
            : proveedor
              ? 'Guardar cambios'
              : 'Registrar proveedor'}
        </button>
      </div>
    </form>
  );
}

export default FormularioProveedor;
