
import { api } from "./api.js";

// Obtener todos los pagos
export const obtenerPagos = () =>
  api.get("/pagos");

// Registrar un nuevo pago
export const crearPago = (pago) =>
  api.post("/pagos", pago);

// Consultar los pagos de una venta
export const obtenerPagosPorVenta = (ventaId) =>
  api.get(`/pagos?ventaId=${encodeURIComponent(ventaId)}`);
