import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export default function Reportes() {
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("");
    
    const [pedidos, setPedidos] = useState([]);
    const [productos, setProductos] = useState([]);

    useEffect(() => {
        api.get("/pedidos")
            .then(res => setPedidos(res.data))
            .catch(err => console.log(err));

        api.get("/productos")
            .then(res => setProductos(res.data))
            .catch(err => console.log(err));
    }, []);

    // 1. Filtrar pedidos por rango de fechas
    const obtenerPedidosFiltrados = () => {
        return pedidos.filter(p => {
            if (!p.fecha) return true;
            const fPedido = p.fecha.split("T")[0]; // YYYY-MM-DD
            if (fechaInicio && fPedido < fechaInicio) return false;
            if (fechaFin && fPedido > fechaFin) return false;
            return true;
        });
    };

    // 2. Filtrar productos por categoría
    const obtenerProductosFiltrados = () => {
        if (!categoriaSeleccionada) return productos;
        return productos.filter(p => 
            p.categoria && p.categoria.toLowerCase() === categoriaSeleccionada.toLowerCase()
        );
    };

    const pedidosFiltrados = obtenerPedidosFiltrados();
    const productosFiltrados = obtenerProductosFiltrados();

    // Obtener lista única de categorías de productos para el dropdown
    const categoriasDisponibles = Array.from(
        new Set(productos.map(p => p.categoria).filter(Boolean))
    );

    const descargarPDF = async (tipo) => {
        const pdf = new jsPDF();

        if (tipo === "productos") {
            const tituloCat = categoriaSeleccionada ? `Categoría: ${categoriaSeleccionada}` : "Todas las Categorías";
            pdf.text("Reporte de Productos en Catálogo", 14, 15);
            pdf.setFontSize(10);
            pdf.text(`Filtro: ${tituloCat}`, 14, 22);

            autoTable(pdf, {
                startY: 28,
                head: [["ID", "Nombre", "Categoría", "Precio", "Stock"]],
                body: productosFiltrados.map(p => [p.id, p.nombre, p.categoria, `$${p.precio}`, p.stock])
            });
        }

        if (tipo === "pedidos") {
            const rangoTexto = (fechaInicio || fechaFin) 
                ? `Filtro: ${fechaInicio || "Inicio"} al ${fechaFin || "Hoy"}`
                : "Reporte Histórico Completo de Pedidos";

            pdf.text("Reporte de Pedidos", 14, 15);
            pdf.setFontSize(10);
            pdf.text(rangoTexto, 14, 22);

            autoTable(pdf, {
                startY: 28,
                head: [["ID", "Mesa", "Productos", "Cantidad Total", "Total ($)", "Estado", "Fecha"]],
                body: pedidosFiltrados.map(p => [
                    p.id,
                    p.mesa,
                    p.producto,
                    p.cantidad,
                    `$${p.total}`,
                    p.estado ? p.estado.toUpperCase() : "PENDIENTE",
                    p.fecha || "-"
                ])
            });
        }

        if (tipo === "inventario") {
            pdf.text("Reporte de Inventario y Stock", 14, 15);
            autoTable(pdf, {
                startY: 22,
                head: [["ID", "Producto", "Categoría", "Stock Disponible"]],
                body: productosFiltrados.map(p => [p.id, p.nombre, p.categoria, p.stock])
            });
        }

        pdf.save(`reporte_${tipo}_${new Date().toISOString().slice(0, 10)}.pdf`);
    };

    const descargarExcel = async (tipo) => {
        let datosExportar = [];

        if (tipo === "productos") {
            datosExportar = productosFiltrados.map(p => ({
                ID: p.id,
                Nombre: p.nombre,
                Categoría: p.categoria,
                Precio: p.precio,
                Stock: p.stock
            }));
        } else if (tipo === "pedidos") {
            datosExportar = pedidosFiltrados.map(p => ({
                ID: p.id,
                Mesa: p.mesa,
                Productos: p.producto,
                CantidadTotal: p.cantidad,
                Total: p.total,
                Estado: p.estado,
                Fecha: p.fecha
            }));
        } else if (tipo === "inventario") {
            datosExportar = productosFiltrados.map(p => ({
                ID: p.id,
                Producto: p.nombre,
                Categoría: p.categoria,
                Stock: p.stock
            }));
        }

        const hoja = XLSX.utils.json_to_sheet(datosExportar);
        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, tipo.toUpperCase());
        const excel = XLSX.write(libro, { bookType: "xlsx", type: "array" });

        saveAs(
            new Blob([excel]),
            `reporte_${tipo}_${new Date().toISOString().slice(0, 10)}.xlsx`
        );
    };

    return (
        <>
            <Navbar />

            <div className="container-fluid bg-light min-vh-100">
                <div className="row">
                    <div className="col-md-2 p-0">
                        <Sidebar />
                    </div>

                    <div className="col-md-10 p-4">
                        <h2 className="fw-bold text-dark mb-4">Reportes</h2>

                        {/* Contenedor de Filtros */}
                        <div className="row mb-4">
                            {/* Filtro por Rango de Fechas (Pedidos) */}
                            <div className="col-md-7 mb-3 mb-md-0">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-3">
                                            Filtro de Fechas (Pedidos)
                                        </h5>

                                        <div className="row g-2 align-items-end">
                                            <div className="col-md-5">
                                                <label className="form-label text-muted fw-bold small">Fecha Inicial</label>
                                                <input
                                                    type="date"
                                                    className="form-control"
                                                    value={fechaInicio}
                                                    onChange={e => setFechaInicio(e.target.value)}
                                                />
                                            </div>

                                            <div className="col-md-5">
                                                <label className="form-label text-muted fw-bold small">Fecha Final</label>
                                                <input
                                                    type="date"
                                                    className="form-control"
                                                    value={fechaFin}
                                                    onChange={e => setFechaFin(e.target.value)}
                                                />
                                            </div>

                                            <div className="col-md-2">
                                                <button
                                                    className="btn btn-outline-secondary w-100"
                                                    onClick={() => { setFechaInicio(""); setFechaFin(""); }}
                                                    title="Limpiar fechas"
                                                >
                                                    Limpiar
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Filtro por Categorías (Productos e Inventario) */}
                            <div className="col-md-5">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-3">
                                            Filtro de Categoría (Productos)
                                        </h5>

                                        <div>
                                            <label className="form-label text-muted fw-bold small">Categoría del Producto</label>
                                            <select
                                                className="form-select"
                                                value={categoriaSeleccionada}
                                                onChange={e => setCategoriaSeleccionada(e.target.value)}
                                            >
                                                <option value="">-- Todas las Categorías --</option>
                                                {categoriasDisponibles.map((cat, idx) => (
                                                    <option key={idx} value={cat}>{cat}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Secciones de Descarga */}
                        <div className="row mb-4">
                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-2">Reporte de Pedidos</h5>
                                        <p className="text-muted small mb-3">
                                            {pedidosFiltrados.length} pedidos seleccionados según filtro.
                                        </p>
                                        <div className="d-flex gap-2">
                                            <button className="btn btn-danger w-50" onClick={() => descargarPDF("pedidos")}>
                                                PDF
                                            </button>
                                            <button className="btn btn-success w-50" onClick={() => descargarExcel("pedidos")}>
                                                Excel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-2">Catálogo de Productos</h5>
                                        <p className="text-muted small mb-3">
                                            {productosFiltrados.length} productos ({categoriaSeleccionada || "Todas"}).
                                        </p>
                                        <div className="d-flex gap-2">
                                            <button className="btn btn-danger w-50" onClick={() => descargarPDF("productos")}>
                                                PDF
                                            </button>
                                            <button className="btn btn-success w-50" onClick={() => descargarExcel("productos")}>
                                                Excel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-2">Reporte de Inventario</h5>
                                        <p className="text-muted small mb-3">
                                            Stock de {productosFiltrados.length} productos ({categoriaSeleccionada || "Todos"}).
                                        </p>
                                        <div className="d-flex gap-2">
                                            <button className="btn btn-danger w-50" onClick={() => descargarPDF("inventario")}>
                                                PDF
                                            </button>
                                            <button className="btn btn-success w-50" onClick={() => descargarExcel("inventario")}>
                                                Excel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}