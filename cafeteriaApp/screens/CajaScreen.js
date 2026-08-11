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
import CardStat from "../components/CardStat";

export default function CajaScreen({ navigation, route }) {
  const token = route.params?.token;
  const usuario = route.params?.usuario;
  const volver = () => (usuario?.rol === "admin" || usuario?.rol === "Administrador") ? navigation.goBack() : navigation.replace("Login");
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [gastosLista, setGastosLista] = useState([]);
  const [resumen, setResumen] = useState({ ventas: 0, gastos: 0, ganancias: 0 });
  const [carrito, setCarrito] = useState([]);
  const [concepto, setConcepto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [montoGasto, setMontoGasto] = useState("");
  const [refrescando, setRefrescando] = useState(false);

  const cargarTodo = useCallback(async () => {
    try {
      setProductos(await apiFetch("/api/cocina/productos", token));
      setResumen(await apiFetch("/api/caja/resumen", token));
      setVentas(await apiFetch("/api/caja/ventas", token));
      setGastosLista(await apiFetch("/api/caja/gastos", token));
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

  const agregarProducto = (producto) => {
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
      setCarrito([...carrito, {
        productoId: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: 1,
      }]);
    }
  };

  const quitarProducto = (productoId) => {
    setCarrito(carrito.filter((item) => item.productoId !== productoId));
  };

  const totalVenta = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const registrarVenta = async () => {
    if (carrito.length === 0) {
      Alert.alert("Venta vacía", "Agrega productos a la venta.");
      return;
    }

    await apiFetch("/api/caja/venta", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        concepto: concepto || "Venta directa",
        productosVenta: carrito.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
        })),
      }),
    });

    setConcepto("");
    setCarrito([]);
    Keyboard.dismiss();
    cargarTodo();
  };

  const registrarGasto = async () => {
    if (!motivo || !montoGasto) {
      Alert.alert("Campos incompletos", "Agrega motivo y monto.");
      return;
    }

    await apiFetch("/api/caja/gasto", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        motivo,
        proveedor,
        monto: Number(montoGasto),
      }),
    });

    setMotivo("");
    setProveedor("");
    setMontoGasto("");
    Keyboard.dismiss();
    cargarTodo();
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

          <Header title="Caja" subtitle="Ventas, gastos y ganancias" />

          <View style={styles.row}>
            <CardStat title="Ventas" value={`$${resumen.ventas}`} />
            <CardStat title="Gastos" value={`$${resumen.gastos}`} />
          </View>

          <View style={styles.gananciaCard}>
            <Text style={styles.gananciaLabel}>Ganancias</Text>
            <Text style={styles.gananciaValue}>${resumen.ganancias}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Registrar venta</Text>

            <TextInput placeholder="Concepto de venta" value={concepto} onChangeText={setConcepto} style={styles.input} />

            {productos.map((producto) => (
              <TouchableOpacity key={producto.id} style={styles.productButton} onPress={() => agregarProducto(producto)}>
                <Text style={styles.productText}>{producto.nombre}</Text>
                <Text style={styles.productPrice}>${producto.precio}</Text>
              </TouchableOpacity>
            ))}

            {carrito.map((item) => (
              <View key={item.productoId} style={styles.cartItem}>
                <Text>{item.nombre} x{item.cantidad}</Text>
                <Text>${item.precio * item.cantidad}</Text>
                <TouchableOpacity onPress={() => quitarProducto(item.productoId)}>
                  <Text style={styles.remove}>Quitar</Text>
                </TouchableOpacity>
              </View>
            ))}

            <Text style={styles.total}>Total: ${totalVenta}</Text>

            <TouchableOpacity style={styles.button} onPress={registrarVenta}>
              <Text style={styles.buttonText}>Registrar venta</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Registrar gasto</Text>

            <TextInput placeholder="Motivo: proveedores, servicios, etc." value={motivo} onChangeText={setMotivo} style={styles.input} />
            <TextInput placeholder="Proveedor" value={proveedor} onChangeText={setProveedor} style={styles.input} />
            <TextInput placeholder="Monto" value={montoGasto} onChangeText={setMontoGasto} keyboardType="numeric" style={styles.input} />

            <TouchableOpacity style={styles.buttonSecondary} onPress={registrarGasto}>
              <Text style={styles.buttonText}>Registrar gasto</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Últimas ventas</Text>
          {ventas.slice(-3).reverse().map((venta) => (
            <View key={venta.id} style={styles.card}>
              <Text style={styles.name}>{venta.concepto}</Text>
              <Text style={styles.detail}>Total: ${venta.monto}</Text>
              <Text style={styles.detail}>{venta.fecha}</Text>
            </View>
          ))}

          <Text style={styles.sectionTitle}>Últimos gastos</Text>
          {gastosLista.slice(-3).reverse().map((gasto) => (
            <View key={gasto.id} style={styles.card}>
              <Text style={styles.name}>{gasto.motivo}</Text>
              <Text style={styles.detail}>Proveedor: {gasto.proveedor}</Text>
              <Text style={styles.detail}>Monto: ${gasto.monto}</Text>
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
  row: { flexDirection: "row", marginBottom: 15 },
  gananciaCard: { backgroundColor: colors.primary, padding: 22, borderRadius: 20, marginBottom: 18 },
  gananciaLabel: { color: colors.white, fontSize: 15 },
  gananciaValue: { color: colors.white, fontSize: 32, fontWeight: "bold", marginTop: 5 },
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
  cartItem: { backgroundColor: "#FAF7F2", padding: 10, borderRadius: 10, marginBottom: 8 },
  remove: { color: "#D84343", marginTop: 5, fontWeight: "bold" },
  total: { fontSize: 20, fontWeight: "bold", color: colors.primary, marginVertical: 12 },
  button: { backgroundColor: colors.primary, padding: 14, borderRadius: 12, alignItems: "center" },
  buttonSecondary: { backgroundColor: colors.secondary, padding: 14, borderRadius: 12, alignItems: "center" },
  buttonText: { color: colors.white, fontWeight: "bold" },
  card: { backgroundColor: colors.white, padding: 15, borderRadius: 18, marginBottom: 12, elevation: 3 },
  name: { fontSize: 17, fontWeight: "bold", color: colors.text },
  detail: { color: "#7A5C45", marginTop: 4 },
});
