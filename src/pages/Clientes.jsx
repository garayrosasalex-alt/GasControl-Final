
import { useEffect, useMemo, useState } from "react";

import {
  obtenerClientes,
  crearCliente,
  actualizarCliente,
  eliminarCliente
} from "../services/clientesService.js";

import { validarCliente } from "../utils/validaciones.js";

const FORMULARIO_VACIO = {
  nombre: "",
  documento: "",
  telefono: "",
  direccion: ""
};

// Sprint 2: CRUD completo de clientes.
export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);

  // CONSULTAR CLIENTES
  useEffect(() => {
    obtenerClientes()
      .then(setClientes)
      .catch(() =>
        setErrorCarga("No se pudo cargar la lista de clientes.")
      )
      .finally(() => setCargando(false));
  }, []);

  // BUSCAR CLIENTES
  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    if (!texto) return clientes;

    return clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(texto) ||
        c.documento.includes(texto)
    );
  }, [clientes, busqueda]);

  // CAMBIAR DATOS DEL FORMULARIO
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  }

  // INICIAR EDICIÓN
  function iniciarEdicion(cliente) {
    setClienteEditando(cliente.id);

    setFormulario({
      nombre: cliente.nombre,
      documento: cliente.documento,
      telefono: cliente.telefono,
      direccion: cliente.direccion
    });

    setErrores({});
    setMensaje("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // CANCELAR EDICIÓN
  function cancelarEdicion() {
    setClienteEditando(null);
    setFormulario({ ...FORMULARIO_VACIO });
    setErrores({});
    setMensaje("");
  }

  // CREAR O ACTUALIZAR CLIENTE
  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje("");

    // Excluir al cliente actual para validar DNI.
    const otrosClientes = clientes.filter(
      (c) => c.id !== clienteEditando
    );

    const erroresEncontrados = validarCliente(
      formulario,
      otrosClientes
    );

    setErrores(erroresEncontrados);

    if (Object.keys(erroresEncontrados).length > 0) {
      return;
    }

    const datosCliente = {
      nombre: formulario.nombre.trim(),
      documento: formulario.documento.trim(),
      telefono: formulario.telefono.trim(),
      direccion: formulario.direccion.trim()
    };

    setGuardando(true);

    try {
      if (clienteEditando !== null) {
        // ACTUALIZAR
        const actualizado = await actualizarCliente(
          clienteEditando,
          datosCliente
        );

        setClientes((anterior) =>
          anterior.map((c) =>
            c.id === clienteEditando ? actualizado : c
          )
        );

        setMensaje("Cliente actualizado correctamente.");
        setClienteEditando(null);
      } else {
        // CREAR
        const nuevo = await crearCliente(datosCliente);

        setClientes((anterior) => [...anterior, nuevo]);

        setMensaje("Cliente registrado correctamente.");
      }

      setFormulario({ ...FORMULARIO_VACIO });
      setErrores({});
    } catch {
      setErrores({
        general: "No se pudo guardar el cliente. Intenta de nuevo."
      });
    } finally {
      setGuardando(false);
    }
  }

  // ELIMINAR CLIENTE
  async function manejarEliminar(cliente) {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar a ${cliente.nombre}?`
    );

    if (!confirmar) return;

    setEliminandoId(cliente.id);
    setMensaje("");
    setErrores({});

    try {
      await eliminarCliente(cliente.id);

      setClientes((anterior) =>
        anterior.filter((c) => c.id !== cliente.id)
      );

      if (clienteEditando === cliente.id) {
        setClienteEditando(null);
        setFormulario({ ...FORMULARIO_VACIO });
      }

      setMensaje("Cliente eliminado correctamente.");
    } catch {
      setErrores({
        general: "No se pudo eliminar el cliente."
      });
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <>
      <h2>Clientes</h2>

      {/* FORMULARIO */}
      <form
        className="card form-grid"
        onSubmit={manejarEnvio}
        noValidate
      >
        <h3>
          {clienteEditando !== null
            ? "Editar cliente"
            : "Registrar cliente"}
        </h3>

        <div>
          <label htmlFor="nombre">Nombre</label>
          <input
            id="nombre"
            name="nombre"
            value={formulario.nombre}
            onChange={manejarCambio}
          />
          {errores.nombre && (
            <small className="error">{errores.nombre}</small>
          )}
        </div>

        <div>
          <label htmlFor="documento">DNI</label>
          <input
            id="documento"
            name="documento"
            value={formulario.documento}
            onChange={manejarCambio}
            maxLength={8}
          />
          {errores.documento && (
            <small className="error">{errores.documento}</small>
          )}
        </div>

        <div>
          <label htmlFor="telefono">Teléfono</label>
          <input
            id="telefono"
            name="telefono"
            value={formulario.telefono}
            onChange={manejarCambio}
            maxLength={9}
          />
          {errores.telefono && (
            <small className="error">{errores.telefono}</small>
          )}
        </div>

        <div>
          <label htmlFor="direccion">Dirección</label>
          <input
            id="direccion"
            name="direccion"
            value={formulario.direccion}
            onChange={manejarCambio}
          />
          {errores.direccion && (
            <small className="error">{errores.direccion}</small>
          )}
        </div>

        {errores.general && (
          <p className="error full">{errores.general}</p>
        )}

        {mensaje && (
          <p className="ok full">{mensaje}</p>
        )}

        <div className="full">
          <button
            className="btn btn-primary"
            type="submit"
            disabled={guardando}
          >
            {guardando
              ? "Guardando..."
              : clienteEditando !== null
                ? "Actualizar cliente"
                : "Guardar cliente"}
          </button>

          {clienteEditando !== null && (
            <button
              className="btn"
              type="button"
              onClick={cancelarEdicion}
              disabled={guardando}
              style={{ marginLeft: "10px" }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* LISTA DE CLIENTES */}
      <div className="card">
        <div className="list-header">
          <h3>
            Lista de clientes ({clientesFiltrados.length})
          </h3>

          <input
            type="search"
            placeholder="Buscar por nombre o DNI"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar cliente"
          />
        </div>

        {cargando && (
          <p className="muted">Cargando...</p>
        )}

        {errorCarga && (
          <p className="error">{errorCarga}</p>
        )}

        {!cargando && !errorCarga && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>DNI</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {clientesFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      No hay clientes para mostrar.
                    </td>
                  </tr>
                ) : (
                  clientesFiltrados.map((c) => (
                    <tr key={c.id}>
                      <td>{c.nombre}</td>
                      <td>{c.documento}</td>
                      <td>{c.telefono}</td>
                      <td>{c.direccion}</td>

                      <td>
                        <button
                          className="btn"
                          type="button"
                          onClick={() => iniciarEdicion(c)}
                          disabled={guardando || eliminandoId !== null}
                        >
                          Editar
                        </button>

                        <button
                          className="btn"
                          type="button"
                          onClick={() => manejarEliminar(c)}
                          disabled={guardando || eliminandoId !== null}
                          style={{
                            marginLeft: "8px",
                            backgroundColor: "#dc2626",
                            color: "white"
                          }}
                        >
                          {eliminandoId === c.id
                            ? "Eliminando..."
                            : "Eliminar"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
