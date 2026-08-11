import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

export default function Pedidos() {

    const pedidoVacio = {
        mesa: "",
        items: [{ productoId: "", producto: "", cantidad: 1, precio: 0 }],
        estado: "pendiente"
    };

    const [pedidos, setPedidos] = useState([]);
    const [productosCatalogo, setProductosCatalogo] = useState([]);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [editando, setEditando] = useState(false);
    const [idEditar, setIdEditar] = useState(null);
    const [buscar, setBuscar] = useState("");
    const [formulario, setFormulario] = useState(pedidoVacio);

    useEffect(() => {
        obtenerDatos();
        const interval = setInterval(obtenerDatos, 3000);
        return () => clearInterval(interval);
    }, []);

    const obtenerDatos = async () => {
        try {
            const resPedidos = await api.get("/pedidos");
            setPedidos(resPedidos.data);
            const resProductos = await api.get("/productos");
            setProductosCatalogo(resProductos.data);
        } catch (error) {
            console.log("Error al cargar datos:", error);
        }
    };

    const abrirNuevo = () => {
        setFormulario(pedidoVacio);
        setEditando(false);
        setMostrarModal(true);
    };

    const abrirEditar = (pedido) => {
        let itemsIniciales = [];
        if (pedido.productos && pedido.productos.length > 0) {
            itemsIniciales = pedido.productos.map(p => ({
                productoId: p.productoId || "",
                producto: p.nombre || "",
                cantidad: p.cantidad || 1,
                precio: p.precio || 0
            }));
        } else {
            itemsIniciales = [{
                productoId: "",
                producto: pedido.producto || "",
                cantidad: pedido.cantidad || 1,
                precio: (pedido.total && pedido.cantidad) ? (pedido.total / pedido.cantidad) : 0
            }];
        }

        setFormulario({
            mesa: pedido.mesa || "",
            items: itemsIniciales,
            estado: pedido.estado || "pendiente"
        });
        setIdEditar(pedido.id);
        setEditando(true);
        setMostrarModal(true);
    };

    const agregarFilaProducto = () => {
        setFormulario({
            ...formulario,
            items: [...formulario.items, { productoId: "", producto: "", cantidad: 1, precio: 0 }]
        });
    };

    const eliminarFilaProducto = (index) => {
        if (formulario.items.length <= 1) return;
        const nuevosItems = formulario.items.filter((_, i) => i !== index);
        setFormulario({ ...formulario, items: nuevosItems });
    };

    const cambiarProductoEnFila = (index, prodNombre) => {
        const prodEncontrado = productosCatalogo.find(
            p => p.nombre.toLowerCase().trim() === prodNombre.toLowerCase().trim()
        );
        const nuevosItems = [...formulario.items];
        nuevosItems[index] = {
            ...nuevosItems[index],
            productoId: prodEncontrado ? prodEncontrado.id : "",
            producto: prodNombre,
            precio: prodEncontrado ? prodEncontrado.precio : 0
        };
        setFormulario({ ...formulario, items: nuevosItems });
    };

    const cambiarCantidadEnFila = (index, cantVal) => {
        const cant = Number(cantVal) || 1;
        const nuevosItems = [...formulario.items];
        nuevosItems[index] = {
            ...nuevosItems[index],
            cantidad: cant
        };
        setFormulario({ ...formulario, items: nuevosItems });
    };

    const totalCalculado = formulario.items.reduce(
        (acc, item) => acc + ((Number(item.precio) || 0) * (Number(item.cantidad) || 1)),
        0
    );

    const guardar = async () => {
        try {
            const payload = {
                mesa: formulario.mesa,
                estado: formulario.estado,
                productosPedido: formulario.items.map(i => ({
                    productoId: i.productoId || undefined,
                    producto: i.producto,
                    cantidad: i.cantidad
                })),
                total: totalCalculado
            };

            if (editando) {
                await api.put(`/pedidos/${idEditar}`, payload);
            } else {
                await api.post("/pedidos", payload);
            }
            obtenerDatos();
            setMostrarModal(false);
            setFormulario(pedidoVacio);
            setEditando(false);
        } catch (error) {
            console.log("Error al guardar pedido:", error);
            alert("Error al guardar pedido.");
        }
    };

    const eliminar = async (id) => {
        if (!window.confirm("¿Eliminar pedido?")) return;
        try {
            await api.delete(`/pedidos/${id}`);
            obtenerDatos();
        } catch (error) {
            console.log("Error al eliminar pedido:", error);
        }
    };

    const lista = pedidos.filter(p =>
        (p.producto || "").toLowerCase().includes(buscar.toLowerCase()) ||
        (p.mesa || "").toLowerCase().includes(buscar.toLowerCase())
    );

    return (
        <>
            <Navbar />

            <div className="container-fluid">
                <div className="row">
                    <div className="col-md-2 p-0">
                        <Sidebar />
                    </div>

                    <div className="col-md-10 p-4">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h2>Pedidos</h2>
                            <button className="btn btn-success" onClick={abrirNuevo}>
                                <FaPlus className="me-2"/>
                                Nuevo Pedido
                            </button>
                        </div>

                        <input
                            className="form-control mb-3"
                            placeholder="Buscar por mesa o producto..."
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                        />

                        <table className="table table-bordered table-hover">
                            <thead className="table-dark">
                                <tr>
                                    <th>Mesa</th>
                                    <th>Productos</th>
                                    <th>Cantidad total</th>
                                    <th>Total</th>
                                    <th>Estado</th>
                                    <th>Fecha</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {lista.map(p => (
                                    <tr key={p.id}>
                                        <td>{p.mesa}</td>
                                        <td>{p.producto}</td>
                                        <td>{p.cantidad}</td>
                                        <td>${p.total}</td>
                                        <td>
                                            <span className={`badge ${
                                                p.estado === 'listo' ? 'bg-success' :
                                                p.estado === 'entregado' ? 'bg-info' : 'bg-warning text-dark'
                                            }`}>
                                                {p.estado || 'pendiente'}
                                            </span>
                                        </td>
                                        <td>{p.fecha}</td>
                                        <td>
                                            <button
                                                className="btn btn-warning btn-sm me-2"
                                                onClick={() => abrirEditar(p)}
                                                title="Editar Pedido"
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                className="btn btn-danger btn-sm"
                                                onClick={() => eliminar(p.id)}
                                                title="Eliminar Pedido"
                                            >
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {mostrarModal && (
                <div className="modal fade show" style={{ display: "block", background: "rgba(0,0,0,.5)" }}>
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5>{editando ? "Editar Pedido" : "Nuevo Pedido"}</h5>
                                <button className="btn-close" onClick={() => setMostrarModal(false)}></button>
                            </div>

                            <div className="modal-body">
                                <div className="mb-3">
                                    <label className="form-label font-weight-bold">Mesa / Ubicación</label>
                                    <input
                                        className="form-control"
                                        placeholder="Ej: Mesa 1"
                                        value={formulario.mesa}
                                        onChange={(e) => setFormulario({ ...formulario, mesa: e.target.value })}
                                    />
                                </div>

                                <div className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <label className="form-label font-weight-bold mb-0">Productos del Pedido</label>
                                        <button
                                            className="btn btn-outline-primary btn-sm"
                                            type="button"
                                            onClick={agregarFilaProducto}
                                        >
                                            <FaPlus className="me-1"/> Agregar otro producto
                                        </button>
                                    </div>

                                    {formulario.items.map((item, idx) => (
                                        <div key={idx} className="card p-3 mb-2 bg-light">
                                            <div className="row align-items-center">
                                                <div className="col-md-6 mb-2 mb-md-0">
                                                    <label className="form-label small text-muted">Producto</label>
                                                    <select
                                                        className="form-select"
                                                        value={item.producto}
                                                        onChange={(e) => cambiarProductoEnFila(idx, e.target.value)}
                                                    >
                                                        <option value="">-- Seleccionar producto del catálogo --</option>
                                                        {productosCatalogo.map(prod => (
                                                            <option key={prod.id} value={prod.nombre}>
                                                                {prod.nombre} (${prod.precio})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div className="col-md-3 mb-2 mb-md-0">
                                                    <label className="form-label small text-muted">Cantidad</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        className="form-control"
                                                        value={item.cantidad}
                                                        onChange={(e) => cambiarCantidadEnFila(idx, e.target.value)}
                                                    />
                                                </div>

                                                <div className="col-md-2 mb-2 mb-md-0">
                                                    <label className="form-label small text-muted">Subtotal</label>
                                                    <div className="fw-bold">${((Number(item.precio) || 0) * (Number(item.cantidad) || 1)).toFixed(2)}</div>
                                                </div>

                                                <div className="col-md-1 text-end">
                                                    {formulario.items.length > 1 && (
                                                        <button
                                                            className="btn btn-outline-danger btn-sm mt-3"
                                                            type="button"
                                                            onClick={() => eliminarFilaProducto(idx)}
                                                            title="Remover producto"
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label font-weight-bold">Total Pedido</label>
                                    <div className="input-group">
                                        <span className="input-group-text">$</span>
                                        <input
                                            type="text"
                                            className="form-control bg-white fw-bold text-success fs-5"
                                            value={totalCalculado.toFixed(2)}
                                            readOnly
                                        />
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label font-weight-bold">Estado</label>
                                    <select
                                        className="form-select"
                                        value={formulario.estado}
                                        onChange={(e) => setFormulario({ ...formulario, estado: e.target.value })}
                                    >
                                        <option value="pendiente">Pendiente</option>
                                        <option value="preparando">Preparando</option>
                                        <option value="listo">Listo</option>
                                        <option value="entregado">Entregado</option>
                                    </select>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setMostrarModal(false)}>
                                    Cancelar
                                </button>
                                <button className="btn btn-primary" onClick={guardar}>
                                    Guardar Pedido
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}