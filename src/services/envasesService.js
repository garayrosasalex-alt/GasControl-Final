
import { api } from "./api.js";

// Consultar todos los préstamos de envases
export const obtenerEnvases = () =>
  api.get("/envases");

// Consultar un préstamo por ID
export const obtenerEnvase = (id) =>
  api.get(`/envases/${id}`);

// Registrar un préstamo
export const crearEnvase = (envase) =>
  api.post("/envases", envase);

// Actualizar préstamo y devoluciones
export const actualizarEnvase = (id, envase) =>
  api.put(`/envases/${id}`, envase);
