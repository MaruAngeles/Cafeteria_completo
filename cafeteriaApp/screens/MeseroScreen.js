import React, { useCallback, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
  TouchableWithoutFeedback, Keyboard, ScrollView, RefreshControl
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { apiFetch } from "../config/api";
import colors from "../config/colors";
import Header from "../components/Header";

export default function MeseroScreen({ navigation, route }) {
  const token = route.params?.token;
  const usuario = route.params?.usuario;
  const volver = () => (usuario?.rol === "admin" || usuario?.rol === "Administrador") ? navigation.goBack() : navigation.replace("Login");
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [mesa, setMesa] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [carrito, setCarrito] = useState([]);
  const [refrescando, setRefrescando] = useState(false);

  const cargarTodo = useCallback(async () => {
    try {
      const dataProductos = await apiFetch("/api/cocina/productos", token);
      setProductos(dataProductos);

      const dataPedidos = await apiFetch("/api/mesero/pedidos", token);
      setPedidos(dataPedidos);
    } catch {
      // Silently catch in polling loop
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      cargarTodo();
      const interval = setInterval(cargarTodo, 3000);
      return () => clearInterval(interval);
    }, [cargarTodo])
  );

  const alRefrescar = async () => {
    setRefrescando(true);
    await cargarTodo();
    setRefrescando(false);
  };

  const agregarAlCarrito = (producto) => {
    const existe = carrito.find((item) => item.productoId === producto.id);

    if (existe) {
      setCarrito(
        carrito.map((item) =>
          item.productoId === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        )
      );
    } else {
      setCarrito([
        ...carrito,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1,
        },
      ]);
    }
  };

  const quitarDelCarrito = (productoId) => {
    setCarrito(carrito.filter((item) => item.productoId !== productoId));
  };

  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const crearPedido = async () => {
    if (carrito.length === 0) {
      Alert.alert("Pedido vacío", "Agrega productos al pedido.");
      return;
    }

    await apiFetch("/api/mesero/pedidos", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mesa,
        observaciones,
        productosPedido: carrito.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
        })),
      }),
    });

    setMesa("");
    setObservaciones("");
    setCarrito([]);
    Keyboard.dismiss();
    cargarTodo();
  };

  const marcarListo = async (id) => {
    await apiFetch(`/api/mesero/pedidos/${id}`, token, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: "listo" }),
    });

    cargarTodo();
  };

  const eliminarPedido = (id) => {
    if (usuario?.rol !== "admin" && usuario?.rol !== "Administrador") {
      Alert.alert("Permiso denegado", "Únicamente el administrador desde la parte web puede eliminar pedidos.");
      return;
    }
    Alert.alert("Eliminar pedido", "¿Seguro que quieres eliminarlo?", [
      { text: "Cancelar" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await apiFetch(`/api/mesero/pedidos/${id}`, token, { method: "DELETE" });
          cargarTodo();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={alRefrescar} />}
        >
          <TouchableOpacity style={styles.backButton} onPress={volver}>
            <Text style={styles.backText}>{(usuario?.rol === "admin" || usuario?.rol === "Administrador") ? "Regresar" : "Cerrar sesión"}</Text>
          </TouchableOpacity>

          <Header title="Mesero" subtitle="Crear pedidos con productos" />

          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Datos del pedido</Text>

            <TextInput placeholder="Mesa" value={mesa} onChangeText={setMesa} style={styles.input} />
            <TextInput placeholder="Observaciones" value={observaciones} onChangeText={setObservaciones} style={styles.input} />

            <Text style={styles.sectionTitle}>Productos</Text>

            {productos.map((producto) => (
              <TouchableOpacity key={producto.id} style={styles.productButton} onPress={() => agregarAlCarrito(producto)}>
                <Text style={styles.productText}>{producto.nombre}</Text>
                <Text style={styles.productPrice}>${producto.precio}</Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.sectionTitle}>Pedido actual</Text>

            {carrito.length === 0 ? (
              <Text style={styles.empty}>Sin productos</Text>
            ) : (
              carrito.map((item) => (
                <View key={item.productoId} style={styles.cartItem}>
                  <Text>{item.nombre} x{item.cantidad}</Text>
                  <Text>${item.precio * item.cantidad}</Text>
                  <TouchableOpacity onPress={() => quitarDelCarrito(item.productoId)}>
                    <Text style={styles.remove}>Quitar</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            <Text style={styles.total}>Total: ${total}</Text>

            <TouchableOpacity style={styles.button} onPress={crearPedido}>
              <Text style={styles.buttonText}>Crear pedido</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Pedidos</Text>

          {pedidos.map((pedido) => (
            <View key={pedido.id} style={styles.card}>
              <Text style={styles.name}>Mesa: {pedido.mesa}</Text>
              <Text style={styles.detail}>Estado: {pedido.estado}</Text>
              <Text style={styles.detail}>Total: ${pedido.total}</Text>

              {pedido.productos.map((p) => (
                <Text key={`${pedido.id}-${p.productoId}`} style={styles.detail}>
                  {p.nombre} x{p.cantidad} = ${p.subtotal}
                </Text>
              ))}

              <TouchableOpacity style={styles.button} onPress={() => marcarListo(pedido.id)}>
                <Text style={styles.buttonText}>Marcar listo</Text>
              </TouchableOpacity>

              {(usuario?.rol === "admin" || usuario?.rol === "Administrador") && (
                <TouchableOpacity style={styles.deleteButton} onPress={() => eliminarPedido(pedido.id)}>
                  <Text style={styles.buttonText}>Eliminar pedido</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  backButton: {
    backgroundColor: colors.border,
    padding: 12,
    borderRadius: 12,
    marginTop: 35,
    marginBottom: 5,
    alignItems: "center",
  },
  backText: { color: colors.text, fontWeight: "bold" },
  form: { backgroundColor: colors.white, padding: 15, borderRadius: 18, marginBottom: 15, elevation: 3 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: colors.text, marginBottom: 10 },
  input: {
    backgroundColor: "#FAF7F2",
    padding: 13,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  productButton: {
    backgroundColor: "#FAF7F2",
    padding: 13,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  productText: { fontWeight: "bold", color: colors.text },
  productPrice: { color: colors.primary, fontWeight: "bold" },
  empty: { color: "#7A5C45", marginBottom: 10 },
  cartItem: {
    backgroundColor: "#FAF7F2",
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
  },
  remove: { color: "#D84343", marginTop: 5, fontWeight: "bold" },
  total: { fontSize: 20, fontWeight: "bold", color: colors.primary, marginVertical: 12 },
  button: { backgroundColor: colors.primary, padding: 13, borderRadius: 12, alignItems: "center", marginTop: 8 },
  deleteButton: { backgroundColor: "#D84343", padding: 13, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: colors.white, fontWeight: "bold" },
  card: { backgroundColor: colors.white, padding: 15, borderRadius: 18, marginBottom: 12, elevation: 3 },
  name: { fontSize: 17, fontWeight: "bold", color: colors.text },
  detail: { color: "#7A5C45", marginTop: 4 },
});
