
import { api } from "./api.js";

// CONSULTAR: obtener todos los clientes
export const obtenerClientes = () =>
  api.get("/clientes");

// CREAR: registrar un nuevo cliente
export const crearCliente = (cliente) =>
  api.post("/clientes", cliente);

// ACTUALIZAR: modificar un cliente existente
export const actualizarCliente = (id, cliente) =>
  api.put(`/clientes/${id}`, cliente);

// ELIMINAR: borrar un cliente por su ID
export const eliminarCliente = (id) =>
  api.delete(`/clientes/${id}`);

