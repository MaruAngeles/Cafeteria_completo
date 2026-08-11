import React, { useCallback, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
  TouchableWithoutFeedback, Keyboard, RefreshControl
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { apiFetch } from "../config/api";
import colors from "../config/colors";
import Header from "../components/Header";

export default function CocinaScreen({ navigation, route }) {
  const token = route.params?.token;
  const usuario = route.params?.usuario;
  const volver = () => (usuario?.rol === "admin" || usuario?.rol === "Administrador") ? navigation.goBack() : navigation.replace("Login");

  const [pedidos, setPedidos] = useState([]);
  const [tabActiva, setTabActiva] = useState("pendientes"); // "pendientes" | "listos"
  const [refrescando, setRefrescando] = useState(false);

  const cargarPedidos = useCallback(async () => {
    try {
      const data = await apiFetch("/api/pedidos", token);
      setPedidos(data || []);
    } catch {
      // Silently catch in polling loop
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      cargarPedidos();
      const interval = setInterval(cargarPedidos, 3000);
      return () => clearInterval(interval);
    }, [cargarPedidos])
  );

  const alRefrescar = async () => {
    setRefrescando(true);
    await cargarPedidos();
    setRefrescando(false);
  };

  const cambiarEstadoPedido = async (id, nuevoEstado) => {
    try {
      await apiFetch(`/api/pedidos/${id}`, token, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      cargarPedidos();
    } catch (error) {
      Alert.alert("Error", "No se pudo actualizar el estado del pedido.");
    }
  };

  // Filtrar pedidos por tab
  const pedidosPendientes = pedidos
    .filter(p => p.estado === "pendiente" || p.estado === "preparando")
    .sort((a, b) => a.id - b.id); // Orden cronológico (más antiguo primero = prioridad 1)

  const pedidosListos = pedidos
    .filter(p => p.estado === "listo" || p.estado === "entregado")
    .sort((a, b) => b.id - a.id); // Más recientes primero

  const listaAmostrar = tabActiva === "pendientes" ? pedidosPendientes : pedidosListos;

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

          <Header title="Cocina" subtitle="Gestión de comandas y preparación" />

          {/* Selector de Pestañas (Pendientes vs Listos) */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tabButton, tabActiva === "pendientes" && styles.tabButtonActive]}
              onPress={() => setTabActiva("pendientes")}
            >
              <Text style={[styles.tabText, tabActiva === "pendientes" && styles.tabTextActive]}>
                En Cola ({pedidosPendientes.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabButton, tabActiva === "listos" && styles.tabButtonActive]}
              onPress={() => setTabActiva("listos")}
            >
              <Text style={[styles.tabText, tabActiva === "listos" && styles.tabTextActive]}>
                Pedidos Listos ({pedidosListos.length})
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>
            {tabActiva === "pendientes" ? "Pedidos Pendientes de Preparar" : "Historial de Pedidos Terminados"}
          </Text>

          {listaAmostrar.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {tabActiva === "pendientes"
                  ? "No hay pedidos pendientes en la cola de cocina."
                  : "Aún no hay pedidos listos."}
              </Text>
            </View>
          ) : (
            listaAmostrar.map((pedido, idx) => {
              const esPendiente = pedido.estado === "pendiente";
              const esPreparando = pedido.estado === "preparando";
              const esListo = pedido.estado === "listo" || pedido.estado === "entregado";

              return (
                <View key={pedido.id} style={[styles.card, esPreparando && styles.cardPreparando]}>
                  {/* Header de la Comanda con Orden de Importancia */}
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.orderMesa}>{pedido.mesa}</Text>
                      {tabActiva === "pendientes" && (
                        <Text style={styles.priorityBadge}>
                          Orden #{idx + 1}
                        </Text>
                      )}
                    </View>

                    {/* Badge de Estado */}
                    <View
                      style={[
                        styles.statusBadge,
                        esPendiente && styles.badgePendiente,
                        esPreparando && styles.badgePreparando,
                        esListo && styles.badgeListo,
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {esPendiente ? "PENDIENTE" : esPreparando ? "EN PREPARACIÓN" : "LISTO"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Detalle del Pedido (Productos y Cantidades) */}
                  <Text style={styles.subHeading}>Productos a preparar:</Text>
                  {pedido.productos && pedido.productos.length > 0 ? (
                    pedido.productos.map((prod, pIdx) => (
                      <View key={`${pedido.id}-${pIdx}`} style={styles.itemRow}>
                        <Text style={styles.itemName}>{prod.nombre}</Text>
                        <Text style={styles.itemQty}>x{prod.cantidad}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.itemDetail}>{pedido.producto || "Sin especificar"}</Text>
                  )}

                  {/* Observaciones Especiales */}
                  {Boolean(pedido.observaciones) && (
                    <View style={styles.obsBox}>
                      <Text style={styles.obsTitle}>Observación especial:</Text>
                      <Text style={styles.obsText}>{pedido.observaciones}</Text>
                    </View>
                  )}

                  {/* Botones de Transición de Estado */}
                  <View style={styles.actionContainer}>
                    {esPendiente && (
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.btnPreparar]}
                        onPress={() => cambiarEstadoPedido(pedido.id, "preparando")}
                      >
                        <Text style={styles.actionBtnText}>Empezar a Preparar</Text>
                      </TouchableOpacity>
                    )}

                    {esPreparando && (
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.btnListo]}
                        onPress={() => cambiarEstadoPedido(pedido.id, "listo")}
                      >
                        <Text style={styles.actionBtnText}>Marcar como Listo</Text>
                      </TouchableOpacity>
                    )}

                    {esListo && (
                      <View style={styles.completedBadge}>
                        <Text style={styles.completedText}>Terminado y Enviado a Mesero</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40 },
  backButton: {
    backgroundColor: colors.border,
    padding: 12,
    borderRadius: 12,
    marginTop: 35,
    marginBottom: 5,
    alignItems: "center",
  },
  backText: { color: colors.text, fontWeight: "bold" },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#EAE3D9",
    borderRadius: 14,
    padding: 4,
    marginVertical: 15,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontWeight: "bold",
    color: colors.text,
    fontSize: 14,
  },
  tabTextActive: {
    color: colors.white,
  },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: colors.text, marginBottom: 12 },
  emptyCard: {
    backgroundColor: colors.white,
    padding: 25,
    borderRadius: 16,
    alignItems: "center",
  },
  emptyText: { color: "#7A5C45", fontSize: 15, textAlign: "center" },
  card: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    elevation: 3,
    borderLeftWidth: 5,
    borderLeftColor: "#F59E0B",
  },
  cardPreparando: {
    borderLeftColor: colors.primary,
    backgroundColor: "#FDFBF7",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderMesa: { fontSize: 18, fontWeight: "bold", color: colors.text },
  priorityBadge: { fontSize: 13, color: colors.primary, fontWeight: "bold", marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgePendiente: { backgroundColor: "#FEF3C7" },
  badgePreparando: { backgroundColor: "#EAE3D9" },
  badgeListo: { backgroundColor: "#D1FAE5" },
  statusText: { fontSize: 12, fontWeight: "bold", color: colors.text },
  divider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 10 },
  subHeading: { fontSize: 14, fontWeight: "bold", color: "#6B7280", marginBottom: 6 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  itemName: { fontSize: 16, fontWeight: "600", color: colors.text },
  itemQty: { fontSize: 16, fontWeight: "bold", color: colors.primary },
  itemDetail: { fontSize: 15, color: colors.text },
  obsBox: {
    backgroundColor: "#FAF7F2",
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  obsTitle: { fontSize: 13, fontWeight: "bold", color: colors.primary },
  obsText: { fontSize: 14, color: colors.text, marginTop: 2 },
  actionContainer: { marginTop: 14 },
  actionBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnPreparar: { backgroundColor: colors.primary },
  btnListo: { backgroundColor: "#2E7D32" },
  actionBtnText: { color: colors.white, fontWeight: "bold", fontSize: 15 },
  completedBadge: {
    backgroundColor: "#EAE3D9",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  completedText: { color: colors.text, fontWeight: "bold" },
});
