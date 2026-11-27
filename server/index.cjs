
const path = require("node:path");
const fs = require("node:fs");
const jsonServer = require("json-server");
const { rateLimit } = require("express-rate-limit");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env.server"),
});

const {
  verificarPassword,
  generarToken,
  verificarToken,
  verificarRol,
} = require("./auth.cjs");

const server = jsonServer.create();

const rutaDB = path.resolve(
  process.env.DB_PATH ||
  path.join(__dirname, "..", "db.json")
);

if (!fs.existsSync(rutaDB)) {
  throw new Error(
    "Base de datos no encontrada. Ejecuta npm run init-db."
  );
}

const router = jsonServer.router(rutaDB);

const PORT = process.env.PORT || 3001;

// ==========================================
// 1. CONFIGURACIÓN GENERAL
// ==========================================

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET no está configurada correctamente");
}

server.disable("x-powered-by");

// Render utiliza un proxy inverso delante del servicio.
if (process.env.RENDER === "true") {
  server.set("trust proxy", 1);
}

// CORS: permitir únicamente el frontend oficial y desarrollo local.
const origenesPermitidos = new Set([
  "https://gas-control-final.vercel.app",
  ...(process.env.RENDER === "true" ? [] : [
    "http://localhost:5173", "http://127.0.0.1:5173"
  ]),
]);

server.use((req, res, next) => {
  const origen = req.headers.origin;
  res.vary("Origin");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (origen && !origenesPermitidos.has(origen)) {
    return res.status(403).json({ mensaje: "Origen no permitido" });
  }
  if (origen) {
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// No servir archivos estáticos ni habilitar method override.
server.use(jsonServer.bodyParser);

// ==========================================
// 2. LIMITAR INTENTOS DE LOGIN
// ==========================================

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    mensaje: "Demasiados intentos. Inténtalo en 15 minutos.",
  },
});

// ==========================================
// 3. ESTADO DEL SERVIDOR
// ==========================================

server.get("/health", (req, res) => {
  res.json({
    estado: "activo",
    servicio: "GasControl API",
  });
});

// ==========================================
// 4. AUTENTICACIÓN SEGURA
// ==========================================

