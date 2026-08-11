import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

export default function Productos() {

    const productoVacio = {
        nombre: "",
        categoria: "",
        precio: "",
        stock: "",
        disponible: true
    };

    const [productos, setProductos] = useState([]);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [editando, setEditando] = useState(false);
    const [idEditar, setIdEditar] = useState(null);
    const [buscar, setBuscar] = useState("");
    const [formulario, setFormulario] = useState(productoVacio);

    useEffect(() => {
        obtenerProductos();
    }, []);

    const obtenerProductos = async () => {
        try {
            const res = await api.get("/productos");
            setProductos(res.data);
        } catch (error) {
            console.log(error);
        }
    };

    const abrirNuevo = () => {
        setFormulario(productoVacio);
        setEditando(false);
        setMostrarModal(true);
    };

    const abrirEditar = (producto) => {
        setFormulario(producto);
        setIdEditar(producto.id);
        setEditando(true);
        setMostrarModal(true);
    };

    const guardar = async () => {

        try {

            if (editando) {

                await api.put(`/productos/${idEditar}`, formulario);

            } else {

                await api.post("/productos", formulario);

            }

            obtenerProductos();

            setMostrarModal(false);

            setFormulario(productoVacio);

            setEditando(false);

        } catch (error) {

            console.log(error);

        }

    };

    const eliminar = async (id) => {

        if (!window.confirm("¿Eliminar producto?")) return;

        try {

            await api.delete(`/productos/${id}`);

            obtenerProductos();

        } catch (error) {

            console.log(error);

        }

    };

    const productosFiltrados = productos.filter((p) =>
        p.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
        p.categoria.toLowerCase().includes(buscar.toLowerCase())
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

                            <h2>Productos</h2>

                            <button
                                className="btn btn-success"
                                onClick={abrirNuevo}
                            >
                                <FaPlus className="me-2" />
                                Nuevo Producto
                            </button>

                        </div>

                        <input
                            className="form-control mb-3"
                            placeholder="Buscar..."
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                        />

                        <table className="table table-bordered table-hover">

                            <thead className="table-dark">

                                <tr>

                                    <th>ID</th>
                                    <th>Nombre</th>
                                    <th>Categoría</th>
                                    <th>Precio</th>
                                    <th>Stock</th>
                                    <th>Disponible</th>
                                    <th>Acciones</th>

                                </tr>

                            </thead>

                            <tbody>

                                {
                                    productosFiltrados.map((p) => (

                                        <tr key={p.id}>

                                            <td>{p.id}</td>

                                            <td>{p.nombre}</td>

                                            <td>{p.categoria}</td>

                                            <td>$ {p.precio}</td>

                                            <td>{p.stock}</td>

                                            <td>

                                                {
                                                    p.disponible ?

                                                        <span className="badge bg-success">

                                                            Sí

                                                        </span>

                                                        :

                                                        <span className="badge bg-danger">

                                                            No

                                                        </span>

                                                }

                                            </td>

                                            <td>

                                                <button
                                                    className="btn btn-warning btn-sm me-2"
                                                    onClick={() => abrirEditar(p)}
                                                >

                                                    <FaEdit />

                                                </button>

                                                <button
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => eliminar(p.id)}
                                                >

                                                    <FaTrash />

                                                </button>

                                            </td>

                                        </tr>

                                    ))
                                }

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

            {
                mostrarModal &&

                <div
                    className="modal fade show"
                    style={{
                        display: "block",
                        background: "rgba(0,0,0,.5)"
                    }}
                >

                    <div className="modal-dialog">

                        <div className="modal-content">

                            <div className="modal-header">

                                <h5>

                                    {editando ? "Editar Producto" : "Nuevo Producto"}

                                </h5>

                                <button
                                    className="btn-close"
                                    onClick={() => setMostrarModal(false)}
                                ></button>

                            </div>

                            <div className="modal-body">

                                <input
                                    className="form-control mb-3"
                                    placeholder="Nombre"
                                    value={formulario.nombre}
                                    onChange={(e) =>
                                        setFormulario({
                                            ...formulario,
                                            nombre: e.target.value
                                        })
                                    }
                                />

                                <select
                                     className="form-select mb-3"
                                     value={formulario.categoria}
                                     onChange={(e) =>
                                         setFormulario({
                                             ...formulario,
                                             categoria: e.target.value
                                         })
                                     }
                                 >
                                     <option value="">-- Seleccionar Categoría --</option>
                                     <option value="Bebida">Bebida</option>
                                     <option value="Comida">Comida</option>
                                     <option value="Postre">Postre</option>
                                     <option value="Insumos">Insumos</option>
                                     <option value="Otros">Otros</option>
                                 </select>

                                <input
                                    type="number"
                                    className="form-control mb-3"
                                    placeholder="Precio"
                                    value={formulario.precio}
                                    onChange={(e) =>
                                        setFormulario({
                                            ...formulario,
                                            precio: Number(e.target.value)
                                        })
                                    }
                                />

                                <input
                                    type="number"
                                    className="form-control mb-3"
                                    placeholder="Stock"
                                    value={formulario.stock}
                                    onChange={(e) =>
                                        setFormulario({
                                            ...formulario,
                                            stock: Number(e.target.value)
                                        })
                                    }
                                />

                                <select
                                    className="form-select"
                                    value={formulario.disponible}
                                    onChange={(e) =>
                                        setFormulario({
                                            ...formulario,
                                            disponible: e.target.value === "true"
                                        })
                                    }
                                >

                                    <option value={true}>Disponible</option>
                                    <option value={false}>No disponible</option>

                                </select>

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() => setMostrarModal(false)}
                                >

                                    Cancelar

                                </button>

                                <button
                                    className="btn btn-primary"
                                    onClick={guardar}
                                >

                                    {editando ? "Actualizar" : "Guardar"}

                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            }

        </>
    );

}