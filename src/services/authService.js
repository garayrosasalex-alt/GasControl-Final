
import { api } from "./api.js";

import {
  guardarToken,
  obtenerToken,
  eliminarToken,
} from "./sessionService.js";

// Iniciar sesión mediante el servidor seguro
export async function iniciarSesion(usuario, password) {
  const respuesta = await api.post("/auth/login", {
    usuario,
    password,
  });

  if (!respuesta?.token || !respuesta?.usuario) {
    throw new Error(
      "El servidor devolvió una respuesta de autenticación inválida."
    );
  }

  guardarToken(respuesta.token);

  return respuesta.usuario;
}

// Validar la sesión con el servidor
export async function verificarSesion() {
  const token = obtenerToken();

  if (!token) {
    return null;
  }

  return await api.get("/auth/me");
}

// Cerrar sesión
export function cerrarSesion() {
  eliminarToken();
}
