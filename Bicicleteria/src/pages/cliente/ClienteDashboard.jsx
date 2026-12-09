import { useState } from 'react';
import Swal from 'sweetalert2';

import Sidebar from '../../components/Sidebar';
import TablaOrdenes from '../../components/TablaOrdenes';
import CatalogoCliente from '../../components/CatalogoCliente';
import CarritoCliente from '../../components/CarritoCliente';
import PedidosCliente from '../../components/PedidosCliente';
import PerfilCliente from '../../components/PerfilCliente';

import { obtenerClientePorId } from '../../utils/clientesStorage';
import { crearPedido } from '../../services/pedidosService';

import '../admin/Dashboard.css';

const opciones = [
  'Catálogo',
  'Mi carrito',
  'Mis pedidos',
  'Mis servicios',
  'Mi perfil',
];

const descripciones = {
  Catálogo: 'Consulta los productos disponibles en nuestra tienda.',
  'Mi carrito': 'Revisa los productos que deseas solicitar.',
  'Mis pedidos': 'Consulta el estado de tus pedidos.',
  'Mis servicios': 'Agenda citas de taller y sigue el estado de tu bicicleta.',
  'Mi perfil': 'Consulta tu información personal.',
};

function ClienteDashboard({ clienteId, onLogout }) {
  const [seccion, setSeccion] = useState('Catálogo');
  const [cliente] = useState(() => obtenerClientePorId(clienteId));

  const [carrito, setCarrito] = useState([]);
  const [procesando, setProcesando] = useState(false);

  const nombre = cliente?.perfil?.nombre || cliente?.correo || 'cliente';

  function agregarProducto(producto) {
    const id = Number(producto.id);
    const disponible = Number(producto.disponible);

    if (disponible <= 0) return;

    const existente = carrito.find((item) => item.id === id);

    if (existente && existente.cantidad >= disponible) {
      Swal.fire(
        'Cantidad máxima',
        'No hay más unidades disponibles de este producto.',
        'warning',
      );
      return;
    }

    setCarrito((actual) => {
      const encontrado = actual.find((item) => item.id === id);

      if (encontrado) {
        return actual.map((item) =>
          item.id === id ? { ...item, cantidad: item.cantidad + 1 } : item,
        );
      }

      return [
        ...actual,
        {
          id,
          nombre: producto.nombre,
          precio: Number(producto.precio),
          disponible,
          cantidad: 1,
        },
      ];
    });

    Swal.fire({
      title: 'Producto agregado',
      text: producto.nombre,
      icon: 'success',
      timer: 1200,
      showConfirmButton: false,
    });
  }

  function cambiarCantidad(id, cantidad) {
    setCarrito((actual) =>
      actual.map((item) =>
        item.id === id
          ? {
              ...item,
              cantidad: Math.min(Math.max(1, cantidad), item.disponible),
            }
          : item,
      ),
    );
  }

  function quitarProducto(id) {
    setCarrito((actual) => actual.filter((item) => item.id !== id));
  }

  async function confirmarPedido() {
    if (!carrito.length || procesando) return;

    try {
      setProcesando(true);

      const datos = {
        productos: carrito.map((item) => ({
          productoId: item.id,
          cantidad: item.cantidad,
        })),
      };

      await crearPedido(datos);

      setCarrito([]);
      setSeccion('Mis pedidos');

      await Swal.fire(
        'Pedido registrado',
        'Tu pedido quedó registrado. Puedes pagarlo al recogerlo en la tienda.',
        'success',
      );
    } catch (error) {
      Swal.fire('No se pudo registrar el pedido', error.message, 'error');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <div className="bk-dashboard">
      <Sidebar
        titulo="Espacio del cliente"
        opciones={opciones}
        seccion={seccion}
        cambiarSeccion={setSeccion}
        cerrarSesion={onLogout}
      />

      <main className="bk-main">
        <header className="bk-header">
          <div>
            <p className="bk-eyebrow">PANEL DEL CLIENTE</p>
            <h1>{seccion}</h1>
            <p className="bk-subtitle">
              Bienvenido a Pedal Andino, {nombre.split(' ')[0]}
            </p>
          </div>
        </header>

        <section className="bk-panel">
          <div className="bk-panel-header">
            <div>
              <h2>{seccion}</h2>
              <p>{descripciones[seccion]}</p>
            </div>
          </div>

          {seccion === 'Catálogo' && (
            <CatalogoCliente onAgregar={agregarProducto} />
          )}

          {seccion === 'Mi carrito' && (
            <CarritoCliente
              productos={carrito}
              cambiarCantidad={cambiarCantidad}
              quitarProducto={quitarProducto}
              confirmarPedido={confirmarPedido}
              procesando={procesando}
            />
          )}

          {seccion === 'Mis pedidos' && <PedidosCliente />}

          {seccion === 'Mis servicios' && (
            <TablaOrdenes rol="cliente" usuarioId={clienteId} />
          )}

          {seccion === 'Mi perfil' && (
            <PerfilCliente key={clienteId} clienteId={clienteId} />
          )}
        </section>

        <footer className="bk-footer">
          Pedal Andino · Proyecto académico React
        </footer>
      </main>
    </div>
  );
}

export default ClienteDashboard;
