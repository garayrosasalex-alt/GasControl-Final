
import { api } from "./api.js";

// CONSULTAR: obtener todos los productos
export const obtenerProductos = () =>
  api.get("/productos");

// CREAR: registrar un nuevo producto
export const crearProducto = (producto) =>
  api.post("/productos", producto);

// ACTUALIZAR: modificar un producto existente
export const actualizarProducto = (id, producto) =>
  api.put(`/productos/${id}`, producto);

// ELIMINAR: borrar un producto por su ID
export const eliminarProducto = (id) =>
  api.delete(`/productos/${id}`);
