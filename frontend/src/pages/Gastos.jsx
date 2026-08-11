import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { FaPlus, FaSearch, FaEdit, FaTrash, FaReceipt } from "react-icons/fa";

export default function Gastos() {
    const [gastos, setGastos] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [mostrarModal, setMostrarModal] = useState(false);
    const [editando, setEditando] = useState(null);

    const [formulario, setFormulario] = useState({
        motivo: "",
        proveedor: "",
        monto: ""
    });

    useEffect(() => {
        cargarGastos();
        const interval = setInterval(cargarGastos, 3000);
        return () => clearInterval(interval);
    }, []);

    const cargarGastos = () => {
        api.get("/caja/gastos")
            .then(res => setGastos(res.data))
            .catch(err => console.log("Error cargando gastos:", err));
    };

    const abrirNuevo = () => {
        setEditando(null);
        setFormulario({ motivo: "", proveedor: "", monto: "" });
        setMostrarModal(true);
    };

    const abrirEditar = (gasto) => {
        setEditando(gasto.id);
        setFormulario({
            motivo: gasto.motivo,
            proveedor: gasto.proveedor || "",
            monto: gasto.monto
        });
        setMostrarModal(true);
    };

    const guardarGasto = async (e) => {
        e.preventDefault();

        if (!formulario.motivo.trim() || !formulario.monto) {
            alert("Por favor completa el motivo y el monto del gasto.");
            return;
        }

        const payload = {
            motivo: formulario.motivo.trim(),
            proveedor: formulario.proveedor.trim() || "Sin proveedor",
            monto: Number(formulario.monto)
        };

        try {
            if (editando) {
                await api.put(`/caja/gastos/${editando}`, payload);
            } else {
                await api.post("/caja/gasto", payload);
            }
            setMostrarModal(false);
            cargarGastos();
        } catch (err) {
            alert("Ocurrió un error al guardar el gasto.");
        }
    };

    const eliminarGasto = async (id) => {
        if (window.confirm("¿Seguro que deseas eliminar este gasto?")) {
            try {
                await api.delete(`/caja/gastos/${id}`);
                cargarGastos();
            } catch (err) {
                alert("Ocurrió un error al eliminar el gasto.");
            }
        }
    };

    const gastosFiltrados = gastos.filter(g =>
        g.motivo.toLowerCase().includes(busqueda.toLowerCase()) ||
        (g.proveedor && g.proveedor.toLowerCase().includes(busqueda.toLowerCase()))
    );

    const totalGastosAcumulados = gastos.reduce((sum, g) => sum + (Number(g.monto) || 0), 0);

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
                                <h2 className="fw-bold text-dark mb-0">Gestión de Gastos</h2>
                            </div>

                            <button className="btn btn-primary btn-lg shadow-sm" onClick={abrirNuevo}>
                                <FaPlus className="me-2" /> Nuevo Gasto
                            </button>
                        </div>

                        {/* Top Summary Card & Search Bar */}
                        <div className="row mb-4">
                            <div className="col-md-4 mb-3 mb-md-0">
                                <div className="card border-0 shadow-sm rounded-4" style={{ borderLeft: "5px solid #ef4444" }}>
                                    <div className="card-body p-4">
                                        <span className="text-muted fw-bold small text-uppercase">Total Gastos Registrados</span>
                                        <h3 className="fw-bold text-danger mt-1 mb-0">
                                            ${totalGastosAcumulados.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-8">
                                <div className="card border-0 shadow-sm rounded-4 h-100">
                                    <div className="card-body p-4 d-flex align-items-center">
                                        <div className="input-group">
                                            <span className="input-group-text bg-white border-end-0">
                                                <FaSearch className="text-muted" />
                                            </span>
                                            <input
                                                type="text"
                                                className="form-control border-start-0"
                                                placeholder="Buscar gasto por motivo o proveedor..."
                                                value={busqueda}
                                                onChange={e => setBusqueda(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Tabla de Gastos */}
                        <div className="card border-0 shadow-sm rounded-4">
                            <div className="card-body p-4">
                                <div className="table-responsive">
                                    <table className="table table-hover align-middle mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>ID</th>
                                                <th>Motivo / Descripción</th>
                                                <th>Proveedor</th>
                                                <th>Monto</th>
                                                <th>Fecha</th>
                                                <th className="text-end">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {gastosFiltrados.length === 0 ? (
                                                <tr>
                                                    <td colSpan="6" className="text-center text-muted py-4">
                                                        No hay gastos registrados.
                                                    </td>
                                                </tr>
                                            ) : (
                                                gastosFiltrados.map(g => (
                                                    <tr key={g.id}>
                                                        <td className="fw-bold">#{g.id}</td>
                                                        <td>{g.motivo}</td>
                                                        <td>
                                                            <span className="badge bg-secondary">
                                                                {g.proveedor || "Sin proveedor"}
                                                            </span>
                                                        </td>
                                                        <td className="fw-bold text-danger">
                                                            ${Number(g.monto).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                                        </td>
                                                        <td>{g.fecha ? g.fecha.split(" ")[0] : "-"}</td>
                                                        <td className="text-end">
                                                            <button
                                                                className="btn btn-warning btn-sm me-2"
                                                                onClick={() => abrirEditar(g)}
                                                                title="Editar Gasto"
                                                            >
                                                                <FaEdit />
                                                            </button>
                                                            <button
                                                                className="btn btn-danger btn-sm"
                                                                onClick={() => eliminarGasto(g.id)}
                                                                title="Eliminar Gasto"
                                                            >
                                                                <FaTrash />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal para Crear / Editar Gasto */}
            {mostrarModal && (
                <div className="modal fade show" style={{ display: "block", background: "rgba(0,0,0,.5)" }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    {editando ? "Editar Gasto" : "Registrar Nuevo Gasto"}
                                </h5>
                                <button className="btn-close" onClick={() => setMostrarModal(false)}></button>
                            </div>

                            <form onSubmit={guardarGasto}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label fw-bold">Motivo / Descripción</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Ej. Compra de grano de café"
                                            value={formulario.motivo}
                                            onChange={e => setFormulario({ ...formulario, motivo: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold">Proveedor / Destino</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Ej. Distribuidora Central"
                                            value={formulario.proveedor}
                                            onChange={e => setFormulario({ ...formulario, proveedor: e.target.value })}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold">Monto ($)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            className="form-control"
                                            placeholder="0.00"
                                            value={formulario.monto}
                                            onChange={e => setFormulario({ ...formulario, monto: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => setMostrarModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn btn-primary">
                                        {editando ? "Actualizar Gasto" : "Guardar Gasto"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
