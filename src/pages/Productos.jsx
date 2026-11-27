import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

import {
  obtenerProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from "../services/productosService.js";

const FORMULARIO_VACIO = {
  nombre: "",
  precio: "",
  stock: ""
};

export default function Productos() {
  const { user } = useAuth();
  const esAdmin = user?.rol === "administrador";
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);

  const ocupado = guardando || eliminandoId !== null;

  // CONSULTAR PRODUCTOS
  useEffect(() => {
    obtenerProductos()
      .then(setProductos)
      .catch(() =>
        setErrorCarga("No se pudo cargar el inventario.")
      )
      .finally(() => setCargando(false));
  }, []);

  // BUSCAR PRODUCTOS
  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return productos.filter((p) =>
      p.nombre.toLowerCase().includes(texto)
    );
  }, [productos, busqueda]);

  // INDICADORES DEL INVENTARIO
  const stockTotal = productos.reduce(
    (total, p) => total + Number(p.stock), 0
  );

  const valorInventario = productos.reduce(
    (total, p) => total + Number(p.precio) * Number(p.stock), 0
  );

  const stockBajo = productos.filter(
    (p) => Number(p.stock) <= 5
  ).length;

  // CAMBIAR DATOS DEL FORMULARIO
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  }

  // VALIDACIONES
  function validarProducto() {
    const errores = {};
    const nombre = formulario.nombre.trim();
    const precio = Number(formulario.precio);
    const stock = Number(formulario.stock);

    if (nombre.length < 3) {
      errores.nombre = "Ingrese un nombre válido.";
    }

    if (
      productos.some(
        (p) =>
          p.id !== productoEditando &&
          p.nombre.trim().toLowerCase() === nombre.toLowerCase()
      )
    ) {
      errores.nombre = "Este producto ya existe.";
    }

    if (
      formulario.precio === "" ||
      !Number.isFinite(precio) ||
      precio <= 0
    ) {
      errores.precio = "El precio debe ser mayor a cero.";
    }

    if (
      formulario.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      errores.stock = "Ingrese una cantidad entera mayor o igual a cero.";
    }

    return errores;
  }

  // INICIAR EDICIÓN
  function iniciarEdicion(producto) {
    if (!esAdmin || ocupado) return;
    setProductoEditando(producto.id);

    setFormulario({
      nombre: producto.nombre,
      precio: String(producto.precio),
      stock: String(producto.stock)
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
    setProductoEditando(null);
    setFormulario({ ...FORMULARIO_VACIO });
    setErrores({});
    setMensaje("");
  }

  // CREAR O ACTUALIZAR PRODUCTO
  async function manejarEnvio(evento) {
    evento.preventDefault();

    if (!esAdmin || ocupado || cargando || errorCarga) return;

    setMensaje("");

    const erroresEncontrados = validarProducto();
    setErrores(erroresEncontrados);

    if (Object.keys(erroresEncontrados).length > 0) {
      return;
    }

    const datosProducto = {
      nombre: formulario.nombre.trim(),
      precio: Number(formulario.precio),
      stock: Number(formulario.stock)
    };

    setGuardando(true);

    try {
      if (productoEditando !== null) {
        const actualizado = await actualizarProducto(
          productoEditando,
          datosProducto
        );

        setProductos((anterior) =>
          anterior.map((p) =>
            p.id === productoEditando ? actualizado : p
          )
        );

        setMensaje("Producto actualizado correctamente.");
        setProductoEditando(null);
      } else {
        const nuevo = await crearProducto(datosProducto);

        setProductos((anterior) => [...anterior, nuevo]);

        setMensaje("Producto registrado correctamente.");
      }

      setFormulario({ ...FORMULARIO_VACIO });
      setErrores({});
    } catch {
      setErrores({
        general: "No se pudo guardar el producto. Intenta nuevamente."
      });
    } finally {
      setGuardando(false);
    }
  }

  // ELIMINAR PRODUCTO
  async function manejarEliminar(producto) {
    if (!esAdmin || ocupado) return;

    const confirmar = window.confirm(
      `¿Estás seguro de eliminar ${producto.nombre}?`
    );

    if (!confirmar) return;

    setEliminandoId(producto.id);
    setMensaje("");
    setErrores({});

    try {
      await eliminarProducto(producto.id);

      setProductos((anterior) =>
        anterior.filter((p) => p.id !== producto.id)
      );

      if (productoEditando === producto.id) {
        setProductoEditando(null);
        setFormulario({ ...FORMULARIO_VACIO });
      }

      setMensaje("Producto eliminado correctamente.");
    } catch {
      setErrores({
        general: "No se pudo eliminar el producto."
      });
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <>
      <h2>Productos e inventario</h2>

      {/* INDICADORES */}
      {!cargando && !errorCarga && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: "15px",
            marginBottom: "20px"
          }}
        >
          <div className="card">
            <p>Productos registrados</p>
            <h2>{productos.length}</h2>
          </div>

          <div className="card">
            <p>Stock total</p>
            <h2>{stockTotal}</h2>
          </div>

          <div className="card">
            <p>Valor del inventario</p>
            <h2>S/ {valorInventario.toFixed(2)}</h2>
          </div>

          <div className="card">
            <p>Productos con stock bajo</p>
            <h2 style={{ color: "#dc2626" }}>
              {stockBajo}
            </h2>
          </div>
        </div>
      )}

      {!esAdmin && (
        <p className="muted">Modo consulta: solo el administrador puede gestionar productos.</p>
      )}

      {/* FORMULARIO */}
      {esAdmin && (
      <form
        className="card form-grid"
        onSubmit={manejarEnvio}
        noValidate
      >
        <h3>
          {productoEditando !== null
            ? "Editar producto"
            : "Registrar producto"}
        </h3>

        <div>
          <label htmlFor="nombre">Nombre del producto</label>
          <input
            id="nombre"
            name="nombre"
            placeholder="Ej. Balón de gas 10 kg"
            value={formulario.nombre}
            onChange={manejarCambio}
            disabled={ocupado}
          />

          {errores.nombre && (
            <small className="error">{errores.nombre}</small>
          )}
        </div>

        <div>
          <label htmlFor="precio">Precio (S/)</label>
          <input
            id="precio"
            name="precio"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={formulario.precio}
            onChange={manejarCambio}
            disabled={ocupado}
          />

          {errores.precio && (
            <small className="error">{errores.precio}</small>
          )}
        </div>

        <div>
          <label htmlFor="stock">Cantidad en stock</label>
          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={formulario.stock}
            onChange={manejarCambio}
            disabled={ocupado}
          />

          {errores.stock && (
            <small className="error">{errores.stock}</small>
          )}
        </div>

        {errores.general && (
          <p className="error full" role="alert">
            {errores.general}
          </p>
        )}

        {mensaje && (
          <p className="ok full" role="status">
            {mensaje}
          </p>
        )}

        <div className="full">
          <button
            className="btn btn-primary"
            type="submit"
            disabled={ocupado || cargando || Boolean(errorCarga)}
          >
            {guardando
              ? "Guardando..."
              : productoEditando !== null
                ? "Actualizar producto"
                : "Guardar producto"}
          </button>

          {productoEditando !== null && (
            <button
              className="btn"
              type="button"
              onClick={cancelarEdicion}
              disabled={ocupado}
              style={{ marginLeft: "10px" }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
      )}

      {/* LISTA DE PRODUCTOS */}
      <div className="card">
        <div className="list-header">
          <h3>
            Lista de productos ({productosFiltrados.length})
          </h3>

          <input
            type="search"
            placeholder="Buscar producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar producto"
          />
        </div>

        {cargando && (
          <p className="muted">Cargando productos...</p>
        )}

        {errorCarga && (
          <p className="error" role="alert">{errorCarga}</p>
        )}

        {!cargando && !errorCarga && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  {esAdmin && <th>Acciones</th>}
                </tr>
              </thead>

              <tbody>
                {productosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={esAdmin ? 5 : 4} className="muted">
                      No hay productos para mostrar.
                    </td>
                  </tr>
                ) : (
                  productosFiltrados.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>

                      <td>
                        S/ {Number(p.precio).toFixed(2)}
                      </td>

                      <td>{p.stock}</td>

                      <td>
                        <span
                          style={{
                            color:
                              Number(p.stock) === 0
                                ? "#dc2626"
                                : Number(p.stock) <= 5
                                  ? "#d97706"
                                  : "#16a34a",
                            fontWeight: "bold"
                          }}
                        >
                          {Number(p.stock) === 0
                            ? "Agotado"
                            : Number(p.stock) <= 5
                              ? "Stock bajo"
                              : "Disponible"}
                        </span>
                      </td>

                      {esAdmin && (
                      <td>
                        <button
                          className="btn"
                          type="button"
                          onClick={() => iniciarEdicion(p)}
                          disabled={ocupado}
                        >
                          Editar
                        </button>

                        <button
                          className="btn"
                          type="button"
                          onClick={() => manejarEliminar(p)}
                          disabled={ocupado}
                          style={{
                            marginLeft: "8px",
                            backgroundColor: "#dc2626",
                            color: "white"
                          }}
                        >
                          {eliminandoId === p.id
                            ? "Eliminando..."
                            : "Eliminar"}
                        </button>
                      </td>
                      )}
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