server.post("/auth/login", limiteLogin, async (req, res) => {
  try {
    const { usuario, password } = req.body || {};

    if (
      typeof usuario !== "string" ||
      typeof password !== "string" ||
      !usuario.trim() ||
      !password ||
      usuario.length > 100 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        mensaje: "Ingresa un usuario y contraseña válidos",
      });
    }

    const encontrado = router.db
      .get("usuarios")
      .find({ usuario: usuario.trim() })
      .value();

    if (!encontrado || !encontrado.passwordHash) {
      return res.status(401).json({
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    const passwordValido = await verificarPassword(
      password,
      encontrado.passwordHash
    );

    if (!passwordValido) {
      return res.status(401).json({
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    const token = generarToken(encontrado);

    return res.json({
      token,
      usuario: {
        id: encontrado.id,
        usuario: encontrado.usuario,
        nombre: encontrado.nombre,
        rol: encontrado.rol,
      },
    });

  } catch (error) {
    console.error("Error interno de autenticación");

    return res.status(500).json({
      mensaje: "Error interno del servidor",
    });
  }
});

// ==========================================
// 5. PROTECCIÓN DE RUTAS
// ==========================================

server.use(verificarToken);

server.use((req, res, next) => {
  const usuario = router.db
    .get("usuarios")
    .find((u) => String(u.id) === req.usuario.sub)
    .value();

  if (!usuario) {
    return res.status(401).json({
      mensaje: "Usuario no autorizado",
    });
  }

  req.usuario.rol = usuario.rol;
  req.usuarioActual = usuario;

  next();
});

// VALIDAR SESIÓN ACTIVA

server.get("/auth/me", (req, res) => {
  const usuario = req.usuarioActual;

  res.json({
    id: usuario.id,
    usuario: usuario.usuario,
    nombre: usuario.nombre,
    rol: usuario.rol,
  });
});

// ==========================================
// 6. PERMISOS POR ROLES
// ==========================================

server.use(
  verificarRol("administrador", "operador")
);

const coleccionesPermitidas = new Set([
  "clientes",
  "productos",
  "ventas",
  "pagos",
  "envases",
]);

server.use((req, res, next) => {
  const rutaValida = req.path.match(
    /^\/([a-z]+)(?:\/([0-9]+))?\/?$/
  );

  if (
    !rutaValida ||
    !coleccionesPermitidas.has(rutaValida[1])
  ) {
    return res.status(403).json({
      mensaje: "Acceso restringido",
    });
  }

  const coleccion = rutaValida[1];
  const id = rutaValida[2];

  const esConsulta = ["GET", "HEAD"].includes(
    req.method
  );

  // Bloquear parámetros especiales de JSON Server, incluido _dependent.
  // El frontend solo necesita el filtro ventaId en GET /pagos.
  const claves = Object.keys(req.query);
  if (claves.some((clave) =>
    !(esConsulta && coleccion === "pagos" && !id &&
      clave === "ventaId" && typeof req.query[clave] === "string" &&
      /^[0-9]+$/.test(req.query[clave]))
  )) {
    return res.status(403).json({ mensaje: "Consulta no permitida" });
  }

  // Validar métodos HTTP
  if (
    !["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]
      .includes(req.method)
  ) {
    return res.status(405).json({
      mensaje: "Método no permitido",
    });
  }

  // Solo administrador puede modificar productos
  if (
    coleccion === "productos" &&
    !esConsulta &&
    req.usuario.rol !== "administrador"
  ) {
    return res.status(403).json({
      mensaje: "Solo el administrador puede gestionar productos.",
    });
  }

  // Proteger registros financieros
  if (
    ["ventas", "pagos"].includes(coleccion) &&
    !esConsulta
  ) {
    if (req.method !== "POST" || id) {
      return res.status(403).json({
        mensaje: "No se permiten modificaciones directas de registros financieros.",
      });
    }
  }

  next();
});

// ==========================================
// 7. FUNCIONES AUXILIARES
// ==========================================

// Convertir importes a centavos
function convertirCentavos(valor) {
  if (
    typeof valor !== "number" ||
    !Number.isFinite(valor)
  ) {
    return null;
  }

  const centavos = Math.round(valor * 100);

  if (
    !Number.isSafeInteger(centavos) ||
    Math.abs(valor * 100 - centavos) > 0.000001
  ) {
    return null;
  }

  return centavos;
}

// Generar ID numérico
function generarId(registros) {
  const id =
    registros.reduce(
      (maximo, registro) =>
        Math.max(maximo, Number(registro.id) || 0),
      0
    ) + 1;

  if (!Number.isSafeInteger(id)) {
    throw new Error("No se pudo generar un ID válido");
  }

  return id;
}

// Guardar cambios conjuntamente
function guardarEstado(db, estadoAnterior, nuevoEstado) {
  try {
    db.setState(nuevoEstado);
    db.write();
  } catch (error) {
    db.setState(estadoAnterior);
    throw error;
  }
}

// ==========================================
// 8. REGISTRO SEGURO DE VENTAS
// ==========================================

server.post("/ventas", (req, res) => {
  try {
    const {
      clienteId,
      productoId,
      cantidad,
      tipoPago,
      precioUnitario,
    } = req.body || {};

    // Validar datos recibidos
    if (
      !Number.isSafeInteger(cantidad) ||
      cantidad <= 0 ||
      !["contado", "credito"].includes(tipoPago)
    ) {
      return res.status(400).json({
        mensaje: "Los datos de la venta no son válidos.",
      });
    }

    const db = router.db;

    // Buscar cliente
    const cliente = db
      .get("clientes")
      .find((c) => String(c.id) === String(clienteId))
      .value();

    // Buscar producto
    const producto = db
      .get("productos")
      .find((p) => String(p.id) === String(productoId))
      .value();

    if (!cliente || !producto) {
      return res.status(404).json({
        mensaje: "Cliente o producto no encontrado.",
      });
    }

    const stock = Number(producto.stock);
    const precio = Number(producto.precio);

    // Validar stock
    if (
      !Number.isSafeInteger(stock) ||
      stock < cantidad
    ) {
      return res.status(409).json({
        mensaje: "No hay suficiente stock disponible.",
      });
    }

    // Validar precio
    const precioCentavos = convertirCentavos(precio);

    if (
      precioCentavos === null ||
      precioCentavos <= 0
    ) {
      return res.status(400).json({
        mensaje: "El precio del producto no es válido.",
      });
    }

    // Comprobar cambios de precio
    if (precioUnitario !== precio) {
      return res.status(409).json({
        mensaje: "El precio cambió. Revisa el nuevo importe.",
      });
    }

    // Calcular total
    const totalCentavos = precioCentavos * cantidad;

    if (!Number.isSafeInteger(totalCentavos)) {
      return res.status(400).json({
        mensaje: "El importe de la venta no es válido.",
      });
    }

    const total = totalCentavos / 100;

    // Copiar estado actual
    const estadoAnterior = db.getState();

    const nuevoEstado = JSON.parse(
      JSON.stringify(estadoAnterior)
    );

    const nuevoId = generarId(nuevoEstado.ventas);

    // Construir venta
    const nuevaVenta = {
      id: nuevoId,
      clienteId: cliente.id,
      clienteNombre: cliente.nombre,
      productoId: producto.id,
      productoNombre: producto.nombre,
      cantidad,
      precioUnitario: precio,
      total,
      tipoPago,
      saldoPendiente:
        tipoPago === "credito" ? total : 0,
      estado:
        tipoPago === "credito"
          ? "pendiente"
          : "pagado",
      fecha: new Date().toISOString(),
    };

    // Buscar producto en la copia
    const productoActualizado =
      nuevoEstado.productos.find(
        (p) => String(p.id) === String(producto.id)
      );

    // Descontar stock
    productoActualizado.stock = stock - cantidad;

    // Registrar venta
    nuevoEstado.ventas.push(nuevaVenta);

    // Guardar venta e inventario
    guardarEstado(
      db,
      estadoAnterior,
      nuevoEstado
    );

    console.log(
      `Venta #${nuevoId} registrada por ${req.usuario.usuario}`
    );

    return res.status(201).json(nuevaVenta);

  } catch (error) {
    console.error(
      "Error al registrar venta:",
      error.message
    );

    return res.status(500).json({
      mensaje: "No se pudo registrar la venta.",
    });
  }
});

// ==========================================
// 9. REGISTRO SEGURO DE ABONOS
// ==========================================

server.post("/pagos", (req, res) => {
  try {
    const {
      ventaId,
      monto,
      saldoAnterior,
    } = req.body || {};

    // Validar monto del abono
    const montoCentavos = convertirCentavos(monto);

    if (
      montoCentavos === null ||
      montoCentavos <= 0
    ) {
      return res.status(400).json({
        mensaje: "El monto del abono no es válido.",
      });
    }

    const db = router.db;

    // Buscar crédito
    const venta = db
      .get("ventas")
      .find((v) => String(v.id) === String(ventaId))
      .value();

    if (!venta) {
      return res.status(404).json({
        mensaje: "Crédito no encontrado.",
      });
    }

    const saldoActual = Number(
      venta.saldoPendiente
    );

    const saldoCentavos =
      convertirCentavos(saldoActual);

    // Validar deuda pendiente
    if (
      venta.tipoPago !== "credito" ||
      saldoCentavos === null ||
      saldoCentavos <= 0
    ) {
      return res.status(409).json({
        mensaje: "La venta no tiene una deuda pendiente.",
      });
    }

    // Comprobar cambios en el saldo
    if (
      convertirCentavos(saldoAnterior) !== saldoCentavos
    ) {
      return res.status(409).json({
        mensaje: "La deuda ha cambiado. Revisa el saldo actualizado.",
      });
    }

    // Impedir abonos superiores a la deuda
    if (montoCentavos > saldoCentavos) {
      return res.status(400).json({
        mensaje: "El abono no puede superar la deuda.",
      });
    }

    // Calcular saldo restante
    const saldoRestante =
      (saldoCentavos - montoCentavos) / 100;

    // Copiar estado actual
    const estadoAnterior = db.getState();

    const nuevoEstado = JSON.parse(
      JSON.stringify(estadoAnterior)
    );

    const nuevoId = generarId(nuevoEstado.pagos);

    // Construir registro del pago
    const nuevoPago = {
      id: nuevoId,
      ventaId: venta.id,
      clienteId: venta.clienteId,
      clienteNombre: venta.clienteNombre,
      monto: montoCentavos / 100,
      saldoAnterior: saldoActual,
      saldoRestante,
      fecha: new Date().toISOString(),
    };

    // Buscar crédito en la copia
    const ventaActualizada =
      nuevoEstado.ventas.find(
        (v) => String(v.id) === String(venta.id)
      );

    // Actualizar deuda
    ventaActualizada.saldoPendiente =
      saldoRestante;

    // Actualizar estado
    ventaActualizada.estado =
      saldoRestante === 0
        ? "pagado"
        : "pendiente";

    // Registrar pago
    nuevoEstado.pagos.push(nuevoPago);

    // Guardar deuda y pago conjuntamente
    guardarEstado(
      db,
      estadoAnterior,
      nuevoEstado
    );

    console.log(
      `Abono #${nuevoId} registrado por ${req.usuario.usuario}`
    );

    return res.status(201).json(nuevoPago);

  } catch (error) {
    console.error(
      "Error al registrar abono:",
      error.message
    );

    return res.status(500).json({
      mensaje: "No se pudo registrar el abono.",
    });
  }
});

// ==========================================
// 10. API REST DE JSON SERVER
// ==========================================

server.use(router);

// ==========================================
// 11. INICIAR SERVIDOR
// ==========================================

server.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("GasControl API Segura");
  console.log(`Servidor: http://localhost:${PORT}`);
  console.log("Autenticación JWT habilitada");
  console.log("Permisos por roles habilitados");
  console.log("Control de stock desde el servidor");
  console.log("Control de créditos desde el servidor");
  console.log("Protección de registros financieros");
  console.log("--------------------------------");
});