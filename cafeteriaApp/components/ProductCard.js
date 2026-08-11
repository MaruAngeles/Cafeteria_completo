import React from "react";
import { View, Text, StyleSheet } from "react-native";
import colors from "../config/colors";

export default function ProductCard({ item }) {
  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.name}>{item.nombre}</Text>
        <Text style={styles.category}>Producto de cafetería</Text>
      </View>

      <View style={styles.stockBox}>
        <Text style={styles.stock}>{item.stock}</Text>
        <Text style={styles.label}>stock</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    padding: 15,
    borderRadius: 18,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 3,
  },
  name: {
    fontSize: 17,
    fontWeight: "bold",
    color: colors.text,
  },
  category: {
    color: "#8B6F5B",
    marginTop: 3,
  },
  stockBox: {
    backgroundColor: "#F3E2D2",
    padding: 10,
    borderRadius: 12,
    alignItems: "center",
    minWidth: 60,
  },
  stock: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.primary,
  },
  label: {
    fontSize: 12,
    color: colors.text,
  },
});