import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import CardStat from "../components/CardStat";
import colors from "../config/colors";
import { apiFetch } from "../config/api";

export default function DashboardScreen({ navigation, route }) {
  const usuario = route.params?.usuario || { nombre: "Administrador" };
  const token = route.params?.token;
  const [resumen, setResumen] = useState({ ventas: 0, pedidosPendientes: 0, productosActivos: 0, usuariosActivos: 0 });

  const cargarResumen = useCallback(() => {
    apiFetch("/api/dashboard", token)
      .then(setResumen)
      .catch(() => {});
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      cargarResumen();
      const interval = setInterval(cargarResumen, 3000);
      return () => clearInterval(interval);
    }, [cargarResumen])
  );

  const abrirModulo = (nombre) => navigation.navigate(nombre, { token, usuario });

  return (
    <View style={styles.container}>
      <Text style={styles.bienvenida}>Bienvenido</Text>
      <Text style={styles.nombre}>{usuario.nombre}</Text>
      <View style={styles.cards}>
        <CardStat title="Ventas" value={`$${resumen.ventas}`} />
        <CardStat title="Pedidos" value={String(resumen.pedidosPendientes)} />
      </View>
      <View style={styles.cards}>
        <CardStat title="Productos" value={String(resumen.productosActivos)} />
        <CardStat title="Usuarios" value={String(resumen.usuariosActivos)} />
      </View>
      <TouchableOpacity style={styles.button} onPress={() => abrirModulo("Cocina")}><Text style={styles.textButton}>Módulo Cocina</Text></TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => abrirModulo("Caja")}><Text style={styles.textButton}>Módulo Caja</Text></TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => abrirModulo("Mesero")}><Text style={styles.textButton}>Módulo Mesero</Text></TouchableOpacity>
      <TouchableOpacity style={styles.logoutButton} onPress={() => navigation.replace("Login")}><Text style={styles.textButton}>Cerrar sesión</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: colors.background },
  bienvenida: { marginTop: 40, fontSize: 18, color: colors.text },
  nombre: { fontSize: 28, fontWeight: "bold", marginBottom: 20, color: colors.primary },
  cards: { flexDirection: "row", marginBottom: 10 },
  button: { backgroundColor: colors.primary, padding: 16, borderRadius: 15, marginTop: 15 },
  logoutButton: { backgroundColor: "#8B2E2E", padding: 16, borderRadius: 15, marginTop: 15 },
  textButton: { color: "white", fontWeight: "bold", textAlign: "center", fontSize: 16 },
});
