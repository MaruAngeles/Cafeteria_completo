import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    PointElement,
    LineElement,
    Tooltip,
    Legend
} from "chart.js";

import { Bar, Pie, Doughnut } from "react-chartjs-2";

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    PointElement,
    LineElement,
    Tooltip,
    Legend
);

export default function Dashboard() {

    const [datos, setDatos] = useState({
        ventas: 0,
        gastos: 0,
        ganancias: 0,
        productos: 0,
        pedidos: 0,
        pedidosPendientes: 0,
        categorias: {},
        pedidosPorEstado: {},
        productosMasVendidos: []
    });

    useEffect(() => {
        cargarDashboard();
        const interval = setInterval(cargarDashboard, 4000);
        return () => clearInterval(interval);
    }, []);

    const cargarDashboard = () => {
        api.get("/dashboard")
            .then(res => setDatos(res.data))
            .catch(err => console.log("Error dashboard:", err));
    };

    // 1. Gráfica de Productos más vendidos (Bar Chart)
    const masVendidosList = datos.productosMasVendidos || [];
    const topProdLabels = masVendidosList.length > 0 ? masVendidosList.map(p => p.nombre) : ["Sin ventas aún"];
    const topProdData = masVendidosList.length > 0 ? masVendidosList.map(p => p.cantidad) : [0];

    const productosMasVendidosChart = {
        labels: topProdLabels,
        datasets: [
            {
                label: "Unidades vendidas",
                data: topProdData,
                backgroundColor: [
                    "rgba(99, 102, 241, 0.85)",
                    "rgba(16, 185, 129, 0.85)",
                    "rgba(245, 158, 11, 0.85)",
                    "rgba(239, 68, 68, 0.85)",
                    "rgba(139, 92, 246, 0.85)"
                ],
                borderColor: [
                    "#4f46e5",
                    "#10b981",
                    "#f59e0b",
                    "#ef4444",
                    "#8b5cf6"
                ],
                borderWidth: 2,
                borderRadius: 8
            }
        ]
    };

    // 2. Gráfica Comparativa Financiera: Ventas, Gastos y Ganancias
    const financieroChartData = {
        labels: ["Ventas Totales", "Gastos Totales", "Ganancias Netas"],
        datasets: [
            {
                label: "Monto ($)",
                data: [datos.ventas || 0, datos.gastos || 0, datos.ganancias || 0],
                backgroundColor: [
                    "rgba(16, 185, 129, 0.85)",
                    "rgba(239, 68, 68, 0.85)",
                    "rgba(139, 92, 246, 0.85)"
                ],
                borderColor: [
                    "#10b981",
                    "#ef4444",
                    "#8b5cf6"
                ],
                borderWidth: 2,
                borderRadius: 8
            }
        ]
    };

    // 3. Gráfica de Productos por Categoría (Real DB)
    const catKeys = Object.keys(datos.categorias || {});
    const catValues = Object.values(datos.categorias || {});

    const categoriasChartData = {
        labels: catKeys.length > 0 ? catKeys : ["Sin categorías"],
        datasets: [
            {
                data: catValues.length > 0 ? catValues : [1],
                backgroundColor: [
                    "#8b5cf6",
                    "#06b6d4",
                    "#f59e0b",
                    "#ec4899",
                    "#10b981",
                    "#3b82f6"
                ],
                borderWidth: 2
            }
        ]
    };

    // 4. Gráfica de Estado de Pedidos (Real DB)
    const estadoKeys = Object.keys(datos.pedidosPorEstado || {});
    const estadoValues = Object.values(datos.pedidosPorEstado || {});

    const estadosChartData = {
        labels: estadoKeys.length > 0 ? estadoKeys.map(e => e.toUpperCase()) : ["SIN PEDIDOS"],
        datasets: [
            {
                data: estadoValues.length > 0 ? estadoValues : [1],
                backgroundColor: [
                    "#f59e0b",
                    "#10b981",
                    "#06b6d4",
                    "#6366f1"
                ],
                borderWidth: 2
            }
        ]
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
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h2 className="fw-bold text-dark mb-0">Dashboard</h2>
                            </div>
                        </div>

                        {/* Summary Cards */}
                        <div className="row mb-4">
                            <div className="col-md-3 mb-3">
                                <div className="card border-0 shadow-sm rounded-4 h-100" style={{ borderLeft: "5px solid #10b981" }}>
                                    <div className="card-body">
                                        <span className="text-muted fw-bold small text-uppercase">Ventas Totales</span>
                                        <h3 className="fw-bold text-success mt-1 mb-0">
                                            ${datos.ventas ? datos.ventas.toLocaleString() : "0.00"}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-3 mb-3">
                                <div className="card border-0 shadow-sm rounded-4 h-100" style={{ borderLeft: "5px solid #ef4444" }}>
                                    <div className="card-body">
                                        <span className="text-muted fw-bold small text-uppercase">Gastos Totales</span>
                                        <h3 className="fw-bold text-danger mt-1 mb-0">
                                            ${datos.gastos ? datos.gastos.toLocaleString() : "0.00"}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-3 mb-3">
                                <div className="card border-0 shadow-sm rounded-4 h-100" style={{ borderLeft: "5px solid #8b5cf6" }}>
                                    <div className="card-body">
                                        <span className="text-muted fw-bold small text-uppercase">Productos</span>
                                        <h3 className="fw-bold mt-1 mb-0" style={{ color: "#8b5cf6" }}>
                                            {datos.productos || datos.productosActivos || 0}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-3 mb-3">
                                <div className="card border-0 shadow-sm rounded-4 h-100" style={{ borderLeft: "5px solid #f59e0b" }}>
                                    <div className="card-body">
                                        <span className="text-muted fw-bold small text-uppercase">Pedidos Registrados</span>
                                        <h3 className="fw-bold text-warning mt-1 mb-0">
                                            {datos.pedidos !== undefined ? datos.pedidos : 0}
                                        </h3>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Charts Section */}
                        <div className="row">
                            <div className="col-md-6 mb-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-3">Productos Más Vendidos</h5>
                                        <Bar data={productosMasVendidosChart} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 mb-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold text-dark mb-3">Resumen de Ingresos y Gastos</h5>
                                        <Bar data={financieroChartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 mb-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4 text-center">
                                        <h5 className="fw-bold text-dark mb-3">Catálogo por Categoría</h5>
                                        <div style={{ maxHeight: "300px" }} className="d-flex justify-content-center">
                                            <Pie data={categoriasChartData} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 mb-4">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4 text-center">
                                        <h5 className="fw-bold text-dark mb-3">Pedidos por Estado en Sistema</h5>
                                        <div style={{ maxHeight: "300px" }} className="d-flex justify-content-center">
                                            <Doughnut data={estadosChartData} />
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