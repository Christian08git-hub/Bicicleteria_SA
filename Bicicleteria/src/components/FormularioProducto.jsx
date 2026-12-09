
import { useEffect, useState } from "react";
import { listarCategorias } from "../services/inventarioService";

function FormularioProducto({ producto, guardar, cancelar }) {
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [formulario, setFormulario] = useState({
        nombre: producto?.nombre ?? "",
        descripcion: producto?.descripcion ?? "",
        precio: producto?.precio ?? "",
        stock: producto?.stock ?? 0,
        stockMinimo: producto?.stockMinimo ?? 0,
        categoriaId: producto?.categoriaId
            ? String(producto.categoriaId)
            : "",
        imagen: producto?.imagen ?? ""
    });

    useEffect(() => {
        let vigente = true;

        listarCategorias()
            .then(datos => {
                if (vigente) setCategorias(datos);
            })
            .catch(err => {
                if (vigente) setError(err.message);
            })
            .finally(() => {
                if (vigente) setCargando(false);
            });

        return () => {
            vigente = false;
        };
    }, []);

    const manejarCambio = (e) => {
        setFormulario(actual => ({
            ...actual,
            [e.target.name]: e.target.value
        }));
    };

    const manejarEnvio = async (e) => {
        e.preventDefault();
        setError("");

        const datos = {
            nombre: formulario.nombre.trim(),
            descripcion: formulario.descripcion.trim() || null,
            precio: Number(formulario.precio),
            stock: Number(formulario.stock),
            stockMinimo: Number(formulario.stockMinimo),
            categoriaId: Number(formulario.categoriaId),
            imagen: formulario.imagen.trim() || null
        };

        if (
            !datos.nombre ||
            !Number.isFinite(datos.precio) ||
            datos.precio <= 0 ||
            !Number.isInteger(datos.stock) ||
            datos.stock < 0 ||
            !Number.isInteger(datos.stockMinimo) ||
            datos.stockMinimo < 0 ||
            !Number.isInteger(datos.categoriaId) ||
            datos.categoriaId < 1
        ) {
            setError("Revisa el nombre, precio, existencias y categoría.");
            return;
        }

        try {
            await guardar(datos);
        } catch (err) {
            setError(err.message || "No se pudo guardar el producto.");
        }
    };

    return (
        <form onSubmit={manejarEnvio}>
            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {cargando ? (
                <p>Cargando categorías...</p>
            ) : (
                <div className="row g-3">
                    <div className="col-md-6">
                        <label className="form-label">
                            Nombre del producto
                        </label>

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
                        <label className="form-label">
                            Categoría
                        </label>

                        <select
                            className="form-select"
                            name="categoriaId"
                            value={formulario.categoriaId}
                            onChange={manejarCambio}
                            required
                        >
                            <option value="">
                                Selecciona una categoría
                            </option>

                            {categorias.map(categoria => (
                                <option
                                    key={categoria.id}
                                    value={categoria.id}
                                >
                                    {categoria.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-12">
                        <label className="form-label">
                            Descripción
                        </label>

                        <textarea
                            className="form-control"
                            name="descripcion"
                            rows="2"
                            value={formulario.descripcion}
                            onChange={manejarCambio}
                            maxLength="2000"
                        />
                    </div>

                    <div className="col-md-4">
                        <label className="form-label">
                            Precio (COP)
                        </label>

                        <input
                            type="number"
                            className="form-control"
                            name="precio"
                            min="1"
                            step="0.01"
                            value={formulario.precio}
                            onChange={manejarCambio}
                            required
                        />
                    </div>

                    <div className="col-md-4">
                        <label className="form-label">
                            Unidades en stock
                        </label>

                        <input
                            type="number"
                            className="form-control"
                            name="stock"
                            min="0"
                            step="1"
                            value={formulario.stock}
                            onChange={manejarCambio}
                            required
                        />
                    </div>

                    <div className="col-md-4">
                        <label className="form-label">
                            Stock mínimo
                        </label>

                        <input
                            type="number"
                            className="form-control"
                            name="stockMinimo"
                            min="0"
                            step="1"
                            value={formulario.stockMinimo}
                            onChange={manejarCambio}
                            required
                        />
                    </div>

                    <div className="col-12">
                        <label className="form-label">
                            Imagen (opcional)
                        </label>

                        <input
                            className="form-control"
                            name="imagen"
                            value={formulario.imagen}
                            onChange={manejarCambio}
                            maxLength="255"
                        />
                    </div>
                </div>
            )}

            <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={cancelar}
                >
                    Cancelar
                </button>

                <button
                    type="submit"
                    className="btn btn-success"
                    disabled={cargando || categorias.length === 0}
                >
                    {producto ? "Actualizar producto" : "Guardar producto"}
                </button>
            </div>
        </form>
    );
}

export default FormularioProducto;
