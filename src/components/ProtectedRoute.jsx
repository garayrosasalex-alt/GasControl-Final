
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children, roles }) {

  const { user, cargandoSesion } = useAuth();
  const location = useLocation();

  // Esperar la validación de la sesión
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

  // Verificar autenticación
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Verificar permisos según el rol
  if (roles && !roles.includes(user.rol)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
