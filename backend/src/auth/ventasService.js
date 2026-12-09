import { apiFetch } from "./api";

export const listarVentas = async () =>
  (await apiFetch("/ventas")).ventas;

export const obtenerVenta = async id =>
  (await apiFetch(`/ventas/${id}`)).venta;

export const registrarVenta = datos =>
  apiFetch("/ventas", { metodo: "POST", datos });
