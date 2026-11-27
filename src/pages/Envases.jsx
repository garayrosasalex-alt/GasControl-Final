
import { useEffect, useState } from "react";

import { obtenerClientes } from "../services/clientesService.js";
import { obtenerProductos } from "../services/productosService.js";

import {
  obtenerEnvases,
  obtenerEnvase,
  crearEnvase,
  actualizarEnvase
} from "../services/envasesService.js";

const FORMULARIO_VACIO = {
  clienteId: "",
  productoId: "",
  cantidad: ""
};

const estiloSelect = {
  width: "100%",
  padding: "10px",
  border: "1px solid #94a3b8",
  borderRadius: "6px"
};

export default function Envases() {
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [envases, setEnvases] = useState([]);

  const [formulario, setFormulario] =
    useState(FORMULARIO_VACIO);

  const [prestamoId, setPrestamoId] = useState("");
  const [devolucion, setDevolucion] = useState("");

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);

  // CARGAR INFORMACIÓN
  async function cargarDatos() {
    const [listaClientes, listaProductos, listaEnvases] =
      await Promise.all([
        obtenerClientes(),
        obtenerProductos(),
        obtenerEnvases()
      ]);

    setClientes(listaClientes);
    setProductos(listaProductos);
    setEnvases(listaEnvases);
    setErrorCarga(false);
  }

  useEffect(() => {
    cargarDatos()
      .catch(() => {
        setError("No se pudieron cargar los datos.");
        setErrorCarga(true);
      })
      .finally(() => setCargando(false));
  }, []);

  // INDICADORES
  const totalPrestados = envases.reduce(
    (total, e) => total + Number(e.cantidadPrestada),
    0
  );

  const totalDevueltos = envases.reduce(
    (total, e) => total + Number(e.cantidadDevuelta),
    0
  );

  const totalPendientes = envases.reduce(
    (total, e) => total + Number(e.cantidadPendiente),
    0
  );

  const pendientes = envases.filter(
    (e) => Number(e.cantidadPendiente) > 0
  );

  const prestamoSeleccionado = pendientes.find(
    (e) => String(e.id) === prestamoId
  );

  // CAMBIOS DEL FORMULARIO
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));

    setError("");
    setMensaje("");
  }

  // REGISTRAR PRÉSTAMO
  async function registrarPrestamo(evento) {
    evento.preventDefault();

    if (guardando || cargando || errorCarga) return;

    setError("");
    setMensaje("");

    const cliente = clientes.find(
      (c) => String(c.id) === formulario.clienteId
    );

    const producto = productos.find(
      (p) => String(p.id) === formulario.productoId
    );

    const cantidad = Number(formulario.cantidad);

    if (!cliente) {
      setError("Selecciona un cliente.");
      return;
    }

    if (!producto) {
      setError("Selecciona un tipo de envase.");
      return;
    }

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      setError("Ingresa una cantidad entera mayor a cero.");
      return;
    }

    setGuardando(true);

    try {
      const nuevoPrestamo = {
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        productoId: producto.id,
        productoNombre: producto.nombre,
        cantidadPrestada: cantidad,
        cantidadDevuelta: 0,
        cantidadPendiente: cantidad,
        estado: "pendiente",
        fechaPrestamo: new Date().toISOString(),
        fechaDevolucion: null,
        devoluciones: []
      };

      const registrado = await crearEnvase(nuevoPrestamo);

      setEnvases((anteriores) => [
        ...anteriores,
        registrado
      ]);

      setFormulario({ ...FORMULARIO_VACIO });

      setMensaje("Préstamo registrado correctamente.");

    } catch {
      setError(
        "No se confirmó el préstamo. Verifica el historial antes de reintentar."
      );
    } finally {
      setGuardando(false);
    }
  }

  // REGISTRAR DEVOLUCIÓN
  async function registrarDevolucion(evento) {
    evento.preventDefault();

    if (guardando || cargando || errorCarga) return;

    setError("");
    setMensaje("");

    if (!prestamoSeleccionado) {
      setError("Selecciona un préstamo pendiente.");
      return;
    }

    const cantidad = Number(devolucion);

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      setError("Ingresa una cantidad válida.");
      return;
    }

    if (
      cantidad >
      Number(prestamoSeleccionado.cantidadPendiente)
    ) {
      setError(
        "La devolución no puede superar los envases pendientes."
      );
      return;
    }

    setGuardando(true);

    try {
      const prestamoActual = await obtenerEnvase(
        prestamoSeleccionado.id
      );

      if (
        cantidad >
        Number(prestamoActual.cantidadPendiente)
      ) {
        await cargarDatos();
        setError("La cantidad pendiente ha cambiado.");
        return;
      }

      const nuevoPendiente =
        Number(prestamoActual.cantidadPendiente) -
        cantidad;

      const fecha = new Date().toISOString();

      const actualizado = await actualizarEnvase(
        prestamoActual.id,
        {
          ...prestamoActual,

          cantidadDevuelta:
            Number(prestamoActual.cantidadDevuelta) +
            cantidad,

          cantidadPendiente: nuevoPendiente,

          estado:
            nuevoPendiente === 0
              ? "devuelto"
              : "pendiente",

          fechaDevolucion: fecha,

          devoluciones: [
            ...(prestamoActual.devoluciones || []),
            {
              cantidad: cantidad,
              fecha: fecha
            }
          ]
        }
      );

      setEnvases((anteriores) =>
        anteriores.map((e) =>
          String(e.id) === String(actualizado.id)
            ? actualizado
            : e
        )
      );

      setPrestamoId("");
      setDevolucion("");

      setMensaje(
        nuevoPendiente === 0
          ? "Todos los envases fueron devueltos."
          : "Devolución parcial registrada correctamente."
      );

    } catch {
      setError(
        "No se confirmó la devolución. Verifica los registros antes de reintentar."
      );
    } finally {
      setGuardando(false);
    }
  }

  // HISTORIAL DE DEVOLUCIONES
  const historialDevoluciones = envases.flatMap(
    (e) =>
      (e.devoluciones || []).map((d, indice) => ({
        ...d,
        clave: `${e.id}-${indice}`,
        clienteNombre: e.clienteNombre,
        productoNombre: e.productoNombre
      }))
  ).sort(
    (a, b) => new Date(b.fecha) - new Date(a.fecha)
  );

  return (
    <>
      <h2>Control de envases</h2>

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
          <p>Préstamos registrados</p>
          <h2>{envases.length}</h2>
        </div>

        <div className="card">
          <p>Envases prestados</p>
          <h2>{totalPrestados}</h2>
        </div>

        <div className="card">
          <p>Envases devueltos</p>
          <h2 style={{ color: "#16a34a" }}>
            {totalDevueltos}
          </h2>
        </div>

        <div className="card">
          <p>Envases pendientes</p>
          <h2 style={{ color: "#d97706" }}>
            {totalPendientes}
          </h2>
        </div>
      </div>

      {cargando && (
        <p className="muted">Cargando información...</p>
      )}

      {error && (
        <p className="error" role="alert">{error}</p>
      )}

      {mensaje && (
        <p className="ok" role="status">{mensaje}</p>
      )}

      {/* REGISTRAR PRÉSTAMO */}
      <form
        className="card form-grid"
        onSubmit={registrarPrestamo}
        noValidate
      >
        <h3 className="full">Registrar préstamo</h3>

        <div>
          <label htmlFor="clienteId">Cliente</label>

          <select
            id="clienteId"
            name="clienteId"
            value={formulario.clienteId}
            onChange={manejarCambio}
            style={estiloSelect}
            disabled={guardando || cargando || errorCarga}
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
          <label htmlFor="productoId">
            Tipo de envase
          </label>

          <select
            id="productoId"
            name="productoId"
            value={formulario.productoId}
            onChange={manejarCambio}
            style={estiloSelect}
            disabled={guardando || cargando || errorCarga}
          >
            <option value="">Seleccionar envase</option>

            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cantidad">
            Cantidad prestada
          </label>

          <input
            id="cantidad"
            name="cantidad"
            type="number"
            min="1"
            step="1"
            value={formulario.cantidad}
            onChange={manejarCambio}
            placeholder="Ingrese cantidad"
            disabled={guardando}
          />
        </div>

        <div className="full">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={guardando || cargando || errorCarga}
          >
            {guardando
              ? "Procesando..."
              : "Registrar préstamo"}
          </button>
        </div>
      </form>

      {/* REGISTRAR DEVOLUCIÓN */}
      <form
        className="card form-grid"
        onSubmit={registrarDevolucion}
        noValidate
      >
        <h3 className="full">Registrar devolución</h3>

        <div>
          <label htmlFor="prestamoId">
            Préstamo pendiente
          </label>

          <select
            id="prestamoId"
            value={prestamoId}
            style={estiloSelect}
            disabled={guardando || cargando || errorCarga}
            onChange={(e) => {
              setPrestamoId(e.target.value);
              setDevolucion("");
              setError("");
              setMensaje("");
            }}
          >
            <option value="">
              Seleccionar préstamo
            </option>

            {pendientes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.clienteNombre} - {e.productoNombre}
                {" - Pendientes: "}
                {e.cantidadPendiente}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="devolucion">
            Cantidad a devolver
          </label>

          <input
            id="devolucion"
            type="number"
            min="1"
            step="1"
            value={devolucion}
            disabled={guardando}
            placeholder="Ingrese cantidad"
            onChange={(e) => {
              setDevolucion(e.target.value);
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
            {prestamoSeleccionado?.clienteNombre || "-"}
          </p>

          <p>
            Envase:{" "}
            {prestamoSeleccionado?.productoNombre || "-"}
          </p>

          <h2 style={{ color: "#1c374d" }}>
            Pendientes:{" "}
            {prestamoSeleccionado?.cantidadPendiente || 0}
          </h2>
        </div>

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
              ? "Procesando..."
              : "Registrar devolución"}
          </button>
        </div>
      </form>

      {/* HISTORIAL DE PRÉSTAMOS */}
      <div className="card">
        <h3>Historial de préstamos ({envases.length})</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Envase</th>
                <th>Prestados</th>
                <th>Devueltos</th>
                <th>Pendientes</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {envases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    No hay préstamos registrados.
                  </td>
                </tr>
              ) : (
                [...envases].reverse().map((e) => (
                  <tr key={e.id}>
                    <td>
                      {new Date(
                        e.fechaPrestamo
                      ).toLocaleDateString("es-PE")}
                    </td>

                    <td>{e.clienteNombre}</td>
                    <td>{e.productoNombre}</td>
                    <td>{e.cantidadPrestada}</td>
                    <td>{e.cantidadDevuelta}</td>
                    <td>{e.cantidadPendiente}</td>

                    <td
                      style={{
                        fontWeight: "bold",
                        color:
                          e.estado === "devuelto"
                            ? "#16a34a"
                            : "#d97706"
                      }}
                    >
                      {e.estado === "devuelto"
                        ? "Devuelto"
                        : "Pendiente"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTORIAL DE DEVOLUCIONES */}
      <div className="card">
        <h3>
          Historial de devoluciones
          {" "}({historialDevoluciones.length})
        </h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Envase</th>
                <th>Cantidad devuelta</th>
              </tr>
            </thead>

            <tbody>
              {historialDevoluciones.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    No hay devoluciones registradas.
                  </td>
                </tr>
              ) : (
                historialDevoluciones.map((d) => (
                  <tr key={d.clave}>
                    <td>
                      {new Date(d.fecha).toLocaleString(
                        "es-PE"
                      )}
                    </td>

                    <td>{d.clienteNombre}</td>
                    <td>{d.productoNombre}</td>
                    <td>{d.cantidad}</td>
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
