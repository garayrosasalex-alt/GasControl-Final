
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import {
  iniciarSesion,
  verificarSesion,
  cerrarSesion,
} from "../services/authService.js";

import {
  obtenerToken,
} from "../services/sessionService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  // Validar sesión al iniciar la aplicación
  useEffect(() => {

    let activo = true;

    async function cargarSesion() {

      const tokenInicial = obtenerToken();

      try {

        const usuario = await verificarSesion();

        if (activo && obtenerToken() === tokenInicial) {
          setUser(usuario);
        }

      } catch (error) {

        if (activo && obtenerToken() === tokenInicial) {
          cerrarSesion();
          setUser(null);
        }

      } finally {

        if (activo) {
          setCargandoSesion(false);
        }

      }
    }

    // Detectar sesiones inválidas o expiradas
    function manejarSesionExpirada() {
      setUser(null);
      setCargandoSesion(false);
    }

    window.addEventListener(
      "gascontrol:sesion-expirada",
      manejarSesionExpirada
    );

    cargarSesion();

    return () => {

      activo = false;

      window.removeEventListener(
        "gascontrol:sesion-expirada",
        manejarSesionExpirada
      );

    };

  }, []);

  // Iniciar sesión
  async function login(usuario, password) {

    const encontrado = await iniciarSesion(
      usuario,
      password
    );

    setUser(encontrado);

    return encontrado;

  }

  // Cerrar sesión
  function logout() {

    cerrarSesion();

    setUser(null);

  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        cargandoSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook personalizado de autenticación
export function useAuth() {

  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth debe usarse dentro de AuthProvider"
    );
  }

  return contexto;

}
