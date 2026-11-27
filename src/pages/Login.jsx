
import { useState } from "react";

import {
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {

  const { user, login, cargandoSesion } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const destino =
    location.state?.from?.pathname ?? "/dashboard";

  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  // Verificar sesión existente
  if (cargandoSesion) {
    return (
      <div className="loading-screen" role="status">
        <div
          className="loading-spinner"
          aria-hidden="true"
        ></div>

        <h3>Verificando sesión...</h3>
        <p>Por favor, espere un momento.</p>
      </div>
    );
  }

  // Redirigir si ya existe una sesión
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function manejarEnvio(evento) {

    evento.preventDefault();

    if (cargando) return;

    setError("");

    // Validar campos obligatorios
    if (!usuario.trim() || !password) {
      setError("Ingresa tu usuario y tu contraseña.");
      return;
    }

    setCargando(true);

    try {

      await login(usuario.trim(), password);

      navigate(destino, { replace: true });

    } catch (e) {

      if (e.status === 401) {

        setError("Usuario o contraseña incorrectos.");

      } else if (e.status === 429) {

        setError(
          "Demasiados intentos. Inténtalo en 15 minutos."
        );

      } else {

        setError(
          e.message || "No se pudo iniciar sesión."
        );

      }

    } finally {

      setCargando(false);

    }
  }

  return (
    <div className="login-page">

      <form
        className="card login-card"
        onSubmit={manejarEnvio}
        aria-busy={cargando}
      >

        <h2>Iniciar sesión</h2>

        <label htmlFor="usuario">Usuario</label>

        <input
          id="usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          autoComplete="username"
          maxLength={100}
          disabled={cargando}
          required
        />

        <label htmlFor="password">Contraseña</label>

        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={cargando}
          required
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn btn-primary"
          type="submit"
          disabled={cargando}
        >
          {cargando ? "Ingresando..." : "Ingresar"}
        </button>

      </form>

    </div>
  );
}
