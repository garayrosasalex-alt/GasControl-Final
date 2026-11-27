import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

import { obtenerClientes } from "../services/clientesService.js";
import { obtenerProductos } from "../services/productosService.js";
import { obtenerVentas } from "../services/ventasService.js";
import { obtenerPagos } from "../services/pagosService.js";
import { obtenerEnvases } from "../services/envasesService.js";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

const COLORES = ["#1c374d", "#e76f24", "#16a34a"];

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN"
  }).format(valor);

const estiloGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "20px",
  marginBottom: "20px"
};

export default function Dashboard() {
  const { user } = useAuth();
  const esAdmin = user?.rol === "administrador";

  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [envases, setEnvases] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // CARGAR TODOS LOS MÓDULOS
  async function cargarDatos() {
    setCargando(true);
    setError("");

    try {
      const [
        listaClientes,
        listaProductos,
        listaVentas,
        listaPagos,
        listaEnvases
      ] = await Promise.all([
        obtenerClientes(),
        obtenerProductos(),
        obtenerVentas(),
        obtenerPagos(),
        obtenerEnvases()
      ]);

      setClientes(listaClientes);
      setProductos(listaProductos);
      setVentas(listaVentas);
      setPagos(listaPagos);
      setEnvases(listaEnvases);

    } catch {
      setError(
        "No se pudo cargar la información. Verifica que JSON Server esté ejecutándose."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  // INDICADORES GENERALES
  const stockTotal = productos.reduce(
    (total, p) => total + Number(p.stock),
    0
  );

  const totalVendido = ventas.reduce(
    (total, v) => total + Number(v.total),
    0
  );

  const ventasContado = ventas
    .filter((v) => v.tipoPago === "contado")
    .reduce((total, v) => total + Number(v.total), 0);

  const ventasCredito = ventas
    .filter((v) => v.tipoPago === "credito")
    .reduce((total, v) => total + Number(v.total), 0);

  const totalAbonos = pagos.reduce(
    (total, p) => total + Number(p.monto),
    0
  );

  const ingresosCobrados = ventasContado + totalAbonos;

  const deudasPendientes = ventas
    .filter((v) => v.tipoPago === "credito")
    .reduce(
      (total, v) => total + Number(v.saldoPendiente),
      0
    );

  const envasesPendientes = envases.reduce(
    (total, e) => total + Number(e.cantidadPendiente),
    0
  );

  const envasesDevueltos = envases.reduce(
    (total, e) => total + Number(e.cantidadDevuelta),
    0
  );

  const productosStockBajo = productos.filter(
    (p) => Number(p.stock) <= 5
  );

  // VENTAS DEL DÍA - HORA DE PERÚ
  const fechaPeru = (fecha) =>
    new Date(fecha).toLocaleDateString("es-PE", {
      timeZone: "America/Lima"
    });

  const hoy = fechaPeru(new Date());

  const ventasHoy = ventas.filter(
    (v) => fechaPeru(v.fecha) === hoy
  );

  const totalVentasHoy = ventasHoy.reduce(
    (total, v) => total + Number(v.total),
    0
  );

  // DATOS PARA LOS GRÁFICOS
  const datosVentas = [
    {
      nombre: "Contado",
      valor: ventasContado
    },
    {
      nombre: "Crédito",
      valor: ventasCredito
    }
  ];

  const datosInventario = productos.map((p) => ({
    nombre: p.nombre,
    stock: Number(p.stock)
  }));

  const datosFinancieros = [
    {
      nombre: "Cobrado",
      monto: ingresosCobrados
    },
    {
      nombre: "Pendiente",
      monto: deudasPendientes
    }
  ];

  const datosEnvases = [
    {
      nombre: "Devueltos",
      valor: envasesDevueltos
    },
    {
      nombre: "Pendientes",
      valor: envasesPendientes
    }
  ];

  // ÚLTIMAS VENTAS
  const ultimasVentas = [...ventas]
    .sort(
      (a, b) => new Date(b.fecha) - new Date(a.fecha)
    )
    .slice(0, 5);

  return (
    <>
      {/* ENCABEZADO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px"
        }}
      >
        <div>
          <h2>Hola, {user.nombre}</h2>

          <p className="muted">
            Panel de control y resumen de tu distribuidora.
          </p>
          <p className="muted">
            Rol: {esAdmin ? "Administrador" : "Operador"}
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={cargarDatos}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "Actualizar datos"}
        </button>
      </div>

      {cargando && (
        <p className="muted" role="status">
          Cargando información del negocio...
        </p>
      )}

      {error && (
        <div className="card">
          <p className="error" role="alert">{error}</p>

          <button
            className="btn btn-primary"
            onClick={cargarDatos}
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <>
          {/* INDICADORES PRINCIPALES */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "15px",
              marginBottom: "25px"
            }}
          >
            <div className="kpi">
              <span>Clientes registrados</span>
              <strong>{clientes.length}</strong>
            </div>

            <div className="kpi">
              <span>Productos registrados</span>
              <strong>{productos.length}</strong>
            </div>

            <div className="kpi">
              <span>Stock disponible</span>
              <strong>{stockTotal} unidades</strong>
            </div>

            <div className="kpi">
              <span>Ventas de hoy ({ventasHoy.length})</span>
              <strong>
                {formatoMoneda(totalVentasHoy)}
              </strong>
            </div>

            <div className="kpi">
              <span>Total vendido</span>
              <strong>
                {formatoMoneda(totalVendido)}
              </strong>
            </div>

            <div className="kpi">
              <span>Ingresos cobrados</span>
              <strong style={{ color: "#16a34a" }}>
                {formatoMoneda(ingresosCobrados)}
              </strong>
            </div>

            <div className="kpi">
              <span>Deudas pendientes</span>
              <strong style={{ color: "#d97706" }}>
                {formatoMoneda(deudasPendientes)}
              </strong>
            </div>

            <div className="kpi">
              <span>Envases por recuperar</span>
              <strong style={{ color: "#d97706" }}>
                {envasesPendientes}
              </strong>
            </div>
          </div>

          {/* ACCESOS RÁPIDOS */}
          <div
            className="card"
            style={{ marginBottom: "20px" }}
          >
            <h3>Accesos rápidos</h3>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "15px"
              }}
            >
              <Link
                to="/ventas"
                className="btn btn-primary"
              >
                Nueva venta
              </Link>

              <Link
                to="/clientes"
                className="btn btn-primary"
              >
                Gestionar clientes
              </Link>

              <Link
                to="/productos"
                className="btn btn-primary"
              >
                {esAdmin ? "Gestionar inventario" : "Consultar inventario"}
              </Link>

              <Link
                to="/creditos"
                className="btn btn-primary"
              >
                Registrar abono
              </Link>

              <Link
                to="/envases"
                className="btn btn-primary"
              >
                Control de envases
              </Link>

              {esAdmin && (
                <Link to="/reportes" className="btn btn-primary">
                  Ver reportes
                </Link>
              )}
            </div>
          </div>

          {/* ALERTAS DE INVENTARIO */}
          {productosStockBajo.length > 0 && (
            <div
              className="card"
              style={{
                background: "#fff7ed",
                border: "1px solid #fdba74",
                marginBottom: "20px"
              }}
            >
              <h3 style={{ color: "#c2410c" }}>
                Alerta de stock bajo
              </h3>

              {productosStockBajo.map((p) => (
                <p key={p.id}>
                  {p.nombre}: quedan {p.stock} unidades.
                </p>
              ))}

              <Link to="/productos">
                Revisar inventario
              </Link>
            </div>
          )}

          {/* GRÁFICOS */}
          <div style={estiloGrid}>

            {/* VENTAS POR TIPO DE PAGO */}
            <div className="card" style={{ minWidth: 0 }}>
              <h3>Ventas por tipo de pago</h3>

              {totalVendido === 0 ? (
                <p className="muted">
                  No hay ventas registradas.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={datosVentas}
                      dataKey="valor"
                      nameKey="nombre"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {datosVentas.map((item, index) => (
                        <Cell
                          key={item.nombre}
                          fill={COLORES[index]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(valor) =>
                        formatoMoneda(valor)
                      }
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* INVENTARIO */}
            <div className="card" style={{ minWidth: 0 }}>
              <h3>Inventario por producto</h3>

              {productos.length === 0 ? (
                <p className="muted">
                  No hay productos registrados.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={datosInventario}>
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      dataKey="nombre"
                      tick={{ fontSize: 10 }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={65}
                    />

                    <YAxis allowDecimals={false} />

                    <Tooltip />

                    <Bar
                      dataKey="stock"
                      name="Stock disponible"
                      fill="#1c374d"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* RESUMEN FINANCIERO */}
            <div className="card" style={{ minWidth: 0 }}>
              <h3>Ingresos y deudas pendientes</h3>

              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={datosFinancieros}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="nombre" />

                  <YAxis
                    tickFormatter={(valor) => `S/ ${valor}`}
                  />

                  <Tooltip
                    formatter={(valor) =>
                      formatoMoneda(valor)
                    }
                  />

                  <Bar
                    dataKey="monto"
                    name="Importe"
                    radius={[5, 5, 0, 0]}
                  >
                    <Cell fill="#16a34a" />
                    <Cell fill="#e76f24" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* CONTROL DE ENVASES */}
            <div className="card" style={{ minWidth: 0 }}>
              <h3>Estado de los envases</h3>

              {envasesDevueltos + envasesPendientes === 0 ? (
                <p className="muted">
                  No hay préstamos de envases registrados.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={datosEnvases}
                      dataKey="valor"
                      nameKey="nombre"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      <Cell fill="#16a34a" />
                      <Cell fill="#e76f24" />
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* ÚLTIMAS VENTAS */}
          <div className="card">
            <h3>Últimas ventas realizadas</h3>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Total</th>
                    <th>Pago</th>
                    <th>Estado</th>
                  </tr>
                </thead>

                <tbody>
                  {ultimasVentas.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="muted">
                        No hay ventas registradas.
                      </td>
                    </tr>
                  ) : (
                    ultimasVentas.map((v) => (
                      <tr key={v.id}>
                        <td>{fechaPeru(v.fecha)}</td>
                        <td>{v.clienteNombre}</td>
                        <td>{v.productoNombre}</td>
                        <td>{v.cantidad}</td>

                        <td>
                          {formatoMoneda(v.total)}
                        </td>

                        <td>
                          {v.tipoPago === "contado"
                            ? "Contado"
                            : "Crédito"}
                        </td>

                        <td
                          style={{
                            color:
                              v.estado === "pagado"
                                ? "#16a34a"
                                : "#d97706",
                            fontWeight: "bold"
                          }}
                        >
                          {v.estado === "pagado"
                            ? "Pagado"
                            : "Pendiente"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: "15px" }}>
              <Link
                to="/ventas"
                className="btn btn-primary"
              >
                Ver todas las ventas
              </Link>
            </div>
          </div>
        </>
      )}
    </>
  );
}
