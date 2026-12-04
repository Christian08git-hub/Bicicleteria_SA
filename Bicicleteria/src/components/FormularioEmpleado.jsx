import { useState } from 'react';

// `guardar` devuelve (de forma asíncrona) un mensaje de error si no pudo guardar.
function FormularioEmpleado({ empleado, cargos, guardar, cancelar }) {
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [formulario, setFormulario] = useState({
    nombre: empleado?.nombre ?? '',
    apellido: empleado?.apellido ?? '',
    correo: empleado?.correo ?? '',
    telefono: empleado?.telefono ?? '',
    direccion: empleado?.direccion ?? '',
    password: '',
    cargoId: empleado?.cargoId ?? '',
    fechaIngreso: empleado?.fechaIngreso ?? '',
  });

  const manejarCambio = (e) => {
    setError('');
    setFormulario({ ...formulario, [e.target.name]: e.target.value });
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    const { password, ...datos } = formulario;
    const limpios = Object.fromEntries(
      Object.entries(datos).map(([campo, valor]) => [
        campo,
        String(valor).trim(),
      ]),
    );

    if (['nombre', 'apellido', 'direccion'].some((campo) => !limpios[campo])) {
      setError('Completa nombre, apellido y dirección.');
      return;
    }
    if (limpios.telefono.length < 7) {
      setError('El teléfono debe tener al menos 7 caracteres.');
      return;
    }

    setGuardando(true);
    const mensaje = await guardar({
      ...limpios,
      correo: limpios.correo.toLowerCase(),
      cargoId: Number(limpios.cargoId),
      ...(password && { password }),
    });

    // Si se guardó, el formulario ya se cerró.
    if (mensaje) {
      setError(mensaje);
      setGuardando(false);
    }
  };

  const campo = (name, etiqueta, columnas, propiedades = {}) => (
    <div className={columnas}>
      <label className="form-label" htmlFor={`empleado-${name}`}>
        {etiqueta}
      </label>
      <input
        id={`empleado-${name}`}
        name={name}
        className="form-control"
        value={formulario[name]}
        onChange={manejarCambio}
        required
        {...propiedades}
      />
    </div>
  );

  return (
    <form onSubmit={manejarEnvio}>
      {error && (
        <div className="alert alert-warning py-2" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      <div className="row g-3">
        {campo('nombre', 'Nombre', 'col-md-6', { maxLength: 100 })}
        {campo('apellido', 'Apellido', 'col-md-6', { maxLength: 100 })}
        {campo('correo', 'Correo de acceso', 'col-md-6', {
          type: 'email',
          maxLength: 150,
        })}
        {campo('telefono', 'Teléfono', 'col-md-6', {
          type: 'tel',
          minLength: 7,
          maxLength: 20,
        })}
        {campo('direccion', 'Dirección', 'col-md-12', { maxLength: 200 })}
        {campo(
          'password',
          empleado ? 'Nueva contraseña' : 'Contraseña (mínimo 8)',
          'col-md-4',
          {
            type: 'password',
            autoComplete: 'new-password',
            placeholder: empleado ? 'Vacío = no cambiar' : '',
            minLength: 8,
            maxLength: 128,
            required: !empleado,
          },
        )}

        <div className="col-md-4">
          <label className="form-label" htmlFor="empleado-cargoId">
            Cargo
          </label>
          <select
            id="empleado-cargoId"
            className="form-select"
            name="cargoId"
            value={formulario.cargoId}
            onChange={manejarCambio}
            required
          >
            <option value="">Selecciona un cargo</option>
            {cargos.map((cargo) => (
              <option key={cargo.id} value={cargo.id}>
                {cargo.nombre}
              </option>
            ))}
          </select>
        </div>

        {campo('fechaIngreso', 'Fecha de ingreso', 'col-md-4', {
          type: 'date',
        })}
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={cancelar}
        >
          Cancelar
        </button>
        <button type="submit" className="btn btn-success" disabled={guardando}>
          <i className="bi bi-check-circle me-2"></i>
          {guardando
            ? 'Guardando...'
            : empleado
              ? 'Actualizar empleado'
              : 'Guardar empleado'}
        </button>
      </div>
    </form>
  );
}

export default FormularioEmpleado;
