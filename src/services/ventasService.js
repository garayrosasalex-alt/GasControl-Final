
import { api } from "./api.js";

// CONSULTAR: obtener todas las ventas
export const obtenerVentas = () =>
  api.get("/ventas");

// CONSULTAR: obtener una venta por su ID
export const obtenerVenta = (id) =>
  api.get(`/ventas/${id}`);

// CREAR: registrar una nueva venta
export const crearVenta = (venta) =>
  api.post("/ventas", venta);

// ACTUALIZAR: modificar una venta existente
export const actualizarVenta = (id, venta) =>
  api.put(`/ventas/${id}`, venta);

// ELIMINAR: borrar una venta por su ID
export const eliminarVenta = (id) =>
  api.delete(`/ventas/${id}`);
