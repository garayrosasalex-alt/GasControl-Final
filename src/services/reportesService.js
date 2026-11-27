
import { obtenerVentas } from "./ventasService.js";
import { obtenerPagos } from "./pagosService.js";
import { obtenerProductos } from "./productosService.js";
import { obtenerClientes } from "./clientesService.js";
import { obtenerEnvases } from "./envasesService.js";

// Convertir fechas a la zona horaria de Perú
function normalizarFecha(fecha) {
  if (!fecha) return "";

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return "";

  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(valor);

  const obtener = (tipo) =>
    partes.find((parte) => parte.type === tipo)?.value;

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

// Convertir valores a números
function numero(valor) {
  return Number(valor) || 0;
}

// Filtrar registros por rango de fechas
function filtrarPorFecha(datos, campo, inicio, fin) {
  return datos.filter((registro) => {
    const fecha = normalizarFecha(registro[campo]);

    if (!fecha) return false;
    if (inicio && fecha < inicio) return false;
    if (fin && fecha > fin) return false;

    return true;
  });
}

// Obtener información de todos los módulos
export async function obtenerDatosReportes() {
  const [ventas, pagos, productos, clientes, envases] =
    await Promise.all([
      obtenerVentas(),
      obtenerPagos(),
      obtenerProductos(),
      obtenerClientes(),
      obtenerEnvases(),
    ]);

  return {
    ventas,
    pagos,
    productos,
    clientes,
    envases,
  };
}

// Generar reporte general
export function generarReporte(
  datos,
  fechaInicio = "",
  fechaFin = ""
) {
  if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
    throw new Error(
      "La fecha inicial no puede ser mayor que la fecha final."
    );
  }

  const ventas = filtrarPorFecha(
    datos.ventas,
    "fecha",
    fechaInicio,
    fechaFin
  );

  const pagos = filtrarPorFecha(
    datos.pagos,
    "fecha",
    fechaInicio,
    fechaFin
  );

  const envases = filtrarPorFecha(
    datos.envases,
    "fechaPrestamo",
    fechaInicio,
    fechaFin
  );

  // Indicadores de ventas
  const totalVentas = ventas.reduce(
    (total, venta) => total + numero(venta.total),
    0
  );

  const ventasContado = ventas
    .filter((venta) => venta.tipoPago === "contado")
    .reduce(
      (total, venta) => total + numero(venta.total),
      0
    );

  const ventasCredito = ventas
    .filter((venta) => venta.tipoPago === "credito")
    .reduce(
      (total, venta) => total + numero(venta.total),
      0
    );

  // Ingresos recibidos durante el periodo
  const totalAbonos = pagos.reduce(
    (total, pago) => total + numero(pago.monto),
    0
  );

  const ingresos = ventasContado + totalAbonos;

  // Estado actual de los créditos
  const creditos = datos.ventas.filter(
    (venta) => venta.tipoPago === "credito"
  );

  const creditosPendientes = creditos.filter(
    (venta) => numero(venta.saldoPendiente) > 0
  );

  const creditosPagados = creditos.filter(
    (venta) => numero(venta.saldoPendiente) === 0
  );

  const deudaPendiente = creditosPendientes.reduce(
    (total, venta) =>
      total + numero(venta.saldoPendiente),
    0
  );

  // Cantidad de productos vendidos
  const unidadesVendidas = ventas.reduce(
    (total, venta) => total + numero(venta.cantidad),
    0
  );

  // Ranking de productos
  const ranking = new Map();

  ventas.forEach((venta) => {
    const clave = String(venta.productoId);

    if (!ranking.has(clave)) {
      ranking.set(clave, {
        nombre: venta.productoNombre,
        cantidad: 0,
        total: 0,
      });
    }

    const producto = ranking.get(clave);

    producto.cantidad += numero(venta.cantidad);
    producto.total += numero(venta.total);
  });

  const productosMasVendidos = [...ranking.values()]
    .sort((a, b) => b.cantidad - a.cantidad);

  // Ventas agrupadas por día
  const ventasPorDia = new Map();

  ventas.forEach((venta) => {
    const fecha = normalizarFecha(venta.fecha);

    ventasPorDia.set(
      fecha,
      (ventasPorDia.get(fecha) || 0) +
        numero(venta.total)
    );
  });

  const graficoVentas = [...ventasPorDia.entries()]
    .map(([fecha, total]) => ({
      fecha,
      total,
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Préstamos de envases durante el periodo
  const envasesPrestados = envases.reduce(
    (total, envase) =>
      total + numero(envase.cantidadPrestada),
    0
  );

  // Devoluciones realizadas durante el periodo
  const devoluciones = datos.envases.flatMap(
    (envase) =>
      (envase.devoluciones || []).map((devolucion) => ({
        ...devolucion,
        clienteNombre: envase.clienteNombre,
        productoNombre: envase.productoNombre,
      }))
  );

  const devolucionesFiltradas = filtrarPorFecha(
    devoluciones,
    "fecha",
    fechaInicio,
    fechaFin
  );

  const envasesDevueltos = devolucionesFiltradas.reduce(
    (total, devolucion) =>
      total + numero(devolucion.cantidad),
    0
  );

  // Estado actual de envases pendientes
  const envasesPendientes = datos.envases.reduce(
    (total, envase) =>
      total + numero(envase.cantidadPendiente),
    0
  );

  // Estado actual del inventario
  const stockTotal = datos.productos.reduce(
    (total, producto) => total + numero(producto.stock),
    0
  );

  const productosStockBajo = datos.productos.filter(
    (producto) => numero(producto.stock) <= 5
  );

  return {
    totalVentas,
    ventasContado,
    ventasCredito,
    totalAbonos,
    ingresos,
    deudaPendiente,
    unidadesVendidas,

    cantidadVentas: ventas.length,
    cantidadClientes: datos.clientes.length,
    cantidadProductos: datos.productos.length,

    creditosPendientes,
    creditosPagados,

    productosMasVendidos,
    graficoVentas,

    envasesPrestados,
    envasesDevueltos,
    envasesPendientes,

    stockTotal,
    productosStockBajo,

    ventas,
    pagos,
    envases,
    devoluciones: devolucionesFiltradas,
  };
}
