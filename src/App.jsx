
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

// Carga dinámica de páginas
const Home = lazy(() => import("./pages/Home.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Clientes = lazy(() => import("./pages/Clientes.jsx"));
const Productos = lazy(() => import("./pages/Productos.jsx"));
const Ventas = lazy(() => import("./pages/Ventas.jsx"));
const Creditos = lazy(() => import("./pages/Creditos.jsx"));
const Envases = lazy(() => import("./pages/Envases.jsx"));
const Reportes = lazy(() => import("./pages/Reportes.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

// Roles autorizados
const ROLES_NEGOCIO = ["administrador", "operador"];
const ROLES_ADMIN = ["administrador"];

// Pantalla de carga
function Loading() {
  return (
    <div className="loading-screen" role="status">

      <div
        className="loading-spinner"
        aria-hidden="true"
      ></div>

      <h3>Cargando GasControl...</h3>

      <p>Por favor, espere un momento.</p>

    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>

      <Routes>

        {/* Rutas públicas */}
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        {/* Rutas protegidas */}
        <Route
          element={
            <ProtectedRoute roles={ROLES_NEGOCIO}>
              <Layout />
            </ProtectedRoute>
          }
        >

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/clientes"
            element={<Clientes />}
          />

          <Route
            path="/productos"
            element={<Productos />}
          />

          <Route
            path="/ventas"
            element={<Ventas />}
          />

          <Route
            path="/creditos"
            element={<Creditos />}
          />

          <Route
            path="/envases"
            element={<Envases />}
          />

          {/* Ruta exclusiva del administrador */}
          <Route
            path="/reportes"
            element={
              <ProtectedRoute roles={ROLES_ADMIN}>
                <Reportes />
              </ProtectedRoute>
            }
          />

        </Route>

        {/* Página no encontrada */}
        <Route path="*" element={<NotFound />} />

      </Routes>

    </Suspense>
  );
}
