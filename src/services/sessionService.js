
const CLAVE_TOKEN = "gascontrol_token";

// Guardar token de autenticación
export function guardarToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("Token de autenticación inválido");
  }

  sessionStorage.setItem(CLAVE_TOKEN, token);
}

// Obtener token
export function obtenerToken() {
  return sessionStorage.getItem(CLAVE_TOKEN);
}

// Eliminar token y sesión anterior
export function eliminarToken() {
  sessionStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem("gascontrol_usuario");
}

// Notificar que la sesión ha expirado
export function notificarSesionExpirada() {
  eliminarToken();

  window.dispatchEvent(
    new Event("gascontrol:sesion-expirada")
  );
}
