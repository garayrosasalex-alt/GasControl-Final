
import { useEffect, useState } from "react";

import {
  obtenerVentas
} from "../services/ventasService.js";

import {
  obtenerPagos,
  crearPago
} from "../services/pagosService.js";

export default function Creditos() {
  const [creditos, setCreditos] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [ventaId, setVentaId] = useState("");
  const [abono, setAbono] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);

  // Cargar créditos e historial de pagos
  async function cargarDatos() {
    const [ventas, listaPagos] = await Promise.all([
      obtenerVentas(),
      obtenerPagos()
    ]);

    setCreditos(
      ventas.filter((v) => v.tipoPago === "credito")
    );

    setPagos(listaPagos);
    setErrorCarga(false);
  }

  useEffect(() => {
    cargarDatos()
      .catch(() => {
        setError("No se pudieron cargar los créditos.");
        setErrorCarga(true);
      })
      .finally(() => setCargando(false));
  }, []);

  // Créditos pendientes
  const pendientes = creditos.filter(
    (c) => Number(c.saldoPendiente) > 0
  );

  // Crédito seleccionado
  const creditoSeleccionado = pendientes.find(
    (c) => String(c.id) === ventaId
  );

  // Indicadores
  const totalCreditos = creditos.reduce(
    (total, c) => total + Number(c.total),
    0
  );

  const totalPendiente = creditos.reduce(
    (total, c) => total + Number(c.saldoPendiente),
    0
  );

  const totalCobrado = totalCreditos - totalPendiente;

  const montoAbono = Number(abono);

  const abonoValido =
    Number.isFinite(montoAbono) &&
    montoAbono > 0 &&
    Math.abs(montoAbono * 100 -
      Math.round(montoAbono * 100)) < 0.000001;

  const nuevoSaldo = creditoSeleccionado
    ? Math.max(
        0,
        Number(creditoSeleccionado.saldoPendiente) -
          (abonoValido ? montoAbono : 0)
      )
    : 0;

  // Registrar un abono
  async function registrarAbono(evento) {
    evento.preventDefault();

    if (guardando || cargando || errorCarga) return;

    setError("");
    setMensaje("");

    if (!creditoSeleccionado) {
      setError("Selecciona un crédito pendiente.");
      return;
    }

    if (!abonoValido) {
      setError(
        "Ingresa un monto mayor a cero con máximo dos decimales."
      );
      return;
    }

    if (
      montoAbono >
      Number(creditoSeleccionado.saldoPendiente)
    ) {
      setError("El abono no puede superar la deuda.");
      return;
    }

    setGuardando(true);

    try {
      const pago = await crearPago({
        ventaId: creditoSeleccionado.id,
        monto: montoAbono,
        saldoAnterior: Number(creditoSeleccionado.saldoPendiente)
      });
      setVentaId("");
      setAbono("");
      setMensaje(pago.saldoRestante === 0
        ? "Deuda pagada completamente."
        : "Abono registrado correctamente.");
      try {
        await cargarDatos();
      } catch {
        setErrorCarga(true);
        setError("Pago registrado. Recarga la página para actualizar la vista.");
      }
    } catch (error) {
      setError((error.message || "No se pudo confirmar el pago.") +
        " Verifica el historial antes de reintentar.");
      try {
        await cargarDatos();
      } catch {
        setErrorCarga(true);
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <h2>Gestión de créditos</h2>

      {/* INDICADORES */}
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
          <p>Créditos registrados</p>
          <h2>{creditos.length}</h2>
        </div>

        <div className="card">
          <p>Total de créditos</p>
          <h2>S/ {totalCreditos.toFixed(2)}</h2>
        </div>

        <div className="card">
          <p>Total pendiente</p>
          <h2 style={{ color: "#d97706" }}>
            S/ {totalPendiente.toFixed(2)}
          </h2>
        </div>

        <div className="card">
          <p>Total cobrado</p>
          <h2 style={{ color: "#16a34a" }}>
            S/ {totalCobrado.toFixed(2)}
          </h2>
        </div>
      </div>

      {cargando && (
        <p className="muted">Cargando créditos...</p>
      )}

      {/* FORMULARIO DE ABONOS */}
      <form
        className="card form-grid"
        onSubmit={registrarAbono}
        noValidate
      >
        <h3 className="full">Registrar abono</h3>

        <div>
          <label htmlFor="ventaId">
            Seleccionar crédito
          </label>

          <select
            id="ventaId"
            value={ventaId}
            disabled={guardando || cargando || errorCarga}
            onChange={(e) => {
              setVentaId(e.target.value);
              setAbono("");
              setError("");
              setMensaje("");
            }}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #94a3b8",
              borderRadius: "6px"
            }}
          >
            <option value="">
              Seleccionar deuda pendiente
            </option>

            {pendientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.clienteNombre} - Venta #{c.id} -
                S/ {Number(c.saldoPendiente).toFixed(2)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="abono">Monto del abono</label>

          <input
            id="abono"
            type="number"
            min="0.01"
            step="0.01"
            value={abono}
            disabled={guardando}
            placeholder="Ingrese monto"
            onChange={(e) => {
              setAbono(e.target.value);
              setError("");
              setMensaje("");
            }}
          />
        </div>

        <div
          className="full"
          style={{
            backgroundColor: "#f1f5f9",
            padding: "15px",
            borderRadius: "8px"
          }}
        >
          <p>
            Cliente:{" "}
            {creditoSeleccionado?.clienteNombre || "-"}
          </p>

          <p>
            Producto:{" "}
            {creditoSeleccionado?.productoNombre || "-"}
          </p>

          <p>
            Deuda actual: S/{" "}
            {Number(
              creditoSeleccionado?.saldoPendiente || 0
            ).toFixed(2)}
          </p>

          <h2 style={{ color: "#1c374d" }}>
            Saldo restante: S/ {nuevoSaldo.toFixed(2)}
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
              guardando ||
              cargando ||
              errorCarga ||
              pendientes.length === 0
            }
          >
            {guardando
              ? "Registrando..."
              : "Registrar abono"}
          </button>
        </div>
      </form>

      {/* TABLA DE CRÉDITOS */}
      <div className="card">
        <h3>Historial de créditos</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Producto</th>
                <th>Total</th>
                <th>Saldo pendiente</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {creditos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No hay créditos registrados.
                  </td>
                </tr>
              ) : (
                creditos.map((c) => (
                  <tr key={c.id}>
                    <td>{c.clienteNombre}</td>
                    <td>{c.productoNombre}</td>

                    <td>
                      S/ {Number(c.total).toFixed(2)}
                    </td>

                    <td>
                      S/{" "}
                      {Number(c.saldoPendiente).toFixed(2)}
                    </td>

                    <td
                      style={{
                        color:
                          c.estado === "pagado"
                            ? "#16a34a"
                            : "#d97706",
                        fontWeight: "bold"
                      }}
                    >
                      {c.estado === "pagado"
                        ? "Pagado"
                        : "Pendiente"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTORIAL DE PAGOS */}
      <div className="card">
        <h3>Historial de pagos ({pagos.length})</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Abono</th>
                <th>Saldo anterior</th>
                <th>Saldo restante</th>
              </tr>
            </thead>

            <tbody>
              {pagos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No hay pagos registrados.
                  </td>
                </tr>
              ) : (
                [...pagos].reverse().map((p) => (
                  <tr key={p.id}>
                    <td>
                      {new Date(p.fecha).toLocaleString(
                        "es-PE"
                      )}
                    </td>

                    <td>{p.clienteNombre}</td>

                    <td>
                      S/ {Number(p.monto).toFixed(2)}
                    </td>

                    <td>
                      S/{" "}
                      {Number(p.saldoAnterior).toFixed(2)}
                    </td>

                    <td>
                      S/{" "}
                      {Number(p.saldoRestante).toFixed(2)}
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
