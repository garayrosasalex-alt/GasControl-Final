
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Wallet,
  Cylinder,
  ChartNoAxesCombined,
  LogOut,
  Flame,
  UserCircle,
} from "lucide-react";

export default function Layout() {

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function cerrarSesion() {
    logout();
    navigate("/login", { replace: true });
  }

  // Roles autorizados para cada módulo
  const menu = [
    {
      ruta: "/dashboard",
      nombre: "Dashboard",
      Icono: LayoutDashboard,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/clientes",
      nombre: "Clientes",
      Icono: Users,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/productos",
      nombre: "Productos",
      Icono: Package,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/ventas",
      nombre: "Ventas",
      Icono: ShoppingCart,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/creditos",
      nombre: "Créditos",
      Icono: Wallet,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/envases",
      nombre: "Envases",
      Icono: Cylinder,
      roles: ["administrador", "operador"],
    },
    {
      ruta: "/reportes",
      nombre: "Reportes",
      Icono: ChartNoAxesCombined,
      roles: ["administrador"],
    },
  ];

  // Filtrar menú según el rol del usuario
  const menuPermitido = menu.filter((opcion) =>
    opcion.roles.includes(user?.rol)
  );

  return (
    <div className="app-shell">

      <header className="topbar">

        <span
          className="brand"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <Flame
            size={30}
            color="#f97316"
            aria-hidden="true"
          />

          GasControl
        </span>

        <div className="topbar-user">

          <UserCircle size={28} aria-hidden="true" />

          <span>
            {user.nombre} ·{" "}
            <em>
              {user.rol === "administrador"
                ? "Administrador"
                : "Operador"}
            </em>
          </span>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={cerrarSesion}
          >
            <LogOut size={18} aria-hidden="true" />
            Cerrar sesión
          </button>

        </div>

      </header>

      <div className="body">

        <nav
          className="sidebar"
          aria-label="Menú principal"
        >

          {menuPermitido.map(
            ({ ruta, nombre, Icono }) => (

              <NavLink key={ruta} to={ruta}>

                <Icono
                  size={21}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>{nombre}</span>

              </NavLink>

            )
          )}

        </nav>

        <main className="content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
