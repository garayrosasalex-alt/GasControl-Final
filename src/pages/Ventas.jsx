
import { useEffect, useState } from "react";

import { obtenerClientes } from "../services/clientesService.js";

import {
  obtenerProductos
} from "../services/productosService.js";

import {
  obtenerVentas,
  crearVenta
} from "../services/ventasService.js";

const FORMULARIO_VACIO = {
  clienteId: "",
  productoId: "",
  cantidad: "",
  tipoPago: "contado"
};

export default function Ventas() {
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);

  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");

  // CARGAR CLIENTES, PRODUCTOS Y VENTAS
  async function cargarDatos() {
    const [listaClientes, listaProductos, listaVentas] =
      await Promise.all([
        obtenerClientes(),
        obtenerProductos(),
        obtenerVentas()
      ]);

    setClientes(listaClientes);
    setProductos(listaProductos);
    setVentas(listaVentas);

    return listaProductos;
  }

  useEffect(() => {
    cargarDatos()
      .catch(() => {
        setErrorCarga("No se pudieron cargar los datos.");
      })
      .finally(() => setCargando(false));
  }, []);

  // PRODUCTO SELECCIONADO
  const productoSeleccionado = productos.find(
    (p) => String(p.id) === formulario.productoId
  );

  const cantidad = Number(formulario.cantidad);

  const precioUnitario = productoSeleccionado
    ? Number(productoSeleccionado.precio)
    : 0;

  const total =
    Number.isInteger(cantidad) && cantidad > 0
      ? precioUnitario * cantidad
      : 0;

  // INDICADORES DE VENTAS
  const totalVentas = ventas.reduce(
    (acumulado, venta) => acumulado + Number(venta.total),
    0
  );

  const ventasContado = ventas
    .filter((v) => v.tipoPago === "contado")
    .reduce((total, v) => total + Number(v.total), 0);

  const ventasCredito = ventas
    .filter((v) => v.tipoPago === "credito")
    .reduce((total, v) => total + Number(v.total), 0);

  // CAMBIAR FORMULARIO
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));

    setError("");
    setMensaje("");
  }

  // REGISTRAR VENTA DESDE EL BACKEND
  async function registrarVenta(evento) {
    evento.preventDefault();
    if (guardando || cargando || errorCarga) return;

    setError("");
    setMensaje("");

    const cliente = clientes.find(
      (c) => String(c.id) === formulario.clienteId
    );

    if (!cliente) {
      setError("Selecciona un cliente.");
      return;
    }
    if (!productoSeleccionado) {
      setError("Selecciona un producto.");
      return;
    }
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
      setError("Ingresa una cantidad entera mayor a cero.");
      return;
    }
    if (cantidad > Number(productoSeleccionado.stock)) {
      setError("No hay suficiente stock disponible.");
      return;
    }

    setGuardando(true);
    try {
      await crearVenta({
        clienteId: cliente.id,
        productoId: productoSeleccionado.id,
        cantidad,
        tipoPago: formulario.tipoPago,
        precioUnitario
      });

      setFormulario({ ...FORMULARIO_VACIO });
      setMensaje("Venta registrada correctamente. Stock actualizado.");

      try {
        await cargarDatos();
      } catch {
        setErrorCarga("La venta fue registrada, pero no se pudieron actualizar los datos. Recarga la página.");
      }
    } catch (error) {
      const detalle = error.message || "No se pudo completar la operación.";
      setError(
        !error.status || error.status >= 500
          ? `${detalle} Verifica el historial antes de reintentar.`
          : detalle
      );
      try {
        await cargarDatos();
      } catch {
        setErrorCarga("No se pudieron actualizar los datos. Recarga la página.");
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <h2>Gestión de ventas</h2>

      {/* INDICADORES */}
      {!cargando && !errorCarga && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(160px, 1fr))",
            gap: "15px",
            marginBottom: "20px"
          }}
        >
          <div className="card">
            <p>Ventas registradas</p>
            <h2>{ventas.length}</h2>
          </div>

          <div className="card">
            <p>Total vendido</p>
            <h2>S/ {totalVentas.toFixed(2)}</h2>
          </div>

          <div className="card">
            <p>Ventas al contado</p>
            <h2 style={{ color: "#16a34a" }}>
              S/ {ventasContado.toFixed(2)}
            </h2>
          </div>

          <div className="card">
            <p>Ventas a crédito</p>
            <h2 style={{ color: "#d97706" }}>
              S/ {ventasCredito.toFixed(2)}
            </h2>
          </div>
        </div>
      )}

      {cargando && (
        <p className="muted">Cargando información...</p>
      )}

      {errorCarga && (
        <p className="error" role="alert">{errorCarga}</p>
      )}

      {/* FORMULARIO DE VENTAS */}
      <form
        className="card form-grid"
        onSubmit={registrarVenta}
        noValidate
      >
        <h3>Registrar venta</h3>

        <div>
          <label htmlFor="clienteId">Cliente</label>

          <select
            id="clienteId"
            name="clienteId"
            value={formulario.clienteId}
            onChange={manejarCambio}
            disabled={guardando || cargando}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #94a3b8",
              borderRadius: "6px"
            }}
          >
            <option value="">Seleccionar cliente</option>

            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="productoId">Producto</label>

          <select
            id="productoId"
            name="productoId"
            value={formulario.productoId}
            onChange={manejarCambio}
            disabled={guardando || cargando}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #94a3b8",
              borderRadius: "6px"
            }}
          >
            <option value="">Seleccionar producto</option>

            {productos.map((p) => (
              <option
                key={p.id}
                value={p.id}
                disabled={Number(p.stock) <= 0}
              >
                {p.nombre} - Stock: {p.stock}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cantidad">Cantidad</label>

          <input
            id="cantidad"
            name="cantidad"
            type="number"
            min="1"
            step="1"
            value={formulario.cantidad}
            onChange={manejarCambio}
            disabled={guardando}
            placeholder="Ingrese cantidad"
          />
        </div>

        <div>
          <label htmlFor="tipoPago">Tipo de pago</label>

          <select
            id="tipoPago"
            name="tipoPago"
            value={formulario.tipoPago}
            onChange={manejarCambio}
            disabled={guardando}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #94a3b8",
              borderRadius: "6px"
            }}
          >
            <option value="contado">Contado</option>
            <option value="credito">Crédito</option>
          </select>
        </div>

        {/* RESUMEN DE LA VENTA */}
        <div
          className="full"
          style={{
            backgroundColor: "#f1f5f9",
            padding: "15px",
            borderRadius: "8px"
          }}
        >
          <p>
            Precio unitario: S/ {precioUnitario.toFixed(2)}
          </p>

          <p>
            Stock disponible:{" "}
            {productoSeleccionado?.stock ?? 0} unidades
          </p>

          <h2 style={{ color: "#1c374d" }}>
            Total: S/ {total.toFixed(2)}
          </h2>
        </div>

        {error && (
          <p className="error full" role="alert">
            {error}
          </p>
        )}

        {mensaje && (
          <p className="ok full" role="status">
            {mensaje}
          </p>
        )}

        <div className="full">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={
              guardando || cargando || Boolean(errorCarga)
            }
          >
            {guardando
              ? "Registrando..."
              : "Registrar venta"}
          </button>
        </div>
      </form>

      {/* HISTORIAL DE VENTAS */}
      <div className="card">
        <h3>Historial de ventas ({ventas.length})</h3>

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
              {ventas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    No hay ventas registradas.
                  </td>
                </tr>
              ) : (
                [...ventas].reverse().map((v) => (
                  <tr key={v.id}>
                    <td>
                      {new Date(v.fecha).toLocaleString("es-PE")}
                    </td>

                    <td>{v.clienteNombre}</td>
                    <td>{v.productoNombre}</td>
                    <td>{v.cantidad}</td>

                    <td>
                      S/ {Number(v.total).toFixed(2)}
                    </td>

                    <td>
                      {v.tipoPago === "contado"
                        ? "Contado"
                        : "Crédito"}
                    </td>

                    <td>
                      <span
                        style={{
                          fontWeight: "bold",
                          color:
                            v.estado === "pagado"
                              ? "#16a34a"
                              : "#d97706"
                        }}
                      >
                        {v.estado === "pagado"
                          ? "Pagado"
                          : "Pendiente"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
