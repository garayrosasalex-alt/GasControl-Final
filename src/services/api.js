
import {
  obtenerToken,
  notificarSesionExpirada,
} from "./sessionService.js";

const BASE_URL = (
  import.meta.env.VITE_API_URL?.trim() ||
  "http://localhost:3001"
).replace(/\/+$/, "");

const TIMEOUT = 15000;

// Mensajes personalizados según el estado HTTP
function obtenerMensajeError(status) {
  const mensajes = {
    400: "La solicitud contiene datos incorrectos.",
    401: "Tu sesión no es válida o ha expirado.",
    403: "No tienes permisos para realizar esta operación.",
    404: "El registro solicitado no existe.",
    409: "Existe un conflicto con los datos registrados.",
    422: "Los datos ingresados no son válidos.",
    429: "Demasiadas solicitudes. Intenta nuevamente.",
    500: "Ocurrió un error interno en el servidor.",
    502: "El servidor no está disponible.",
    503: "El servicio no está disponible temporalmente.",
    504: "El servidor tardó demasiado en responder.",
  };

  return mensajes[status] ||
    `Error del servidor (${status}).`;
}

// Función centralizada para solicitudes HTTP
async function request(path, options = {}) {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, TIMEOUT);

  const endpoint = path.startsWith("/")
    ? path
    : `/${path}`;

  try {
    // Identificar rutas públicas
    const esLogin = endpoint === "/auth/login";

    const esRutaPublica =
      esLogin || endpoint === "/health";

    // Obtener token para rutas protegidas
    const token = esRutaPublica
      ? null
      : obtenerToken();

    const respuesta = await fetch(
      `${BASE_URL}${endpoint}`,
      {
        ...options,

        signal: controller.signal,

        headers: {
          Accept: "application/json",

          ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),

          ...options.headers,

          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      }
    );

    // Validar respuesta HTTP
    if (!respuesta.ok) {
      let mensaje = obtenerMensajeError(
        respuesta.status
      );

      // Obtener mensaje enviado por el servidor
      try {
        const datosError = await respuesta.json();

        if (typeof datosError?.mensaje === "string") {
          mensaje = datosError.mensaje;
        }
      } catch {
        // Mantener mensaje predeterminado
      }

      // Sesión inválida o expirada
      if (
        respuesta.status === 401 &&
        !esRutaPublica &&
        obtenerToken() === token
      ) {
        notificarSesionExpirada();
      }

      const error = new Error(mensaje);

      error.status = respuesta.status;

      throw error;
    }

    // Respuestas sin contenido
    if (respuesta.status === 204) {
      return null;
    }

    const contenido = await respuesta.text();

    if (!contenido.trim()) {
      return null;
    }

    try {
      return JSON.parse(contenido);
    } catch {
      throw new Error(
        "El servidor devolvió una respuesta no válida."
      );
    }

  } catch (error) {

    if (error.name === "AbortError") {
      throw new Error(
        "El servidor tardó demasiado en responder. Verifica el resultado de la operación antes de volver a intentarlo."
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        "No se pudo conectar con el servidor. Verifica tu conexión o el estado de la API."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

// Métodos disponibles para todos los módulos
export const api = {

  get: (path) =>
    request(path, {
      method: "GET",
    }),

  post: (path, cuerpo) =>
    request(path, {
      method: "POST",
      body: JSON.stringify(cuerpo),
    }),

  put: (path, cuerpo) =>
    request(path, {
      method: "PUT",
      body: JSON.stringify(cuerpo),
    }),

  patch: (path, cuerpo) =>
    request(path, {
      method: "PATCH",
      body: JSON.stringify(cuerpo),
    }),

  delete: (path) =>
    request(path, {
      method: "DELETE",
    }),
};

