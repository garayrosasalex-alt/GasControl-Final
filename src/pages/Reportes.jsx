
import { useEffect, useMemo, useState } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  FileSpreadsheet,
  FileText,
  RefreshCw,
  CalendarDays,
  ShoppingCart,
  Wallet,
  Package,
  Cylinder,
  TrendingUp,
  CreditCard,
} from "lucide-react";

import {
  obtenerDatosReportes,
  generarReporte,
} from "../services/reportesService.js";

const COLORES = ["#1e3a52", "#d9541a", "#16a34a"];

const moneda = (valor) =>
  new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(Number(valor) || 0);

function Indicador({ titulo, valor, Icono, color }) {
  return (
    <div className="reporte-indicador">
      <div
        className="reporte-icono"
        style={{ backgroundColor: color }}
      >
        <Icono size={24} aria-hidden="true" />
      </div>

      <div>
        <p>{titulo}</p>
        <h2>{valor}</h2>
      </div>
    </div>
  );
}

export default function Reportes() {
  const [datos, setDatos] = useState(null);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [exportando, setExportando] = useState(false);

  async function cargarDatos() {
    setCargando(true);
    setError("");

    try {
      const resultado = await obtenerDatosReportes();
      setDatos(resultado);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  const fechasInvalidas =
    fechaInicio && fechaFin && fechaInicio > fechaFin;

  const reporte = useMemo(() => {
    if (!datos || fechasInvalidas) return null;

    return generarReporte(datos, fechaInicio, fechaFin);
  }, [datos, fechaInicio, fechaFin, fechasInvalidas]);

  function limpiarFiltros() {
    setFechaInicio("");
    setFechaFin("");
  }

  function obtenerPeriodo() {
    return `${fechaInicio || "Sin límite inicial"} al ${
      fechaFin || "Sin límite final"
    }`;
  }

  function obtenerResumen() {
    return [
      ["Total de ventas", reporte.totalVentas],
      ["Ventas al contado", reporte.ventasContado],
      ["Ventas al crédito", reporte.ventasCredito],
      ["Abonos recibidos", reporte.totalAbonos],
      ["Ingresos recibidos", reporte.ingresos],
      ["Deuda pendiente actual", reporte.deudaPendiente],
      ["Unidades vendidas", reporte.unidadesVendidas],
      ["Cantidad de ventas", reporte.cantidadVentas],
      ["Stock actual", reporte.stockTotal],
      ["Envases prestados", reporte.envasesPrestados],
      ["Envases devueltos", reporte.envasesDevueltos],
      ["Envases pendientes actuales", reporte.envasesPendientes],
    ];
  }

  async function exportarExcel() {
    if (!reporte || exportando) return;

    setExportando(true);
    setError("");

    let url;

    try {
      const modulo = await import("exceljs");
      const ExcelJS = modulo.default || modulo;

      const libro = new ExcelJS.Workbook();

      libro.creator = "GasControl";
      libro.created = new Date();

      const resumen = libro.addWorksheet("Resumen");

      resumen.addRow(["GASCONTROL - REPORTE GENERAL"]);
      resumen.addRow(["Periodo", obtenerPeriodo()]);
      resumen.addRow([]);
      resumen.addRow(["Indicador", "Valor"]);

      obtenerResumen().forEach((fila) => {
        resumen.addRow(fila);
      });

      resumen.getColumn(1).width = 36;
      resumen.getColumn(2).width = 45;

      for (let fila = 5; fila <= 10; fila++) {
        resumen.getCell(`B${fila}`).numFmt = '"S/ " #,##0.00';
      }

      const hojaVentas = libro.addWorksheet("Ventas");

      hojaVentas.columns = [
        { header: "Fecha", key: "fecha", width: 26 },
        { header: "Cliente", key: "cliente", width: 28 },
        { header: "Producto", key: "producto", width: 28 },
        { header: "Cantidad", key: "cantidad", width: 14 },
        { header: "Total", key: "total", width: 16 },
        { header: "Tipo de pago", key: "pago", width: 18 },
        { header: "Estado", key: "estado", width: 18 },
      ];

      reporte.ventas.forEach((venta) => {
        hojaVentas.addRow({
          fecha: new Date(venta.fecha).toLocaleString(
            "es-PE",
            { timeZone: "America/Lima" }
          ),
          cliente: venta.clienteNombre,
          producto: venta.productoNombre,
          cantidad: Number(venta.cantidad),
          total: Number(venta.total),
          pago: venta.tipoPago,
          estado: venta.estado,
        });
      });

      hojaVentas.getColumn("total").numFmt =
        '"S/ " #,##0.00';

      const hojaProductos = libro.addWorksheet("Productos vendidos");

      hojaProductos.columns = [
        { header: "Producto", key: "nombre", width: 35 },
        { header: "Cantidad", key: "cantidad", width: 18 },
        { header: "Total vendido", key: "total", width: 20 },
      ];

      reporte.productosMasVendidos.forEach((producto) => {
        hojaProductos.addRow(producto);
      });

      hojaProductos.getColumn("total").numFmt =
        '"S/ " #,##0.00';

      const hojaCreditos = libro.addWorksheet("Creditos pendientes");

      hojaCreditos.columns = [
        { header: "Cliente", key: "cliente", width: 30 },
        { header: "Producto", key: "producto", width: 30 },
        { header: "Total", key: "total", width: 18 },
        { header: "Saldo pendiente", key: "saldo", width: 22 },
      ];

      reporte.creditosPendientes.forEach((credito) => {
        hojaCreditos.addRow({
          cliente: credito.clienteNombre,
          producto: credito.productoNombre,
          total: Number(credito.total),
          saldo: Number(credito.saldoPendiente),
        });
      });

      hojaCreditos.getColumn("total").numFmt =
        '"S/ " #,##0.00';

      hojaCreditos.getColumn("saldo").numFmt =
        '"S/ " #,##0.00';

      const hojaEnvases = libro.addWorksheet("Envases");

      hojaEnvases.columns = [
        { header: "Cliente", key: "cliente", width: 30 },
        { header: "Producto", key: "producto", width: 30 },
        { header: "Prestados", key: "prestados", width: 15 },
        { header: "Devueltos actuales", key: "devueltos", width: 22 },
        { header: "Pendientes actuales", key: "pendientes", width: 22 },
      ];

      reporte.envases.forEach((envase) => {
        hojaEnvases.addRow({
          cliente: envase.clienteNombre,
          producto: envase.productoNombre,
          prestados: Number(envase.cantidadPrestada),
          devueltos: Number(envase.cantidadDevuelta),
          pendientes: Number(envase.cantidadPendiente),
        });
      });

      const hojaDevoluciones = libro.addWorksheet("Devoluciones");

      hojaDevoluciones.columns = [
        { header: "Fecha", key: "fecha", width: 26 },
        { header: "Cliente", key: "cliente", width: 30 },
        { header: "Producto", key: "producto", width: 30 },
        { header: "Cantidad", key: "cantidad", width: 15 },
      ];

      reporte.devoluciones.forEach((devolucion) => {
        hojaDevoluciones.addRow({
          fecha: new Date(devolucion.fecha).toLocaleString(
            "es-PE",
            { timeZone: "America/Lima" }
          ),
          cliente: devolucion.clienteNombre,
          producto: devolucion.productoNombre,
          cantidad: Number(devolucion.cantidad),
        });
      });

      // Aplicar diseño a los encabezados
      libro.eachSheet((hoja) => {
        const encabezado = hoja.getRow(
          hoja.name === "Resumen" ? 4 : 1
        );

        encabezado.height = 25;

        encabezado.eachCell((celda) => {
          celda.font = {
            bold: true,
            color: { argb: "FFFFFFFF" },
          };

          celda.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF1E3A52" },
          };
        });
      });

      const buffer = await libro.xlsx.writeBuffer();

      const archivo = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      url = URL.createObjectURL(archivo);

      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "GasControl_Reporte.xlsx";

      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

    } catch (err) {
      setError(`No se pudo exportar a Excel: ${err.message}`);
    } finally {
      if (url) {
        const descargaUrl = url;
        setTimeout(() => URL.revokeObjectURL(descargaUrl), 1000);
      }

      setExportando(false);
    }
  }

  async function exportarPDF() {
    if (!reporte || exportando) return;

    setExportando(true);
    setError("");

    try {
      const { jsPDF } = await import("jspdf");
      const { autoTable } = await import("jspdf-autotable");

      const pdf = new jsPDF();

      pdf.setFontSize(22);
      pdf.setTextColor(30, 58, 82);
      pdf.text("GasControl", 14, 20);

      pdf.setFontSize(14);
      pdf.text("Reporte general del negocio", 14, 30);

      pdf.setFontSize(10);
      pdf.text(`Periodo: ${obtenerPeriodo()}`, 14, 39);

      const estilos = {
        theme: "striped",
        headStyles: {
          fillColor: [30, 58, 82],
        },
        styles: {
          fontSize: 9,
        },
      };

      autoTable(pdf, {
        ...estilos,
        startY: 46,
        head: [["Indicador", "Valor"]],
        body: obtenerResumen().map(([nombre, valor], i) => [
          nombre,
          i < 6 ? moneda(valor) : valor,
        ]),
      });

      pdf.addPage();

      pdf.setFontSize(16);
      pdf.text("Detalle de ventas", 14, 20);

      autoTable(pdf, {
        ...estilos,
        startY: 27,
        head: [
          ["Cliente", "Producto", "Cantidad", "Total", "Pago"],
        ],
        body: reporte.ventas.map((venta) => [
          venta.clienteNombre,
          venta.productoNombre,
          venta.cantidad,
          moneda(venta.total),
          venta.tipoPago,
        ]),
      });

      pdf.addPage();

      pdf.setFontSize(16);
      pdf.text("Productos mas vendidos", 14, 20);

      autoTable(pdf, {
        ...estilos,
        startY: 27,
        head: [["Producto", "Cantidad", "Total"]],
        body: reporte.productosMasVendidos.map((producto) => [
          producto.nombre,
          producto.cantidad,
          moneda(producto.total),
        ]),
      });

      pdf.addPage();

      pdf.setFontSize(16);
      pdf.text("Creditos pendientes actuales", 14, 20);

      autoTable(pdf, {
        ...estilos,
        startY: 27,
        head: [["Cliente", "Producto", "Total", "Saldo"]],
        body: reporte.creditosPendientes.map((credito) => [
          credito.clienteNombre,
          credito.productoNombre,
          moneda(credito.total),
          moneda(credito.saldoPendiente),
        ]),
      });

      pdf.addPage();

      pdf.setFontSize(16);
      pdf.text("Prestamos de envases del periodo", 14, 20);

      autoTable(pdf, {
        ...estilos,
        startY: 27,
        head: [
          ["Cliente", "Producto", "Prestados", "Devueltos*", "Pendientes*"],
        ],
        body: reporte.envases.map((envase) => [
          envase.clienteNombre,
          envase.productoNombre,
          envase.cantidadPrestada,
          envase.cantidadDevuelta,
          envase.cantidadPendiente,
        ]),
      });

      pdf.addPage();

      pdf.setFontSize(16);
      pdf.text("Devoluciones del periodo", 14, 20);

      autoTable(pdf, {
        ...estilos,
        startY: 27,
        head: [["Fecha", "Cliente", "Producto", "Cantidad"]],
        body: reporte.devoluciones.map((devolucion) => [
          new Date(devolucion.fecha).toLocaleDateString(
            "es-PE",
            { timeZone: "America/Lima" }
          ),
          devolucion.clienteNombre,
          devolucion.productoNombre,
          devolucion.cantidad,
        ]),
      });

      const paginas = pdf.getNumberOfPages();

      for (let i = 1; i <= paginas; i++) {
        pdf.setPage(i);
        pdf.setFontSize(9);
        pdf.setTextColor(100);

        pdf.text(
          `GasControl | Pagina ${i} de ${paginas}`,
          14,
          287
        );
      }

      pdf.save("GasControl_Reporte.pdf");

    } catch (err) {
      setError(`No se pudo exportar a PDF: ${err.message}`);
    } finally {
      setExportando(false);
    }
  }

  const graficoPagos = reporte
    ? [
        { nombre: "Contado", valor: reporte.ventasContado },
        { nombre: "Crédito", valor: reporte.ventasCredito },
      ].filter((item) => item.valor > 0)
    : [];

  return (
    <section className="reportes-page">

      <div className="reportes-header">
        <div>
          <h1>Reportes del negocio</h1>
          <p>
            Consulta las estadísticas y resultados de GasControl.
          </p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={cargarDatos}
          disabled={cargando || exportando}
        >
          <RefreshCw size={18} />
          Actualizar
        </button>
      </div>

      {/* Filtros y exportación */}
      <div className="reporte-panel">

        <h3>
          <CalendarDays size={20} />
          Filtros del reporte
        </h3>

        <div className="reportes-filtros">

          <label>
            Fecha inicial
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </label>

          <label>
            Fecha final
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </label>

          <button
            className="btn btn-secondary"
            onClick={limpiarFiltros}
          >
            Limpiar filtros
          </button>

          <button
            className="btn reporte-excel"
            onClick={exportarExcel}
            disabled={!reporte || exportando || cargando}
          >
            <FileSpreadsheet size={18} />
            Exportar Excel
          </button>

          <button
            className="btn reporte-pdf"
            onClick={exportarPDF}
            disabled={!reporte || exportando || cargando}
          >
            <FileText size={18} />
            Exportar PDF
          </button>

        </div>

        {exportando && (
          <p role="status">Generando documento...</p>
        )}

        {fechasInvalidas && (
          <p className="reporte-error" role="alert">
            La fecha inicial no puede ser mayor que la final.
          </p>
        )}

      </div>

      {error && (
        <p className="reporte-error" role="alert">
          {error}
        </p>
      )}

      {cargando && (
        <div className="reporte-panel" role="status">
          Cargando información del negocio...
        </div>
      )}

      {!cargando && reporte && (
        <>
          <h2>Indicadores del periodo</h2>

          <div className="reportes-indicadores">

            <Indicador
              titulo="Ventas totales"
              valor={moneda(reporte.totalVentas)}
              Icono={ShoppingCart}
              color="#1e3a52"
            />

            <Indicador
              titulo="Ingresos recibidos"
              valor={moneda(reporte.ingresos)}
              Icono={Wallet}
              color="#16a34a"
            />

            <Indicador
              titulo="Unidades vendidas"
              valor={reporte.unidadesVendidas}
              Icono={Package}
              color="#2563eb"
            />

            <Indicador
              titulo="Cantidad de ventas"
              valor={reporte.cantidadVentas}
              Icono={TrendingUp}
              color="#7c3aed"
            />

            <Indicador
              titulo="Envases prestados"
              valor={reporte.envasesPrestados}
              Icono={Cylinder}
              color="#d9541a"
            />

            <Indicador
              titulo="Envases devueltos"
              valor={reporte.envasesDevueltos}
              Icono={Cylinder}
              color="#0891b2"
            />

          </div>

          <h2>Estado actual del negocio</h2>

          <div className="reportes-indicadores">

            <Indicador
              titulo="Créditos pendientes"
              valor={moneda(reporte.deudaPendiente)}
              Icono={CreditCard}
              color="#dc2626"
            />

            <Indicador
              titulo="Stock disponible"
              valor={reporte.stockTotal}
              Icono={Package}
              color="#2563eb"
            />

            <Indicador
              titulo="Envases pendientes"
              valor={reporte.envasesPendientes}
              Icono={Cylinder}
              color="#d9541a"
            />

          </div>

          {/* Gráficos estadísticos */}
          <div className="reportes-graficos">

            <div className="reporte-panel">
              <h3>Ventas por fecha</h3>

              {reporte.graficoVentas.length === 0 ? (
                <p>No hay ventas en el periodo seleccionado.</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={reporte.graficoVentas}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="fecha" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(valor) => moneda(valor)} />
                    <Bar
                      dataKey="total"
                      name="Ventas"
                      fill="#1e3a52"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="reporte-panel">
              <h3>Ventas por tipo de pago</h3>

              {graficoPagos.length === 0 ? (
                <p>No hay información disponible.</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={graficoPagos}
                      dataKey="valor"
                      nameKey="nombre"
                      outerRadius={95}
                      innerRadius={45}
                    >
                      {graficoPagos.map((item, index) => (
                        <Cell
                          key={item.nombre}
                          fill={COLORES[index % COLORES.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(valor) => moneda(valor)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

          </div>

          {/* Ranking de productos */}
          <div className="reporte-panel">

            <h3>Productos más vendidos</h3>

            <div className="reporte-tabla">
              <table>
                <thead>
                  <tr>
                    <th>Posición</th>
                    <th>Producto</th>
                    <th>Unidades vendidas</th>
                    <th>Total vendido</th>
                  </tr>
                </thead>

                <tbody>
                  {reporte.productosMasVendidos.map((producto, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{producto.nombre}</td>
                      <td>{producto.cantidad}</td>
                      <td>{moneda(producto.total)}</td>
                    </tr>
                  ))}

                  {reporte.productosMasVendidos.length === 0 && (
                    <tr>
                      <td colSpan={4}>No hay productos vendidos.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>

          {/* Créditos pendientes */}
          <div className="reporte-panel">

            <h3>Créditos pendientes actuales</h3>

            <div className="reporte-tabla">
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th>Total</th>
                    <th>Saldo pendiente</th>
                  </tr>
                </thead>

                <tbody>
                  {reporte.creditosPendientes.map((credito) => (
                    <tr key={credito.id}>
                      <td>{credito.clienteNombre}</td>
                      <td>{credito.productoNombre}</td>
                      <td>{moneda(credito.total)}</td>
                      <td>{moneda(credito.saldoPendiente)}</td>
                    </tr>
                  ))}

                  {reporte.creditosPendientes.length === 0 && (
                    <tr>
                      <td colSpan={4}>No hay créditos pendientes.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>

          {/* Alertas de inventario */}
          <div className="reporte-panel">

            <h3>Productos con stock bajo</h3>

            {reporte.productosStockBajo.length === 0 ? (
              <p>No existen productos con stock bajo.</p>
            ) : (
              <div className="reporte-tabla">
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Stock disponible</th>
                      <th>Estado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reporte.productosStockBajo.map((producto) => (
                      <tr key={producto.id}>
                        <td>{producto.nombre}</td>
                        <td>{producto.stock}</td>
                        <td>
                          <span className="reporte-alerta">
                            Stock bajo
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </>
      )}

    </section>
  );
}
